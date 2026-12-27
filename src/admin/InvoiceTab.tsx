import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Download, FilePlus2, Gift, MessageCircle, Plus, Trash2 } from 'lucide-react';
import {
  Invoice,
  InvoiceLine,
  blankInvoice,
  emptyLine,
  formatIdr,
  invoiceFileName,
  invoiceFromOrder,
  invoiceMessage,
  invoiceTotals,
  lineAmount,
  loadDraft,
  saveDraft,
} from '../lib/invoice';
import { Category, MenuItem, Order } from '../types/menu';
import type { AdminContext } from './AdminApp';
import { InvoicePreview } from './InvoicePreview';
import {
  Field,
  SectionLabel,
  iconButton,
  inputClass,
  primaryButton,
  secondaryButton,
  timeInputClass,
} from './ui';

export interface InvoiceSeed {
  order: Order;
  /** Changes every time "Buat invoice" is pressed, so the same order can be loaded again. */
  nonce: number;
}

function toWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

function NumberInput({
  value,
  onChange,
  label,
  className = '',
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  className?: string;
}) {
  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      value={value ? value.toLocaleString('id-ID') : ''}
      placeholder="0"
      onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '')) || 0)}
      className={`${inputClass} tabular-nums ${className}`}
    />
  );
}

const CUSTOM = '__custom__';
const selectClass = `${inputClass} cursor-pointer appearance-none pr-10`;

function LinesEditor({
  lines,
  bonus,
  menus,
  categories,
  onChange,
}: {
  lines: InvoiceLine[];
  bonus: boolean;
  menus: MenuItem[];
  categories: Category[];
  onChange: (lines: InvoiceLine[]) => void;
}) {
  const update = (id: string, patch: Partial<InvoiceLine>) =>
    onChange(lines.map((line) => (line.id === id ? { ...line, ...patch } : line)));

  // Menus grouped by category, in the store's category order.
  const groups = useMemo(() => {
    const order = new Map(categories.map((c, i) => [c.name, i]));
    const byCat = new Map<string, MenuItem[]>();
    for (const m of menus) {
      const list = byCat.get(m.category) ?? [];
      list.push(m);
      byCat.set(m.category, list);
    }
    return [...byCat.entries()].sort(
      ([a], [b]) => (order.get(a) ?? 999) - (order.get(b) ?? 999) || a.localeCompare(b)
    );
  }, [menus, categories]);

  const pickMenu = (line: InvoiceLine, value: string) => {
    if (value === CUSTOM) {
      update(line.id, { custom: true });
      return;
    }
    const menu = menus.find((m) => m.id === value);
    if (!menu) {
      update(line.id, { name: '', custom: false });
      return;
    }
    // Picking a menu fills its name and current price (bonus lines stay FREE).
    update(line.id, { name: menu.name, price: bonus ? line.price : menu.price, custom: false });
  };

  return (
    <div className="space-y-3">
      {lines.map((line, index) => {
        const matched = menus.find((m) => m.name === line.name.trim());
        const isCustom = menus.length === 0 || line.custom || (!!line.name.trim() && !matched);
        return (
        <div key={line.id} className="rounded-[20px] bg-white p-3 sm:p-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1 space-y-2">
              {isCustom ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Nama item ${index + 1}`}
                    value={line.name}
                    onChange={(e) => update(line.id, { name: e.target.value, custom: true })}
                    placeholder="Nama item"
                    className={inputClass}
                    autoFocus={line.custom && !line.name}
                  />
                  {menus.length > 0 && (
                    <button
                      type="button"
                      onClick={() => update(line.id, { name: '', custom: false })}
                      className="shrink-0 text-xs font-medium text-[#5B56A3] underline-offset-4 hover:underline cursor-pointer"
                    >
                      Pilih menu
                    </button>
                  )}
                </div>
              ) : (
                <div className="relative">
                <select
                  aria-label={`Menu item ${index + 1}`}
                  value={matched?.id ?? ''}
                  onChange={(e) => pickMenu(line, e.target.value)}
                  className={`${selectClass} ${matched ? '' : 'text-[#5C5675]/80'}`}
                >
                  <option value="">Pilih menu…</option>
                  {groups.map(([category, items]) => (
                    <optgroup key={category} label={category}>
                      {items.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <option value={CUSTOM}>Item lain (ketik manual)…</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B56A3]"
                  aria-hidden="true"
                />
                </div>
              )}
              <input
                type="text"
                aria-label={`Keterangan item ${index + 1}`}
                value={line.description}
                onChange={(e) => update(line.id, { description: e.target.value })}
                placeholder="Keterangan (opsional)"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() => onChange(lines.filter((l) => l.id !== line.id))}
              aria-label={`Hapus item ${index + 1}`}
              className={iconButton}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-[88px_1fr] gap-2 sm:grid-cols-[100px_1fr_auto] sm:items-center">
            <label className="block">
              <span className="mb-1 block text-[11px] text-[#5C5675]">Qty</span>
              <NumberInput
                label={`Jumlah item ${index + 1}`}
                value={line.qty}
                onChange={(qty) => update(line.id, { qty })}
                className="text-center"
              />
            </label>
            {bonus ? (
              <p className="self-end pb-3 text-right text-xs font-medium text-[#5B56A3] sm:col-span-2">
                FREE
              </p>
            ) : (
              <>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-[#5C5675]">Harga satuan (Rp)</span>
                  <NumberInput
                    label={`Harga satuan item ${index + 1}`}
                    value={line.price}
                    onChange={(price) => update(line.id, { price })}
                  />
                </label>
                <p className="col-span-2 text-right text-xs text-[#5C5675] sm:col-span-1 sm:self-end sm:pb-3 sm:text-[13px]">
                  {lineAmount(line) === 0 ? 'FREE' : formatIdr(lineAmount(line))}
                </p>
              </>
            )}
          </div>
        </div>
        );
      })}
    </div>
  );
}

export function InvoiceTab({ catalog, orders, notify, seed }: AdminContext & { seed: InvoiceSeed | null }) {
  const [invoice, setInvoice] = useState<Invoice>(() => loadDraft() ?? blankInvoice());
  const [pdf, setPdf] = useState<{ key: string; blob: Blob } | null>(null);
  const [building, setBuilding] = useState(false);
  const [busy, setBusy] = useState<'download' | 'share' | null>(null);
  const lastSeed = useRef<number | null>(null);

  // Load an order picked from the Pesanan tab.
  useEffect(() => {
    if (!seed || lastSeed.current === seed.nonce) return;
    lastSeed.current = seed.nonce;
    setInvoice(invoiceFromOrder(seed.order));
  }, [seed]);

  useEffect(() => saveDraft(invoice), [invoice]);

  // Keep a ready PDF of the current invoice, so sharing can start right
  // away inside the tap (phones refuse to share after a long wait).
  const key = useMemo(() => JSON.stringify(invoice), [invoice]);
  useEffect(() => {
    let cancelled = false;
    setBuilding(true);
    const timer = window.setTimeout(async () => {
      try {
        const { buildInvoicePdf } = await import('../lib/invoicePdf');
        const blob = await buildInvoicePdf(invoice);
        if (!cancelled) setPdf({ key, blob });
      } catch {
        /* shown when the admin presses a button */
      } finally {
        if (!cancelled) setBuilding(false);
      }
    }, 500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [invoice, key]);

  const patch = (p: Partial<Invoice>) => setInvoice((cur) => ({ ...cur, ...p }));
  const { subtotal, discount, total } = invoiceTotals(invoice);
  const fileName = invoiceFileName(invoice);

  const recentOrders = useMemo(
    () => (orders ?? []).filter((o) => o.status !== 'cancelled').slice(0, 30),
    [orders]
  );
  const sellableMenus = catalog.menus;

  const getBlob = async (): Promise<Blob> => {
    if (pdf && pdf.key === key) return pdf.blob;
    const { buildInvoicePdf } = await import('../lib/invoicePdf');
    return buildInvoicePdf(invoice);
  };

  const validate = (): boolean => {
    if (!invoice.items.some((l) => l.name.trim())) {
      notify('Tambahkan minimal satu item dulu.', 'error');
      return false;
    }
    return true;
  };

  const download = async (blob?: Blob) => {
    const data = blob ?? (await getBlob());
    const url = URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const handleDownload = async () => {
    if (!validate()) return;
    setBusy('download');
    try {
      await download();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal membuat PDF.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    if (!validate()) return;
    setBusy('share');
    try {
      const blob = await getBlob();
      const file = new File([blob], fileName, { type: 'application/pdf' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          // The share sheet lets the admin pick WhatsApp and the customer's chat.
          await navigator.share({ files: [file], title: fileName });
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (err instanceof DOMException && err.name === 'NotAllowedError') {
            notify('PDF sudah siap. Ketuk "Kirim ke WhatsApp" sekali lagi.', 'error');
            return;
          }
          throw err;
        }
      }
      // Computers can't attach a file through a WhatsApp link: save the PDF,
      // then open the chat with the message so the admin can attach it.
      await download(blob);
      const phone = toWhatsAppNumber(invoice.phone);
      const text = encodeURIComponent(invoiceMessage(invoice));
      window.open(phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`, '_blank');
      notify('PDF tersimpan. Lampirkan file-nya di chat WhatsApp yang terbuka.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mengirim invoice.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const startBlank = () => {
    if (!window.confirm('Mulai invoice baru? Isi invoice sekarang akan dihapus.')) return;
    setInvoice(blankInvoice());
  };

  const loadOrder = (id: string) => {
    const order = recentOrders.find((o) => o.id === id);
    if (order) setInvoice(invoiceFromOrder(order));
  };

  return (
    <section aria-label="Invoice" className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={startBlank} className={secondaryButton}>
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            Invoice baru
          </button>
          {recentOrders.length > 0 && (
            <select
              aria-label="Isi dari pesanan"
              value=""
              onChange={(e) => e.target.value && loadOrder(e.target.value)}
              className="min-h-[40px] min-w-0 max-w-full flex-1 cursor-pointer rounded-[50px] border border-[#5B56A3]/25 bg-white px-4 text-base text-[#1E1B2E] sm:flex-none sm:text-xs"
            >
              <option value="">Isi dari pesanan…</option>
              {recentOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} · {o.customer_name} · {formatIdr(o.total)}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="space-y-4 rounded-[25px] bg-[#EFEBF8] p-5 sm:p-6">
          <div className="border-b border-[#5B56A3]/20 pb-2">
            <SectionLabel>Info invoice</SectionLabel>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field htmlFor="inv-billed" label="Billed to (nama pelanggan)">
              <input
                id="inv-billed"
                type="text"
                value={invoice.billedTo}
                onChange={(e) => patch({ billedTo: e.target.value })}
                placeholder="mis. Rizka & Vinda"
                className={inputClass}
              />
            </Field>
            <Field htmlFor="inv-phone" label="WhatsApp pelanggan" hint="Opsional, tidak tercetak di invoice.">
              <input
                id="inv-phone"
                type="tel"
                inputMode="tel"
                value={invoice.phone}
                onChange={(e) => patch({ phone: e.target.value })}
                placeholder="0812xxxxxxx"
                className={inputClass}
              />
            </Field>
            <Field htmlFor="inv-number" label="Invoice number">
              <input
                id="inv-number"
                type="text"
                value={invoice.number}
                onChange={(e) => patch({ number: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field htmlFor="inv-payment" label="Payment details">
              <input
                id="inv-payment"
                type="text"
                value={invoice.payment}
                onChange={(e) => patch({ payment: e.target.value })}
                placeholder="QRIS / CASH"
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field htmlFor="inv-date" label="Invoice date">
                <input
                  id="inv-date"
                  type="date"
                  value={invoice.date}
                  onChange={(e) => patch({ date: e.target.value })}
                  className={timeInputClass}
                />
              </Field>
              <Field htmlFor="inv-due" label="Due date">
                <input
                  id="inv-due"
                  type="date"
                  value={invoice.dueDate}
                  onChange={(e) => patch({ dueDate: e.target.value })}
                  className={timeInputClass}
                />
              </Field>
            </div>
            <Field htmlFor="inv-details" label="Details">
              <input
                id="inv-details"
                type="text"
                value={invoice.details}
                onChange={(e) => patch({ details: e.target.value })}
                placeholder="mis. Pre-Order 28 Dec 2026 · Self Pickup"
                className={inputClass}
              />
            </Field>
          </div>
        </div>

        <div className="space-y-4 rounded-[25px] bg-[#EFEBF8] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#5B56A3]/20 pb-2">
            <SectionLabel>Order detail</SectionLabel>
            <span className="text-xs text-[#5C5675]">{invoice.items.length} item</span>
          </div>
          <LinesEditor
            lines={invoice.items}
            bonus={false}
            menus={sellableMenus}
            categories={catalog.categories}
            onChange={(items) => patch({ items })}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => patch({ items: [...invoice.items, emptyLine()] })}
              className={secondaryButton}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah item
            </button>
          </div>
        </div>

        <div className="space-y-4 rounded-[25px] bg-[#EFEBF8] p-5 sm:p-6">
          <div className="border-b border-[#5B56A3]/20 pb-2">
            <SectionLabel>Complimentary / free bonus</SectionLabel>
          </div>
          {invoice.bonus.length === 0 ? (
            <p className="text-xs text-[#5C5675]">Opsional. Bagian ini tidak tercetak kalau kosong.</p>
          ) : (
            <LinesEditor
              lines={invoice.bonus}
              bonus
              menus={sellableMenus}
              categories={catalog.categories}
              onChange={(bonus) => patch({ bonus })}
            />
          )}
          <button
            type="button"
            onClick={() => patch({ bonus: [...invoice.bonus, emptyLine()] })}
            className={secondaryButton}
          >
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            Tambah bonus
          </button>
        </div>

        <div className="space-y-3 rounded-[25px] bg-[#EFEBF8] p-5 sm:p-6">
          <div className="border-b border-[#5B56A3]/20 pb-2">
            <SectionLabel>Total</SectionLabel>
          </div>
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-[#5C5675]">Subtotal</span>
            <span className="tabular-nums">{formatIdr(subtotal)}</span>
          </div>
          <label className="flex items-center justify-between gap-3 text-[13px]">
            <span className="text-[#5C5675]">Discount (Rp)</span>
            <NumberInput
              label="Discount"
              value={invoice.discount}
              onChange={(value) => patch({ discount: value })}
              className="max-w-[180px] text-right"
            />
          </label>
          {invoice.discount > subtotal && (
            <p className="text-xs text-[#6B2E78]">Diskon lebih besar dari subtotal, dihitung {formatIdr(discount)}.</p>
          )}
          <div className="flex items-center justify-between border-t border-[#5B56A3]/15 pt-3 text-[15px] font-bold">
            <span>Total</span>
            <span className="tabular-nums">{formatIdr(total)}</span>
          </div>
        </div>
      </div>

      <div className="lg:sticky lg:top-20 lg:self-start">
        <div className="mb-2 flex items-center justify-between">
          <SectionLabel>Pratinjau</SectionLabel>
          <span className="text-[11px] text-[#5C5675]">{building ? 'Menyiapkan PDF…' : 'PDF siap'}</span>
        </div>
        <InvoicePreview invoice={invoice} />
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={busy !== null}
            className={`${secondaryButton} order-2 min-h-[44px] text-sm sm:order-1`}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {busy === 'download' ? 'Membuat…' : 'Download PDF'}
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={busy !== null}
            className={`${primaryButton} order-1 whitespace-nowrap sm:order-2`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {busy === 'share' ? 'Menyiapkan…' : 'Kirim ke WhatsApp'}
          </button>
        </div>
      </div>
    </section>
  );
}
