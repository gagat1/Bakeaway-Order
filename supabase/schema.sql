-- Bakeawayy Cake — Supabase schema for the storefront and the admin page.
-- Run the whole file in the Supabase SQL editor. It is safe to run again:
-- existing data is kept, and it also upgrades a database created from the
-- earlier menus-only version of this file.
--
-- Who can do what:
--   * Anyone (the storefront, using the anon key) can READ menus, categories
--     and store settings.
--   * Only users listed in public.admin_users can change them or upload photos.
--
-- Make yourself an admin (after creating the user under Authentication > Users):
--   insert into public.admin_users (user_id)
--   select id from auth.users where email = 'you@example.com';

-- ---------------------------------------------------------------- admins

create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- No policies: the table is not readable through the API at all.
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- categories

create table if not exists public.categories (
  name       text primary key check (length(trim(name)) > 0),
  sort_order integer not null default 0
);

insert into public.categories (name, sort_order)
values
  ('Cookies', 1),
  ('Salt Bread', 2),
  ('Donuts', 3),
  ('Basque Cheesecake', 4)
on conflict (name) do nothing;

-- ---------------------------------------------------------------- menus

create table if not exists public.menus (
  id          text primary key,
  name        text not null,
  description text not null default '',
  price       integer not null check (price >= 0),
  stock       integer not null default 0 check (stock >= 0),
  category    text not null default 'Cookies',
  image_url   text not null default '',
  image_crop  jsonb,
  is_ready    boolean not null default true,
  updated_at  timestamptz not null default now()
);

-- Every category used by a menu must exist before the foreign key is added.
insert into public.categories (name, sort_order)
select distinct category, 100 from public.menus
on conflict (name) do nothing;

-- Renaming a category moves its menus along; deleting one that still has
-- menus is refused.
alter table public.menus drop constraint if exists menus_category_fkey;
alter table public.menus
  add constraint menus_category_fkey
  foreign key (category) references public.categories (name)
  on update cascade on delete restrict;

drop trigger if exists menus_touch_updated_at on public.menus;
create trigger menus_touch_updated_at
  before update on public.menus
  for each row execute function public.touch_updated_at();

insert into public.menus (id, name, description, price, stock, category, image_url, image_crop, is_ready)
values
  ('bakeaway-cookie-classic', 'Classic Chocolate', 'Thick, soft-baked brown butter cookie loaded with rich dark chocolate chips and crisp caramelized edges.', 19000, 12, 'Cookies', '', '{"x":0.11,"y":0.132,"w":0.23,"h":0.129}'::jsonb, true),
  ('bakeaway-cookie-biscoff', 'Lotus Biscoff', 'Spiced speculoos cookie studded with chocolate chunks and crowned with a whole crisp Lotus Biscoff biscuit.', 20000, 10, 'Cookies', '', '{"x":0.11,"y":0.288,"w":0.23,"h":0.129}'::jsonb, true),
  ('bakeaway-cookie-granola', 'Granola', 'Toasted oat granola, roasted nuts, and dark chocolate chips for a wholesome, nutty crunch in every bite.', 20000, 8, 'Cookies', '', '{"x":0.11,"y":0.598,"w":0.23,"h":0.129}'::jsonb, true),
  ('bakeaway-saltbread-og', 'OG Saltbread', 'Golden crisp crust with a soft, airy buttery crumb and a delicate pinch of flaky sea salt on top.', 13000, 15, 'Salt Bread', '', '{"x":0.056,"y":0.276,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-parmesan-cheese', 'Parmesan Cheese', 'Warm savory salt bread blanketed in torched parmesan cheese and aromatic herbs.', 14000, 10, 'Salt Bread', '', '{"x":0.698,"y":0.276,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-pistachio', 'Pistachio', 'Cocoa-infused salt bread generously filled with roasted pistachio cream and crushed pistachio nuts.', 18000, 6, 'Salt Bread', '', '{"x":0.698,"y":0.582,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-chocolatte', 'Chocolatte', 'Soft chocolate salt bread with rich cocoa cream and crisp chocolate crumble.', 16000, 9, 'Salt Bread', '', '{"x":0.377,"y":0.582,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-oreo', 'Oreo', 'Charcoal cocoa salt bread stuffed with crushed Oreo cream filling and topped with flaky sea salt.', 16000, 8, 'Salt Bread', '', '{"x":0.056,"y":0.582,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-choco-mint', 'Choco Mint', 'Rich chocolate salt bread paired with a cool, refreshing mint cream filling.', 18000, 5, 'Salt Bread', '', '{"x":0.377,"y":0.276,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-donut-choco-fudgy', 'Chocolate Fudgy Donut', 'Small-batch pillowy donut generously filled and glazed with velvety dark chocolate fudge.', 12000, 12, 'Donuts', '', '{"x":0.44,"y":0.535,"w":0.54,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-choco-mint', 'Chocolate Mint Donut', 'Rich chocolate cream donut lifted with a cool, refreshing garden mint finish.', 12000, 10, 'Donuts', '', '{"x":0.44,"y":0.535,"w":0.54,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-jasuke', 'Jasuke Donut', 'Freshly fried milk donut topped with creamy grated cheddar cheese, sweet corn kernels, and condensed milk.', 11000, 14, 'Donuts', '', '{"x":0.02,"y":0.54,"w":0.58,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-strawberry-fla', 'Strawberry Fla Donut', 'Soft brioche-style donut filled with silky house-made strawberry custard cream.', 11000, 11, 'Donuts', '', '{"x":0.44,"y":0.535,"w":0.54,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-lotus', 'Lotus Donut', 'Light artisan donut coated in caramelized Biscoff spread and crisp speculoos crumbs.', 10000, 9, 'Donuts', '', '{"x":0.02,"y":0.54,"w":0.58,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-milky', 'Milky Donut', 'Classic cloud-soft donut generously dusted in sweet creamy milk powder.', 10000, 15, 'Donuts', '', '{"x":0.02,"y":0.54,"w":0.58,"h":0.22}'::jsonb, true),
  ('bakeaway-bbc-ori-slice', 'BBC Ori (Slice)', 'Creamy Basque burnt cheesecake made with the finest Anchor Cream Cheese and caramelized golden top.', 30000, 8, 'Basque Cheesecake', '', '{"x":0.22,"y":0.42,"w":0.72,"h":0.39}'::jsonb, true),
  ('bakeaway-bbc-blueberry-slice', 'BBC Blueberry (Slice)', 'Signature Anchor cream cheese Basque cheesecake topped with luscious house-cooked blueberry compote.', 34000, 6, 'Basque Cheesecake', '', '{"x":0.22,"y":0.42,"w":0.72,"h":0.39}'::jsonb, true),
  ('bakeaway-bbc-ori-6', 'BBC Ori — 6 Slices', 'Sharing box of 6 classic Anchor Cream Cheese Basque burnt cheesecake slices, ideal for gatherings.', 165000, 3, 'Basque Cheesecake', '', '{"x":0.22,"y":0.42,"w":0.72,"h":0.39}'::jsonb, true),
  ('bakeaway-bbc-strawberry-6', 'BBC Strawberry — 6 Slices', 'Sharing box of 6 creamy Basque burnt cheesecake slices finished with vibrant berry compote.', 175000, 4, 'Basque Cheesecake', '', '{"x":0.22,"y":0.42,"w":0.72,"h":0.39}'::jsonb, true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------- store settings

create table if not exists public.store_settings (
  id                   smallint primary key default 1 check (id = 1),
  whatsapp_number      text not null,
  open_time            text not null default '08:00' check (open_time ~ '^\d{2}:\d{2}$'),
  close_time           text not null default '21:00' check (close_time ~ '^\d{2}:\d{2}$'),
  today_orders_enabled boolean not null default true,
  payment_methods      text[] not null default '{}',
  delivery_options     jsonb not null default '[]'::jsonb,
  about_title          text not null default '',
  about_text           text not null default '',
  updated_at           timestamptz not null default now()
);

drop trigger if exists store_settings_touch_updated_at on public.store_settings;
create trigger store_settings_touch_updated_at
  before update on public.store_settings
  for each row execute function public.touch_updated_at();

insert into public.store_settings
  (id, whatsapp_number, open_time, close_time, today_orders_enabled,
   payment_methods, delivery_options, about_title, about_text)
values (
  1,
  '6282147991712',
  '08:00',
  '21:00',
  true,
  array['QRIS', 'Cash'],
  '[{"name":"COD","requires_address":true},{"name":"Maxim","requires_address":true},{"name":"Self Pickup","requires_address":false}]'::jsonb,
  'Buttery salt bread, chunky cookies & Basque cheesecake.',
  'Freshly baked in small batches with Anchor Cream Cheese and selected ingredients. Pick your treats and send your order directly via WhatsApp.'
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------- API access

-- Newer Supabase projects no longer grant table access to the API roles
-- automatically, so grant it here. Row level security below still decides
-- which rows each user may read or change.
grant usage on schema public to anon, authenticated;
grant select on public.menus, public.categories, public.store_settings to anon, authenticated;
grant insert, update, delete on public.menus, public.categories, public.store_settings to authenticated;
revoke all on public.admin_users from anon, authenticated;

-- ---------------------------------------------------------------- row level security

alter table public.menus enable row level security;
alter table public.categories enable row level security;
alter table public.store_settings enable row level security;

drop policy if exists "Public can read menus" on public.menus;
create policy "Public can read menus" on public.menus
  for select to anon, authenticated using (true);

drop policy if exists "Admins manage menus" on public.menus;
create policy "Admins manage menus" on public.menus
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories" on public.categories
  for select to anon, authenticated using (true);

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings" on public.store_settings
  for select to anon, authenticated using (true);

drop policy if exists "Admins manage store settings" on public.store_settings;
create policy "Admins manage store settings" on public.store_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- menu photos

-- Public bucket: anyone can view photos by URL; only admins can upload or delete.
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

drop policy if exists "Admins upload menu images" on storage.objects;
create policy "Admins upload menu images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "Admins update menu images" on storage.objects;
create policy "Admins update menu images" on storage.objects
  for update to authenticated
  using (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "Admins delete menu images" on storage.objects;
create policy "Admins delete menu images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'menu-images' and public.is_admin());
