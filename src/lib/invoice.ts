import type { Order } from '../types/menu';

export interface InvoiceLine {
  id: string;
  name: string;
  /** Optional second line under the name, e.g. "Estimated +- 120 Cup". */
  description: string;
  qty: number;
  /** Price per unit in rupiah. 0 shows as FREE. */
  price: number;
  /** True when the name is typed by hand instead of picked from the menu. */
  custom?: boolean;
}

export interface Invoice {
  number: string;
  /** YYYY-MM-DD */
  date: string;
  /** YYYY-MM-DD, or empty for "-". */
  dueDate: string;
  billedTo: string;
  /** Customer WhatsApp number, only used to open their chat. Not printed. */
  phone: string;
  payment: string;
  details: string;
  items: InvoiceLine[];
  /** Complimentary items, always shown as FREE. */
  bonus: InvoiceLine[];
  discount: number;
}

const DRAFT_KEY = 'bakeaway_invoice_draft_v1';
const SEQ_KEY = 'bakeaway_invoice_seq_v1';

export function newLineId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function emptyLine(): InvoiceLine {
  return { id: newLineId(), name: '', description: '', qty: 1, price: 0 };
}

export function jakartaToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Next invoice number for invoices not made from an order, e.g. INV-261227-01. */
export function nextInvoiceNumber(): string {
  const today = jakartaToday();
  let n = 1;
  try {
    const saved = JSON.parse(window.localStorage.getItem(SEQ_KEY) ?? 'null') as
      | { date: string; n: number }
      | null;
    if (saved && saved.date === today) n = saved.n + 1;
    window.localStorage.setItem(SEQ_KEY, JSON.stringify({ date: today, n }));
  } catch {
    /* storage unavailable: keep 1 */
  }
  return `#INV-${today.slice(2).replace(/-/g, '')}-${String(n).padStart(2, '0')}`;
}

export function blankInvoice(): Invoice {
  return {
    number: nextInvoiceNumber(),
    date: jakartaToday(),
    dueDate: '',
    billedTo: '',
    phone: '',
    payment: 'QRIS / CASH',
    details: '',
    items: [emptyLine()],
    bonus: [],
    discount: 0,
  };
}

function formatOrderDay(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function invoiceFromOrder(order: Order): Invoice {
  return {
    number: `#${order.code}`,
    date: jakartaToday(),
    dueDate: '',
    billedTo: order.customer_name,
    phone: '',
    payment: order.payment_method,
    details: `${order.order_type} ${formatOrderDay(order.order_date)} · ${order.delivery_method}`,
    items: order.items.map((item) => ({
      id: newLineId(),
      name: item.name,
      description: item.note,
      qty: item.quantity,
      price: item.price,
    })),
    bonus: [],
    discount: 0,
  };
}

export function loadDraft(): Invoice | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Invoice>;
    if (!parsed || !Array.isArray(parsed.items)) return null;
    return { ...blankInvoiceShape(), ...parsed } as Invoice;
  } catch {
    return null;
  }
}

function blankInvoiceShape(): Invoice {
  return {
    number: '',
    date: jakartaToday(),
    dueDate: '',
    billedTo: '',
    phone: '',
    payment: '',
    details: '',
    items: [],
    bonus: [],
    discount: 0,
  };
}

export function saveDraft(invoice: Invoice): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(invoice));
  } catch {
    /* storage full or unavailable: the draft just isn't kept */
  }
}

export function lineAmount(line: InvoiceLine): number {
  return Math.max(0, Math.round(line.qty)) * Math.max(0, Math.round(line.price));
}

export function invoiceTotals(invoice: Invoice) {
  const subtotal = invoice.items.reduce((sum, line) => sum + lineAmount(line), 0);
  const discount = Math.min(subtotal, Math.max(0, Math.round(invoice.discount)));
  return { subtotal, discount, total: subtotal - discount };
}

/** IDR 1,600,000 — the format used on the invoice design. */
export function formatIdr(amount: number): string {
  return `IDR ${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatInvoiceDate(ymd: string): string {
  if (!ymd) return '-';
  return formatOrderDay(ymd);
}

/** Lines worth printing: a line needs at least a name. */
export function printableLines(lines: InvoiceLine[]): InvoiceLine[] {
  return lines.filter((line) => line.name.trim());
}

export function invoiceFileName(invoice: Invoice): string {
  const safe = invoice.number.replace(/^#/, '').replace(/[^A-Za-z0-9-_]+/g, '-') || 'invoice';
  return `Invoice-${safe}.pdf`;
}

/** Text sent along with the PDF on WhatsApp. */
export function invoiceMessage(invoice: Invoice): string {
  const { total } = invoiceTotals(invoice);
  return [
    `Halo ${invoice.billedTo || 'Kak'}, berikut invoice dari Bakeaway.`,
    `No. invoice: ${invoice.number}`,
    `Total: ${formatIdr(total)}`,
    invoice.payment ? `Pembayaran: ${invoice.payment}` : '',
    '',
    'Terima kasih!',
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n');
}
