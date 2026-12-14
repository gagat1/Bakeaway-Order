import { ArrowRight, ShoppingBag } from 'lucide-react';
import { formatRupiah } from '../utils/format';

interface StickyCartBarProps {
  totalItems: number;
  totalPrice: number;
  onOpenCart: () => void;
}

export function StickyCartBar({ totalItems, totalPrice, onOpenCart }: StickyCartBarProps) {
  if (totalItems <= 0) {
    return null;
  }

  return (
    <div className="fixed bottom-3 left-3 right-3 z-40 sm:left-auto sm:right-6 sm:bottom-6 sm:w-auto sm:min-w-[360px]">
      <button
        type="button"
        onClick={onOpenCart}
        aria-label="Open order summary"
        className="flex w-full min-h-[48px] items-center justify-between gap-4 rounded-[50px] bg-[#363173] px-5 py-2.5 text-white transition-transform duration-150 hover:bg-[#2B275E] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B56A3] cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#6B2E78] text-white shrink-0">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex items-center gap-2 text-left">
            <span className="tabular-nums text-sm font-semibold whitespace-nowrap">
              {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </span>
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <span className="tabular-nums text-sm font-medium text-[#F8F6FC] whitespace-nowrap">
              {formatRupiah(totalPrice)}
            </span>
          </div>
        </div>

        <span className="inline-flex items-center text-[#F8F6FC] shrink-0">
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
