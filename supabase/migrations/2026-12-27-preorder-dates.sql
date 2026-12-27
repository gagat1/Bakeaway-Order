-- Bakeaway: pre-order hanya di tanggal tertentu.
-- Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.

-- 1. Daftar tanggal pre-order di pengaturan toko (kosong = bebas mulai besok)
alter table public.store_settings
  add column if not exists preorder_dates date[] not null default '{}';

-- 2. Pesanan pre-order hanya diterima untuk tanggal yang dibuka
create or replace function public.place_order(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name  text := trim(coalesce(payload->>'customer_name', ''));
  v_type  text := coalesce(payload->>'order_type', '');
  v_date  date;
  v_items jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_line  jsonb;
  v_menu  public.menus%rowtype;
  v_qty   integer;
  v_code  text;
  v_id    uuid;
  v_po_dates date[];
begin
  if v_name = '' then
    raise exception 'Please enter your name.';
  end if;
  if v_type not in ('Order Today', 'Pre-Order') then
    raise exception 'Invalid order type.';
  end if;
  begin
    v_date := (payload->>'order_date')::date;
  exception when others then
    raise exception 'Invalid order date.';
  end;
  if v_date is null then
    raise exception 'Invalid order date.';
  end if;
  -- When the store opens pre-orders for set dates only, accept just those.
  select preorder_dates into v_po_dates from public.store_settings where id = 1;
  if v_type = 'Pre-Order' and coalesce(cardinality(v_po_dates), 0) > 0
     and not (v_date = any(v_po_dates)) then
    raise exception 'Pre-orders are only open for selected dates. Please pick one of them.';
  end if;
  if jsonb_typeof(payload->'items') is distinct from 'array'
     or jsonb_array_length(payload->'items') = 0 then
    raise exception 'Your order bag is empty.';
  end if;
  if jsonb_array_length(payload->'items') > 50 then
    raise exception 'Too many items in one order.';
  end if;

  for v_line in select * from jsonb_array_elements(payload->'items') loop
    select * into v_menu from public.menus where id = v_line->>'menu_id';
    if not found then
      raise exception 'An item in your bag is no longer on the menu.';
    end if;
    begin
      v_qty := (v_line->>'quantity')::integer;
    exception when others then
      v_qty := 0;
    end;
    if v_qty is null or v_qty < 1 or v_qty > 99 then
      raise exception 'Invalid quantity for %.', v_menu.name;
    end if;
    if not v_menu.is_ready then
      raise exception '% is not available right now.', v_menu.name;
    end if;
    if v_qty > v_menu.stock then
      if not v_menu.allow_preorder and v_menu.stock <= 0 then
        raise exception '% is sold out.', v_menu.name;
      elsif not v_menu.allow_preorder then
        raise exception 'Only % left for %.', v_menu.stock, v_menu.name;
      elsif v_type = 'Order Today' then
        raise exception '% is available for pre-order only.', v_menu.name;
      end if;
    end if;

    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'menu_id', v_menu.id,
      'name', v_menu.name,
      'price', v_menu.price,
      'quantity', v_qty,
      'note', left(trim(coalesce(v_line->>'note', '')), 120)
    ));
    v_total := v_total + v_menu.price * v_qty;
  end loop;

  loop
    v_code := 'BK-' || lpad(floor(random() * 1000000)::integer::text, 6, '0');
    exit when not exists (select 1 from public.orders where code = v_code);
  end loop;

  insert into public.orders
    (code, customer_name, address, order_type, order_date,
     payment_method, delivery_method, items, total)
  values
    (v_code, left(v_name, 80), left(trim(coalesce(payload->>'address', '')), 300),
     v_type, v_date,
     left(coalesce(payload->>'payment_method', ''), 40),
     left(coalesce(payload->>'delivery_method', ''), 40),
     v_items, v_total)
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'code', v_code, 'total', v_total);
end;
$$;

grant execute on function public.place_order(jsonb) to anon, authenticated;

-- 3. Muat ulang skema API supaya kolom baru langsung terbaca
notify pgrst, 'reload schema';
