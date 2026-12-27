import { useMemo, useState } from 'react';
import { Check, CheckCheck, ClipboardList, FileText, List, MapPin, RefreshCw, X } from 'lucide-react';
import { updateOrderStatus } from '../lib/orders';
import { MenuItem, Order, OrderStatus } from '../types/menu';
import { formatRupiah } from '../utils/format';
import type { AdminContext } from './AdminApp';
import { ProductionRecap } from './ProductionRecap';
import { dangerButton, primaryButton, secondaryButton } from './ui';

type Filter = OrderStatus | 'all';

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Menunggu',
  accepted: 'Diterima',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: 'bg-[#6B2E78] text-white',
  accepted: 'bg-[#5B56A3] text-white',
  completed: 'bg-[#1E1B2E]/10 text-[#1E1B2E]',
  cancelled: 'bg-[#1E1B2E]/10 text-[#5C5675] line-through',
};

const FILTERS: Filter[] = ['pending', 'accepted', 'completed', 'cancelled', 'all'];

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatDay(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function OrdersTab({ catalog, orders, ordersError, reload, reloadOrders, notify, openInvoice }: AdminContext) {
  const [view, setView] = useState<'list' | 'recap'>('list');
  const [filter, setFilter] = useState<Filter>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const menusById = useMemo(
    () => new Map(catalog.menus.map((m) => [m.id, m])),
    [catalog.menus]
  );

  const list = orders ?? [];
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { pending: 0, accepted: 0, completed: 0, cancelled: 0, all: 0 };
    for (const o of list) {
      c[o.status] += 1;
      c.all += 1;
    }
    return c;
  }, [list]);

  const visible = filter === 'all' ? list : list.filter((o) => o.status === filter);

  const changeStatus = async (order: Order, next: OrderStatus, success: string) => {
    setBusyId(order.id);
    try {
      await updateOrderStatus(order.id, next);
      notify(success);
      await Promise.all([reloadOrders(), reload()]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mengubah pesanan.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([reloadOrders(), reload()]);
    setRefreshing(false);
  };

  return (
    <section aria-label="Pesanan">
      <div className="mb-4 flex w-full rounded-[50px] bg-[#EFEBF8] p-1" role="tablist" aria-label="Tampilan pesanan">
        {(
          [
            { id: 'list', label: 'Daftar pesanan', Icon: List },
            { id: 'recap', label: 'Rekap produksi', Icon: ClipboardList },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => setView(id)}
            className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[50px] px-4 text-[13px] font-medium transition-colors cursor-pointer ${
              view === id ? 'bg-white text-[#1E1B2E] shadow-sm' : 'text-[#5C5675] hover:text-[#1E1B2E]'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={`flex flex-wrap items-center gap-2 ${view === 'recap' ? 'hidden' : ''}`}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`min-h-[36px] rounded-[50px] border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                filter === f
                  ? 'border-[#363173] bg-[#363173] text-white'
                  : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3]'
              }`}
            >
              {f === 'all' ? 'Semua' : STATUS_LABEL[f]} ({counts[f]})
            </button>
          ))}
        </div>
        <button type="button" onClick={refresh} disabled={refreshing} className={`${secondaryButton} ml-auto`}>
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          Muat ulang
        </button>
      </div>

      {view === 'list' && (
      <p className="mt-2 text-xs text-[#5C5675]">
        Pesanan tersimpan otomatis saat pelanggan menekan "Order via WhatsApp". Cocokkan Order ID
        dengan chat WhatsApp, lalu terima pesanan untuk mengurangi stok.
      </p>
      )}

      {ordersError && (
        <div className="mt-4 rounded-[20px] border border-[#6B2E78]/30 bg-white p-4 text-[13px] text-[#6B2E78]">
          <p className="font-semibold">Gagal memuat pesanan.</p>
          <p className="mt-1 text-[#5C5675]">{ordersError}</p>
          <p className="mt-1 text-[#5C5675]">
            Pastikan <code>supabase/schema.sql</code> versi terbaru sudah dijalankan.
          </p>
        </div>
      )}

      {!orders && !ordersError && (
        <div className="mt-4 h-40 animate-pulse rounded-[25px] bg-[#EFEBF8]" aria-busy="true" />
      )}

      {orders && view === 'recap' && <ProductionRecap orders={orders} menus={catalog.menus} />}

      {orders && view === 'list' && visible.length === 0 && (
        <div className="mt-4 rounded-[25px] bg-[#EFEBF8] px-6 py-12 text-center text-[13px] text-[#5C5675]">
          {filter === 'pending' ? 'Belum ada pesanan baru.' : 'Tidak ada pesanan di sini.'}
        </div>
      )}

      {view === 'list' && (
      <ul className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {visible.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            menusById={menusById}
            busy={busyId === order.id}
            onAccept={() =>
              changeStatus(order, 'accepted', `Pesanan ${order.code} diterima, stok dikurangi.`)
            }
            onReject={() => {
              if (!window.confirm(`Tolak pesanan ${order.code}?`)) return;
              changeStatus(order, 'cancelled', `Pesanan ${order.code} ditolak.`);
            }}
            onComplete={() =>
              changeStatus(order, 'completed', `Pesanan ${order.code} ditandai selesai.`)
            }
            onInvoice={() => openInvoice(order)}
            onCancelAccepted={() => {
              if (!window.confirm(`Batalkan pesanan ${order.code}? Stok akan dikembalikan.`)) return;
              changeStatus(order, 'cancelled', `Pesanan ${order.code} dibatalkan, stok dikembalikan.`);
            }}
          />
        ))}
      </ul>
      )}
    </section>
  );
}

function OrderCard({
  order,
  menusById,
  busy,
  onAccept,
  onReject,
  onComplete,
  onCancelAccepted,
  onInvoice,
}: {
  order: Order;
  menusById: Map<string, MenuItem>;
  busy: boolean;
  onAccept: () => void;
  onReject: () => void;
  onComplete: () => void;
  onCancelAccepted: () => void;
  onInvoice: () => void;
}) {
  // Before accepting, show whether stock covers each line.
  const stockProblems = order.status === 'pending'
    ? order.items.filter((item) => {
        const menu = menusById.get(item.menu_id);
        return menu && menu.stock < item.quantity && !menu.allow_preorder;
      })
    : [];

  return (
    <li className="flex flex-col rounded-[22px] bg-[#EFEBF8] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[15px] font-semibold text-[#1E1B2E]">{order.code}</p>
          <p className="text-xs text-[#5C5675]">Masuk {formatDateTime(order.created_at)}</p>
        </div>
        <span
          className={`shrink-0 rounded-[4px] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] ${STATUS_STYLE[order.status]}`}
        >
          {STATUS_LABEL[order.status]}
        </span>
      </div>

      <div className="mt-3 space-y-1 text-[13px] text-[#1E1B2E]">
        <p className="font-semibold">{order.customer_name}</p>
        <p>
          <span className="font-medium">{order.order_type}</span>
          <span className="text-[#5C5675]"> · {formatDay(order.order_date)}</span>
        </p>
        <p className="text-[#5C5675]">
          {order.payment_method} · {order.delivery_method}
        </p>
        {order.address && (
          <p className="flex items-start gap-1.5 text-[#5C5675]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5B56A3]" aria-hidden="true" />
            <span className="whitespace-pre-line">{order.address}</span>
          </p>
        )}
      </div>

      <ul className="mt-3 space-y-2 rounded-[16px] bg-white p-3">
        {order.items.map((item, idx) => {
          const menu = menusById.get(item.menu_id);
          const short = order.status === 'pending' && menu && menu.stock < item.quantity;
          return (
            <li key={`${item.menu_id}-${idx}`} className="text-[13px]">
              <div className="flex items-baseline justify-between gap-3">
                <span>
                  <span className="font-semibold tabular-nums">{item.quantity}×</span> {item.name}
                </span>
                <span className="tabular-nums text-[#5C5675]">
                  {formatRupiah(item.price * item.quantity)}
                </span>
              </div>
              {item.note && <p className="text-xs text-[#5C5675]">Catatan: {item.note}</p>}
              {order.status === 'pending' && menu && (
                <p className={`text-[11px] ${short ? 'text-[#6B2E78] font-medium' : 'text-[#5C5675]'}`}>
                  Stok sekarang {menu.stock}
                  {short && (menu.allow_preorder ? ' · sisanya pre-order' : ' · stok kurang')}
                </p>
              )}
              {order.status === 'accepted' && typeof item.deducted === 'number' && (
                <p className="text-[11px] text-[#5C5675]">
                  Stok dikurangi {item.deducted}
                  {item.deducted < item.quantity && ` · ${item.quantity - item.deducted} pre-order`}
                </p>
              )}
            </li>
          );
        })}
        <li className="flex items-baseline justify-between border-t border-[#5B56A3]/12 pt-2 text-[14px] font-bold">
          <span>Total</span>
          <span className="tabular-nums">{formatRupiah(order.total)}</span>
        </li>
      </ul>

      {stockProblems.length > 0 && (
        <p className="mt-2 text-xs font-medium text-[#6B2E78]">
          Tambah stok {stockProblems.map((i) => i.name).join(', ')} dulu, atau tolak pesanan ini.
        </p>
      )}

      {order.status === 'pending' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={onAccept} className={`${primaryButton} flex-1`}>
            <Check className="h-4 w-4" aria-hidden="true" />
            {busy ? 'Memproses…' : 'Terima & kurangi stok'}
          </button>
          <button type="button" disabled={busy} onClick={onReject} className={`${dangerButton} min-h-[44px]`}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Tolak
          </button>
        </div>
      )}
      {order.status === 'accepted' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={onComplete} className={`${primaryButton} flex-1`}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            {busy ? 'Memproses…' : 'Tandai selesai'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onCancelAccepted}
            className={`${dangerButton} min-h-[44px]`}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Batalkan
          </button>
        </div>
      )}
      {order.status !== 'cancelled' && (
        <button type="button" onClick={onInvoice} className={`${secondaryButton} mt-2 self-start`}>
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Buat invoice
        </button>
      )}
    </li>
  );
}
