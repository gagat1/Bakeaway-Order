import type { jsPDF as JsPDF } from 'jspdf';
import {
  Invoice,
  InvoiceLine,
  formatIdr,
  formatInvoiceDate,
  invoiceTotals,
  lineAmount,
  printableLines,
} from './invoice';

// Positions follow the Figma design (A4, 924 px wide = 210 mm).
const PAGE_W = 210;
const PAGE_H = 297;
const CARD_X = 5.7;
const CARD_W = 198.9;
const CARD_TOP_FIRST = 43.2;
const CARD_TOP_NEXT = 14;
const CARD_MIN_BOTTOM = 253.9;
const CARD_RADIUS = 3.6;
const LEFT = 11.4;
const RIGHT = 198.4;
const COL2 = 100.2;
const QTY_X = 150;
const NAME_WIDTH = 118;
const PAGE_BOTTOM_LIMIT = PAGE_H - 16;

const COLOR = {
  page: '#F8F9FB',
  card: '#FFFFFF',
  border: '#E7E8EC',
  rule: '#E4E5EA',
  text: '#1F2024',
  muted: '#6B6F7B',
};

const LOGO_URL = '/assets/aistudio/logo-bakeaway_d03f7d67.png';
const LOGO_RATIO = 304 / 1166;
const FONT_FILES = {
  normal: '/fonts/Inter-400.ttf',
  medium: '/fonts/Inter-500.ttf',
  bold: '/fonts/Inter-600.ttf',
} as const;
type Weight = keyof typeof FONT_FILES;

type Op = (doc: JsPDF) => void;
interface PageLayout {
  cardTop: number;
  cardBottom: number;
  ops: Op[];
}

let assetsPromise: Promise<{ fonts: Record<Weight, string>; logo: Uint8Array | null }> | null = null;

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function loadAssets() {
  assetsPromise ??= (async () => {
    const entries = await Promise.all(
      (Object.keys(FONT_FILES) as Weight[]).map(async (weight) => {
        const res = await fetch(FONT_FILES[weight]);
        if (!res.ok) throw new Error('Font invoice gagal dimuat.');
        return [weight, toBase64(await res.arrayBuffer())] as const;
      })
    );
    let logo: Uint8Array | null = null;
    try {
      const res = await fetch(LOGO_URL);
      if (res.ok) logo = new Uint8Array(await res.arrayBuffer());
    } catch {
      logo = null;
    }
    return { fonts: Object.fromEntries(entries) as Record<Weight, string>, logo };
  })().catch((err) => {
    assetsPromise = null; // allow a retry
    throw err;
  });
  return assetsPromise;
}

/** Baseline for text whose visual centre should sit at `center` (mm). */
function baseline(center: number, sizePt: number): number {
  return center + sizePt * 0.128;
}

export async function buildInvoicePdf(invoice: Invoice): Promise<Blob> {
  const [{ jsPDF }, assets] = await Promise.all([import('jspdf'), loadAssets()]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  for (const weight of Object.keys(FONT_FILES) as Weight[]) {
    const file = `Inter-${weight}.ttf`;
    doc.addFileToVFS(file, assets.fonts[weight]);
    doc.addFont(file, 'Inter', weight);
  }
  doc.setProperties({ title: `Invoice ${invoice.number}`, creator: 'Bakeaway' });

  const text = (
    value: string,
    x: number,
    center: number,
    opts: { size: number; weight?: Weight; color?: string; align?: 'left' | 'right' | 'center'; spacing?: number }
  ): Op => (d) => {
    d.setFont('Inter', opts.weight ?? 'normal');
    d.setFontSize(opts.size);
    d.setTextColor(opts.color ?? COLOR.text);
    // jsPDF leaves letter spacing out of its alignment maths: shift by hand.
    const spacing = opts.spacing ?? 0;
    const extra = spacing * value.length;
    const align = opts.align ?? 'left';
    const shift = align === 'right' ? -extra : align === 'center' ? -extra / 2 : 0;
    d.text(value, x + shift, baseline(center, opts.size), { align, charSpace: spacing });
  };
  const rule = (y: number, x1 = LEFT, x2 = RIGHT): Op => (d) => {
    d.setDrawColor(COLOR.rule);
    d.setLineWidth(0.25);
    d.line(x1, y, x2, y);
  };
  const wrap = (value: string, size: number, weight: Weight, width: number): string[] => {
    doc.setFont('Inter', weight);
    doc.setFontSize(size);
    return doc.splitTextToSize(value, width) as string[];
  };

  // ---- Layout pass: place everything, starting a new page when needed. ----
  const pages: PageLayout[] = [{ cardTop: CARD_TOP_FIRST, cardBottom: CARD_MIN_BOTTOM, ops: [] }];
  let page = pages[0];
  let y = 0;
  const push = (op: Op) => page.ops.push(op);
  const newPage = () => {
    page.cardBottom = Math.max(y + 6, page.cardTop + 20);
    page = { cardTop: CARD_TOP_NEXT, cardBottom: 0, ops: [] };
    pages.push(page);
    y = CARD_TOP_NEXT + 8;
  };
  const ensure = (height: number) => {
    if (y + height > PAGE_BOTTOM_LIMIT) newPage();
  };

  // Info grid
  const info: [string, string, number, 'left' | 'right'][][] = [
    [
      ['Billed to', invoice.billedTo || '-', LEFT, 'left'],
      ['Invoice number', invoice.number || '-', COL2, 'left'],
      ['Invoice date', formatInvoiceDate(invoice.date), RIGHT, 'right'],
    ],
    [
      ['Payment Details', invoice.payment || '-', LEFT, 'left'],
      ['Details', invoice.details || '-', COL2, 'left'],
      ['Due date', formatInvoiceDate(invoice.dueDate), RIGHT, 'right'],
    ],
  ];
  y = 53;
  for (const row of info) {
    let rowHeight = 0;
    for (const [label, value, x, align] of row) {
      const width = align === 'right' ? 30 : x === LEFT ? COL2 - LEFT - 8 : RIGHT - COL2 - 34;
      const lines = wrap(value, 9.5, 'bold', width);
      push(text(label, x, y, { size: 9.5, color: COLOR.muted, align }));
      lines.forEach((line, i) =>
        push(text(line, x, y + 6.6 + i * 4.8, { size: 9.5, weight: 'bold', align }))
      );
      rowHeight = Math.max(rowHeight, 6.6 + (lines.length - 1) * 4.8);
    }
    y += Math.max(18.8, rowHeight + 12.2);
  }
  y = Math.max(y + 4.2, 93.9);

  const section = (title: string, lines: InvoiceLine[], bonus: boolean) => {
    ensure(30);
    const top = y;
    push(rule(top));
    push(text(title.toUpperCase(), LEFT, top + 5, { size: 7.5, weight: 'medium', color: COLOR.muted, spacing: 0.25 }));
    push(text('QTY', QTY_X, top + 5, { size: 7.5, weight: 'medium', color: COLOR.muted, align: 'center', spacing: 0.25 }));
    push(text('AMOUNT', RIGHT, top + 5, { size: 7.5, weight: 'medium', color: COLOR.muted, align: 'right', spacing: 0.25 }));
    push(rule(top + 9.7));
    y = top + 16.8;
    for (const line of lines) {
      const nameLines = wrap(line.name.trim(), 9.5, 'medium', NAME_WIDTH);
      const descLines = line.description.trim()
        ? wrap(line.description.trim(), 9.5, 'normal', NAME_WIDTH)
        : [];
      const height = nameLines.length * 4.9 + descLines.length * 5.4 + 4.4;
      ensure(height);
      const rowY = y;
      nameLines.forEach((t, i) => push(text(t, LEFT, rowY + i * 4.9, { size: 9.5, weight: 'medium' })));
      descLines.forEach((t, i) =>
        push(text(t, LEFT, rowY + nameLines.length * 4.9 + 0.55 + i * 5.4, { size: 9.5, color: COLOR.muted }))
      );
      const amount = bonus || lineAmount(line) === 0 ? 'FREE' : formatIdr(lineAmount(line));
      push(text(String(Math.max(0, Math.round(line.qty))), QTY_X, rowY, { size: 9.5, align: 'center' }));
      push(text(amount, RIGHT, rowY, { size: 9.5, align: 'right' }));
      y += height;
    }
    y += 1;
  };

  const items = printableLines(invoice.items);
  const bonus = printableLines(invoice.bonus);
  section('Order Detail', items, false);
  if (bonus.length) section('Complimentary / Free Bonus', bonus, true);

  // Totals
  const { subtotal, discount, total } = invoiceTotals(invoice);
  ensure(discount > 0 ? 38 : 30);
  y += 10.6;
  const TOT_L = 112.5;
  const TOT_R = 197.3;
  push(text('Subtotal', TOT_L, y, { size: 9.5 }));
  push(text(formatIdr(subtotal), TOT_R, y, { size: 9.5, align: 'right' }));
  if (discount > 0) {
    y += 9.1;
    push(text('Discount', TOT_L, y, { size: 9.5 }));
    push(text(formatIdr(discount), TOT_R, y, { size: 9.5, align: 'right' }));
  }
  y += 6.6;
  push(rule(y, TOT_L, TOT_R));
  y += 6.8;
  push(text('Total', TOT_L, y, { size: 9.5, weight: 'bold' }));
  push(text(formatIdr(total), TOT_R, y, { size: 9.5, weight: 'bold', align: 'right' }));
  page.cardBottom = Math.max(y + 13.4, pages.length === 1 ? CARD_MIN_BOTTOM : 0);

  // ---- Draw pass ----
  pages.forEach((p, index) => {
    if (index > 0) doc.addPage();
    doc.setFillColor(COLOR.page);
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
    if (index === 0) {
      if (assets.logo) {
        doc.addImage(assets.logo, 'PNG', 8.6, 14.1, 64.3, 64.3 * LOGO_RATIO, 'logo', 'FAST');
      }
      text('INVOICE', 196.6, 22.1, { size: 27, weight: 'bold', align: 'right' })(doc);
    }
    doc.setFillColor(COLOR.card);
    doc.setDrawColor(COLOR.border);
    doc.setLineWidth(0.25);
    doc.roundedRect(CARD_X, p.cardTop, CARD_W, p.cardBottom - p.cardTop, CARD_RADIUS, CARD_RADIUS, 'FD');
    p.ops.forEach((op) => op(doc));
    if (pages.length > 1) {
      text(`${index + 1} / ${pages.length}`, PAGE_W / 2, PAGE_H - 8, { size: 7.5, color: COLOR.muted, align: 'center' })(doc);
    }
  });

  return doc.output('blob');
}
