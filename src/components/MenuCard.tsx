import { Minus, Plus } from 'lucide-react';
import { MenuItem } from '../types/menu';
import { formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';

interface MenuCardProps {
  item: MenuItem;
  quantity: number;
  onAdd: (item: MenuItem) => void;
  onUpdateQty: (id: string, delta: number) => void;
}

export function MenuCard({ item, quantity, onAdd, onUpdateQty }: MenuCardProps) {
  const isAvailable = item.is_ready && item.stock > 0;
  const reachedMaxStock = quantity >= item.stock;

  return (
    <article
      className={`group flex h-full flex-col justify-between rounded-[16px] sm:rounded-[24px] bg-[#EFEBF8] p-2 sm:p-4 lg:p-5 transition-colors duration-200 ${
        !isAvailable ? 'opacity-80' : ''
      }`}
    >
      <div>
        <div className="relative aspect-[15/16] w-full overflow-hidden rounded-[12px] sm:rounded-[18px] bg-[#E3DCF2]">
          <DishImage
            src={item.image_url}
            alt={item.name}
            category={item.category}
            isReady={isAvailable}
            crop={item.image_crop}
            className="h-full w-full"
          />
          {!isAvailable && (
            <div className="absolute inset-0 flex items-start justify-end bg-[#1E1B2E]/30 p-2 sm:p-3">
              <span className="rounded-[4px] bg-[#1E1B2E] px-2 py-0.5 sm:px-2.5 sm:py-1 font-mono text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.08em] text-white">
                Sold Out
              </span>
            </div>
          )}
        </div>

        <div className="mt-2 sm:mt-3.5 flex items-center justify-between gap-1.5 font-mono text-[8px] sm:text-[10px] uppercase tracking-[0.08em] text-[#5B56A3]">
          <span className="truncate">{item.category}</span>
          <span className={`tabular-nums shrink-0 ${isAvailable ? 'text-[#5C5675]' : 'text-[#5C5675]'}`}>
            {isAvailable ? `Stock: ${item.stock}` : 'Sold Out'}
          </span>
        </div>

        <h3
          className={`mt-1 text-[13px] sm:text-base lg:text-lg font-semibold leading-snug tracking-tight line-clamp-2 ${
            isAvailable ? 'text-[#1E1B2E]' : 'text-[#5C5675]'
          }`}
        >
          {item.name}
        </h3>
      </div>

      <div className="mt-2.5 sm:mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 border-t border-[#5B56A3]/15 pt-2 sm:pt-3.5">
        <span
          className={`tabular-nums text-[13px] sm:text-base font-bold ${
            isAvailable ? 'text-[#1E1B2E]' : 'text-[#5C5675]'
          }`}
        >
          {formatRupiah(item.price)}
        </span>

        {!isAvailable ? (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="min-h-[38px] sm:min-h-[44px] w-full sm:w-auto cursor-not-allowed rounded-[50px] border border-[#1E1B2E]/15 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-medium text-[#5C5675] whitespace-nowrap shrink-0"
          >
            Sold Out
          </button>
        ) : quantity === 0 ? (
          <button
            type="button"
            onClick={() => onAdd(item)}
            className="min-h-[38px] sm:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-[50px] border border-[#5B56A3] bg-transparent px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-[#5B56A3] transition-colors duration-150 hover:bg-[#5B56A3] hover:text-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B56A3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        ) : (
          <div
            className="inline-flex min-h-[38px] sm:min-h-[44px] w-full sm:w-auto items-center justify-between rounded-[50px] bg-[#5B56A3] text-white shrink-0"
            role="group"
            aria-label={`Quantity for ${item.name}`}
          >
            <button
              type="button"
              onClick={() => onUpdateQty(item.id, -1)}
              aria-label={`Decrease quantity of ${item.name}`}
              className="flex h-[38px] w-[38px] sm:h-[44px] sm:w-[44px] items-center justify-center rounded-l-[50px] transition-colors hover:bg-[#46418A] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B56A3] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[24px] text-center tabular-nums text-xs sm:text-sm font-semibold">
              {quantity}
            </span>
            <button
              type="button"
              disabled={reachedMaxStock}
              onClick={() => onUpdateQty(item.id, 1)}
              aria-label={`Increase quantity of ${item.name}`}
              className={`flex h-[38px] w-[38px] sm:h-[44px] sm:w-[44px] items-center justify-center rounded-r-[50px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B56A3] ${
                reachedMaxStock
                  ? 'opacity-40 cursor-not-allowed'
                  : 'hover:bg-[#46418A] active:scale-95 cursor-pointer'
              }`}
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
