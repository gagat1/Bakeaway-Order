import { useLayoutEffect, useRef, useState } from 'react';
import {
  Invoice,
  InvoiceLine,
  formatIdr,
  formatInvoiceDate,
  invoiceTotals,
  lineAmount,
  printableLines,
} from '../lib/invoice';

// Drawn at the design's own size (924 px wide A4) and scaled to fit, so the
// preview matches the exported PDF.
const DESIGN_W = 924;
const DESIGN_H = 1307;

function Section({ title, lines, bonus }: { title: string; lines: InvoiceLine[]; bonus: boolean }) {
  return (
    <div>
      <div className="flex items-center border-y border-[#E4E5EA] py-[12px] text-[12px] font-medium uppercase tracking-[0.06em] text-[#6B6F7B]">
        <span className="flex-1">{title}</span>
        <span className="w-[110px] text-center">Qty</span>
        <span className="w-[200px] text-right">Amount</span>
      </div>
      <div className="pt-[20px] pb-[4px]">
        {lines.map((line) => (
          <div key={line.id} className="flex items-start pb-[18px] text-[15px] leading-[22px]">
            <div className="min-w-0 flex-1 pr-[40px]">
              <p className="font-medium text-[#1F2024] break-words">{line.name}</p>
              {line.description.trim() && (
                <p className="mt-[2px] text-[#6B6F7B] break-words">{line.description}</p>
              )}
            </div>
            <span className="w-[110px] text-center text-[#1F2024]">{Math.max(0, Math.round(line.qty))}</span>
            <span className="w-[200px] text-right text-[#1F2024]">
              {bonus || lineAmount(line) === 0 ? 'FREE' : formatIdr(lineAmount(line))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InvoicePreview({ invoice }: { invoice: Invoice }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const [height, setHeight] = useState(DESIGN_H);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const pageEl = pageRef.current;
    if (!wrap || !pageEl) return;
    const update = () => {
      setScale(wrap.clientWidth / DESIGN_W);
      setHeight(Math.max(DESIGN_H, pageEl.scrollHeight));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    observer.observe(pageEl);
    return () => observer.disconnect();
  }, []);

  const items = printableLines(invoice.items);
  const bonus = printableLines(invoice.bonus);
  const { subtotal, discount, total } = invoiceTotals(invoice);

  const info: [string, string, 'left' | 'right'][] = [
    ['Billed to', invoice.billedTo || '-', 'left'],
    ['Invoice number', invoice.number || '-', 'left'],
    ['Invoice date', formatInvoiceDate(invoice.date), 'right'],
    ['Payment Details', invoice.payment || '-', 'left'],
    ['Details', invoice.details || '-', 'left'],
    ['Due date', formatInvoiceDate(invoice.dueDate), 'right'],
  ];

  return (
    <div
      ref={wrapRef}
      className="relative w-full overflow-hidden rounded-[12px] shadow-[0_1px_8px_rgba(30,27,46,0.12)]"
      style={{ height: height * scale }}
      aria-label="Pratinjau invoice"
    >
      <div
        ref={pageRef}
        className="invoice-font absolute left-0 top-0 bg-[#F8F9FB] px-[25px] pb-[60px] text-[#1F2024]"
        style={{ width: DESIGN_W, minHeight: DESIGN_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}
      >
        <div className="flex items-center justify-between pt-[62px] pr-[34px] pl-[13px]">
          <img
            src="/assets/aistudio/logo-bakeaway_d03f7d67.png"
            alt="Bakeaway"
            className="h-[74px] w-auto"
          />
          <p className="text-[42px] font-semibold tracking-[0.01em]">INVOICE</p>
        </div>

        <div className="mt-[54px] flex min-h-[927px] flex-col rounded-[16px] border border-[#E7E8EC] bg-white px-[25px] pt-[33px] pb-[46px]">
          <div className="grid grid-cols-[391px_1fr_120px] gap-y-[30px]">
            {info.map(([label, value, align]) => (
              <div key={label} className={align === 'right' ? 'text-right' : 'pr-[30px]'}>
                <p className="text-[15px] text-[#6B6F7B]">{label}</p>
                <p className="mt-[8px] text-[15px] font-semibold break-words">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-[42px]">
            <Section title="Order Detail" lines={items} bonus={false} />
            {bonus.length > 0 && <Section title="Complimentary / Free Bonus" lines={bonus} bonus />}
          </div>

          <div className="mt-[40px] ml-auto w-[373px] text-[15px]">
            <div className="flex justify-between py-[9px]">
              <span>Subtotal</span>
              <span>{formatIdr(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between py-[9px]">
                <span>Discount</span>
                <span>{formatIdr(discount)}</span>
              </div>
            )}
            <div className="mt-[9px] flex justify-between border-t border-[#E4E5EA] pt-[18px] font-semibold">
              <span>Total</span>
              <span>{formatIdr(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
