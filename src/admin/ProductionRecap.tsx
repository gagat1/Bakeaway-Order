import { useMemo, useState } from 'react';
import { CalendarDays, Check, ClipboardList, Copy } from 'lucide-react';
import { MenuItem, Order } from '../types/menu';
import { secondaryButton } from './ui';

interface RecapLine {
  key: string;
  name: string;
  /** Accepted or completed orders: these will be made for sure. */
  confirmed: number;
  /** Orders still waiting to be accepted. */
  pending: number;
  notes: { code: string; quantity: number; note: string }[];
  sortIndex: number;
}

function jakartaToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function formatDay(ymd: string, withYear = true): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function formatShortDay(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Adds up every menu ordered for one date, skipping cancelled orders. */
function buildRecap(orders: Order[], date: string, menus: MenuItem[]) {
  const menuIndex = new Map(menus.map((m, i) => [m.id, i]));
  const lines = new Map<string, RecapLine>();
  let orderCount = 0;
  let pendingOrders = 0;

  for (const order of orders) {
    if (order.order_date !== date || order.status === 'cancelled') continue;
    orderCount += 1;
    if (order.status === 'pending') pendingOrders += 1;
    for (const item of order.items) {
      const key = item.menu_id || item.name;
      let line = lines.get(key);
      if (!line) {
        line = {
          key,
          // Use the current menu name when the menu still exists.
          name: menus.find((m) => m.id === item.menu_id)?.name ?? item.name,
          confirmed: 0,
          pending: 0,
          notes: [],
          sortIndex: menuIndex.get(item.menu_id) ?? Number.MAX_SAFE_INTEGER,
        };
        lines.set(key, line);
      }
      if (order.status === 'pending') line.pending += item.quantity;
      else line.confirmed += item.quantity;
      if (item.note.trim()) {
        line.notes.push({ code: order.code, quantity: item.quantity, note: item.note.trim() });
      }
    }
  }

  const sorted = [...lines.values()].sort(
    (a, b) => a.sortIndex - b.sortIndex || a.name.localeCompare(b.name)
  );
  return { lines: sorted, orderCount, pendingOrders };
}

export function ProductionRecap({ orders, menus }: { orders: Order[]; menus: MenuItem[] }) {
  const today = jakartaToday();
  const tomorrow = addDays(today, 1);
  const [date, setDate] = useState(today);
  const [includePending, setIncludePending] = useState(true);
  const [copied, setCopied] = useState(false);

  // Upcoming dates that have orders, for quick picking.
  const upcomingDates = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'cancelled' || o.order_date < today) continue;
      counts.set(o.order_date, (counts.get(o.order_date) ?? 0) + 1);
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [orders, today]);

  const recap = useMemo(() => buildRecap(orders, date, menus), [orders, date, menus]);
  const qty = (line: RecapLine) => line.confirmed + (includePending ? line.pending : 0);
  const shownLines = recap.lines.filter((line) => qty(line) > 0);
  const totalPieces = shownLines.reduce((sum, line) => sum + qty(line), 0);
  const hasPending = recap.lines.some((line) => line.pending > 0);

  const copyRecap = async () => {
    const text = [
      `Rekap produksi ${formatDay(date)}`,
      includePending && hasPending ? '(termasuk pesanan yang belum diterima)' : '',
      '',
      ...shownLines.flatMap((line) => [
        `${qty(line)} ${line.name}`,
        ...line.notes.map((n) => `   - ${n.code} (${n.quantity}): ${n.note}`),
      ]),
      '',
      `Total ${totalPieces} pcs dari ${includePending ? recap.orderCount : recap.orderCount - recap.pendingOrders} pesanan`,
    ]
      .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
      .join('\n')
      .trim();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Salin rekap ini:', text);
    }
  };

  const countFor = (d: string) => upcomingDates.find(([x]) => x === d)?.[1] ?? 0;
  const isOtherDate = date !== today && date !== tomorrow;
  const segment = (active: boolean) =>
    `relative flex min-h-[40px] min-w-0 flex-1 items-center justify-center gap-1 rounded-[50px] px-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
      active ? 'bg-[#363173] text-white' : 'text-[#1E1B2E] hover:bg-white/70'
    }`;

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-[22px] bg-[#EFEBF8] p-4 sm:p-5">
        <div className="flex w-full gap-1 rounded-[50px] bg-white p-1" role="group" aria-label="Tanggal rekap">
          {[
            { value: today, label: 'Hari ini' },
            { value: tomorrow, label: 'Besok' },
          ].map((q) => {
            const n = countFor(q.value);
            return (
              <button
                key={q.value}
                type="button"
                aria-pressed={date === q.value}
                onClick={() => setDate(q.value)}
                className={segment(date === q.value)}
              >
                {q.label}
                {n > 0 && <span className="opacity-70">({n})</span>}
              </button>
            );
          })}
          {/* The real date input covers the whole segment, so tapping anywhere opens the picker. */}
          <label className={segment(isOtherDate)}>
            <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{isOtherDate ? formatShortDay(date) : 'Tanggal lain'}</span>
            <input
              type="date"
              aria-label="Pilih tanggal lain"
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  /* not supported: the browser opens its own picker */
                }
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 text-base"
            />
          </label>
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-[#1E1B2E]">
          <input
            type="checkbox"
            checked={includePending}
            onChange={(e) => setIncludePending(e.target.checked)}
            className="h-4 w-4 accent-[#5B56A3]"
          />
          Ikutkan pesanan yang belum diterima (menunggu)
        </label>
      </div>

      <div className="rounded-[22px] border border-[#5B56A3]/15 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5B56A3]">
              Yang harus dibuat
            </p>
            <h3 className="mt-1 text-[17px] font-semibold text-[#1E1B2E]">{formatDay(date)}</h3>
            <p className="mt-0.5 text-xs text-[#5C5675]">
              {totalPieces} pcs · {recap.orderCount - (includePending ? 0 : recap.pendingOrders)}{' '}
              pesanan
              {recap.pendingOrders > 0 &&
                (includePending
                  ? ` (${recap.pendingOrders} masih menunggu)`
                  : ` · ${recap.pendingOrders} menunggu tidak dihitung`)}
            </p>
          </div>
          {shownLines.length > 0 && (
            <button type="button" onClick={copyRecap} className={secondaryButton}>
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? 'Tersalin' : 'Salin rekap'}
            </button>
          )}
        </div>

        {shownLines.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-[18px] bg-[#F8F6FC] px-6 py-10 text-center text-[13px] text-[#5C5675]">
            <ClipboardList className="mb-2 h-6 w-6 text-[#5B56A3]/60" aria-hidden="true" />
            Belum ada pesanan untuk tanggal ini.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[#5B56A3]/10">
            {shownLines.map((line) => (
              <li key={line.key} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-[14px] bg-[#5B56A3] px-2 text-[18px] font-bold tabular-nums text-white">
                    {qty(line)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-[#1E1B2E]">{line.name}</p>
                    {includePending && line.pending > 0 && (
                      <p className="text-[11px] text-[#5C5675]">
                        {line.confirmed} diterima · {line.pending} menunggu
                      </p>
                    )}
                  </div>
                </div>
                {line.notes.length > 0 && (
                  <ul className="mt-2 ml-[56px] space-y-1">
                    {line.notes.map((n, i) => (
                      <li key={i} className="text-xs text-[#5C5675]">
                        <span className="font-mono text-[11px] text-[#1E1B2E]">{n.code}</span> (
                        {n.quantity}): {n.note}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-xs text-[#5C5675]">
        Rekap dihitung dari tanggal order (hari ini untuk "Order Today", tanggal pilihan pelanggan
        untuk pre-order). Pesanan yang dibatalkan tidak dihitung.
      </p>
    </div>
  );
}
