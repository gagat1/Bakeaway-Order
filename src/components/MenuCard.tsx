import { Minus, Plus } from 'lucide-react';
import { canOrder, maxOrderQty } from '../lib/catalog';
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
  const isAvailable = canOrder(item);
  const isPreorderOnly = isAvailable && item.stock <= 0;
  const reachedMaxStock = quantity >= maxOrderQty(item);

  return (
    <article
      className={`group flex h-full flex-col justify-between rounded-[20px] sm:rounded-[26px] bg-[#EFEBF8] p-2.5 sm:p-4 lg:p-5 transition-colors duration-200 ${
        !isAvailable ? 'opacity-80' : ''
      }`}
    >
      <div>
        <div className="relative aspect-square w-full overflow-hidden rounded-[14px] sm:rounded-[18px] bg-[#E8E1F6]">
          <DishImage
            src={item.image_url}
            alt={item.name}
            category={item.category}
            isReady={isAvailable}
            crop={item.image_crop}
            className="h-full w-full"
          />
          {!isAvailable && (
            <div className="absolute inset-0 flex items-start justify-end bg-[#1E1B2E]/25 p-2 sm:p-3">
              <span className="rounded-[4px] bg-[#1E1B2E] px-2 py-0.5 sm:px-2.5 sm:py-1 font-mono text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.08em] text-white">
                Sold Out
              </span>
            </div>
          )}
          {isAvailable && item.allow_preorder && (
            <div className="absolute right-2 top-2 sm:right-3 sm:top-3">
              <span className="rounded-[4px] bg-[#6B2E78] px-2 py-0.5 sm:px-2.5 sm:py-1 font-mono text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.08em] text-white">
                Pre-order
              </span>
            </div>
          )}
        </div>

        <h3
          className={`mt-2.5 sm:mt-4 text-[13px] sm:text-base lg:text-[17px] font-semibold leading-snug tracking-tight line-clamp-2 ${
            isAvailable ? 'text-[#1E1B2E]' : 'text-[#5C5675]'
          }`}
        >
          {item.name}
        </h3>

        <p
          className={`mt-0.5 sm:mt-1 font-mono text-[9px] sm:text-[11px] uppercase tracking-[0.12em] tabular-nums ${
            isAvailable ? 'text-[#5B56A3]' : 'text-[#5C5675]'
          }`}
        >
          {!isAvailable
            ? 'SOLD OUT'
            : isPreorderOnly
              ? 'PRE-ORDER ONLY'
              : `STOCK: ${item.stock}PCS`}
        </p>
      </div>

      <div className="mt-2.5 sm:mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 border-t border-[#5B56A3]/12 pt-2.5 sm:pt-3.5">
        <span
          className={`tabular-nums text-[13px] sm:text-base font-bold whitespace-nowrap ${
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
            className="min-h-[38px] sm:min-h-[40px] w-full sm:w-auto cursor-not-allowed rounded-full border border-[#1E1B2E]/15 px-3 sm:px-4 text-xs font-medium text-[#5C5675] whitespace-nowrap shrink-0"
          >
            Sold Out
          </button>
        ) : quantity === 0 ? (
          <button
            type="button"
            onClick={() => onAdd(item)}
            className="min-h-[38px] sm:min-h-[40px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full border border-[#5B56A3] bg-transparent px-3 sm:px-4 text-xs sm:text-sm font-medium text-[#5B56A3] transition-colors duration-150 hover:bg-[#5B56A3] hover:text-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B56A3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        ) : (
          <div
            className="inline-flex min-h-[38px] sm:min-h-[40px] w-full sm:w-auto items-center justify-between rounded-full bg-[#5B56A3] text-white shrink-0"
            role="group"
            aria-label={`Quantity for ${item.name}`}
          >
            <button
              type="button"
              onClick={() => onUpdateQty(item.id, -1)}
              aria-label={`Decrease quantity of ${item.name}`}
              className="flex h-[38px] w-[38px] sm:h-[40px] sm:w-[40px] items-center justify-center rounded-l-full transition-colors hover:bg-[#46418A] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B56A3] cursor-pointer"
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
              className={`flex h-[38px] w-[38px] sm:h-[40px] sm:w-[40px] items-center justify-center rounded-r-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B56A3] ${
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
