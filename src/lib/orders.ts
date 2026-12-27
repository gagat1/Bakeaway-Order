// Orders: the storefront saves each order before opening WhatsApp, and the
// admin page accepts, completes or cancels it. Accepting takes the ordered
// quantities out of stock; cancelling an accepted order puts them back.
//
// With Supabase this runs in database functions (place_order and
// update_order_status in supabase/schema.sql) so prices come from the menu
// table and stock changes are atomic. Demo mode mirrors the same rules in
// localStorage.
import { MenuItem, NewOrder, Order, OrderItem, OrderStatus } from '../types/menu';
import { readDemoData, writeDemoData } from './demoStore';
import { supabase } from './supabase';

const PREORDER_DATE_MESSAGE = 'Pre-orders are only open for selected dates. Please pick one of them.';

/** A problem the customer can fix (shown as-is in the checkout). */
export class OrderValidationError extends Error {}

export interface PlaceOrderResult {
  id: string;
  code: string;
  total: number;
}

const NOTE_MAX = 120;

function makeCode(existing: Set<string>): string {
  let code = '';
  do {
    code = `BK-${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
  } while (existing.has(code));
  return code;
}

// ---------- Rules shared with the SQL functions (demo mode) ----------

function buildOrderItems(order: NewOrder, menus: MenuItem[]): { items: OrderItem[]; total: number } {
  if (!order.customer_name.trim()) throw new OrderValidationError('Please enter your name.');
  if (!order.items.length) throw new OrderValidationError('Your order bag is empty.');
  const byId = new Map(menus.map((m) => [m.id, m]));
  let total = 0;
  const items = order.items.map((line) => {
    const menu = byId.get(line.menu_id);
    if (!menu) throw new OrderValidationError('An item in your bag is no longer on the menu.');
    const qty = Math.floor(line.quantity);
    if (qty < 1 || qty > 99) throw new OrderValidationError(`Invalid quantity for ${menu.name}.`);
    if (!menu.is_ready) throw new OrderValidationError(`${menu.name} is not available right now.`);
    if (qty > menu.stock) {
      if (!menu.allow_preorder) {
        throw new OrderValidationError(
          menu.stock <= 0
            ? `${menu.name} is sold out.`
            : `Only ${menu.stock} left for ${menu.name}.`
        );
      }
      if (order.order_type === 'Order Today') {
        throw new OrderValidationError(`${menu.name} is available for pre-order only.`);
      }
    }
    total += menu.price * qty;
    return {
      menu_id: menu.id,
      name: menu.name,
      price: menu.price,
      quantity: qty,
      note: line.note.trim().slice(0, NOTE_MAX),
    };
  });
  return { items, total };
}

function applyStatusChange(order: Order, next: OrderStatus, menus: MenuItem[]): OrderItem[] {
  const stockById = new Map(menus.map((m) => [m.id, m]));
  if (order.status === 'pending' && next === 'accepted') {
    return order.items.map((item) => {
      const menu = stockById.get(item.menu_id);
      let take = 0;
      if (menu) {
        if (menu.stock >= item.quantity) take = item.quantity;
        else if (menu.allow_preorder) take = menu.stock;
        else
          throw new Error(
            `Stok ${menu.name} tidak cukup: sisa ${menu.stock}, dipesan ${item.quantity}.`
          );
        menu.stock -= take;
      }
      return { ...item, deducted: take };
    });
  }
  if (order.status === 'accepted' && next === 'cancelled') {
    return order.items.map((item) => {
      const menu = stockById.get(item.menu_id);
      if (menu && item.deducted) menu.stock += item.deducted;
      return { ...item, deducted: 0 };
    });
  }
  if (
    (order.status === 'pending' && next === 'cancelled') ||
    (order.status === 'accepted' && next === 'completed')
  ) {
    return order.items;
  }
  throw new Error(`Status pesanan tidak bisa diubah dari ${order.status} ke ${next}.`);
}

// ---------- Storefront ----------

export async function placeOrder(order: NewOrder): Promise<PlaceOrderResult> {
  if (!supabase) {
    const data = readDemoData();
    const { items, total } = buildOrderItems(order, data.menus);
    const poDates = data.settings.preorder_dates ?? [];
    if (order.order_type === 'Pre-Order' && poDates.length && !poDates.includes(order.order_date)) {
      throw new OrderValidationError(PREORDER_DATE_MESSAGE);
    }
    const saved: Order = {
      id: crypto.randomUUID(),
      code: makeCode(new Set(data.orders.map((o) => o.code))),
      created_at: new Date().toISOString(),
      customer_name: order.customer_name.trim(),
      address: order.address.trim(),
      order_type: order.order_type,
      order_date: order.order_date,
      payment_method: order.payment_method,
      delivery_method: order.delivery_method,
      items,
      total,
      status: 'pending',
    };
    data.orders = [saved, ...data.orders];
    writeDemoData(data);
    return { id: saved.id, code: saved.code, total };
  }

  const { data, error } = await supabase.rpc('place_order', { payload: order });
  if (error) {
    // P0001 = a RAISE EXCEPTION in place_order: a message for the customer.
    if (error.code === 'P0001') throw new OrderValidationError(error.message);
    throw new Error(error.message);
  }
  return data as PlaceOrderResult;
}

// ---------- Admin ----------

function mapOrderRow(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    code: String(row.code),
    created_at: String(row.created_at),
    customer_name: String(row.customer_name ?? ''),
    address: String(row.address ?? ''),
    order_type: row.order_type === 'Order Today' ? 'Order Today' : 'Pre-Order',
    order_date: String(row.order_date ?? ''),
    payment_method: String(row.payment_method ?? ''),
    delivery_method: String(row.delivery_method ?? ''),
    items: Array.isArray(row.items) ? (row.items as OrderItem[]) : [],
    total: Number(row.total ?? 0),
    status: (row.status as OrderStatus) ?? 'pending',
    status_changed_at: (row.status_changed_at as string | null) ?? null,
  };
}

export async function fetchOrders(limit = 200): Promise<Order[]> {
  if (!supabase) return readDemoData().orders.slice(0, limit);
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapOrderRow);
}

export async function updateOrderStatus(id: string, next: OrderStatus): Promise<void> {
  if (!supabase) {
    const data = readDemoData();
    const order = data.orders.find((o) => o.id === id);
    if (!order) throw new Error('Pesanan tidak ditemukan.');
    const items = applyStatusChange(order, next, data.menus); // mutates data.menus stock
    data.orders = data.orders.map((o) =>
      o.id === id ? { ...o, items, status: next, status_changed_at: new Date().toISOString() } : o
    );
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.rpc('update_order_status', {
    p_order_id: id,
    p_status: next,
  });
  if (error) throw new Error(error.message);
}
