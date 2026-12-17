import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Pencil, Plus, Search } from 'lucide-react';
import { DishImage } from '../components/DishImage';
import { updateMenuFields } from '../lib/adminApi';
import { isAvailable, sortCategories } from '../lib/catalog';
import { MenuItem } from '../types/menu';
import { formatRupiah } from '../utils/format';
import type { AdminContext } from './AdminApp';
import { MenuEditor } from './MenuEditor';
import { Toggle, inputClass, primaryButton, secondaryButton } from './ui';

const LOW_STOCK = 3;
const SAVE_DELAY_MS = 600;

type StatusFilter = 'all' | 'sold-out' | 'low';

export function MenuTab({ catalog, reload, notify }: AdminContext) {
  const [menus, setMenus] = useState<MenuItem[]>(catalog.menus);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [editing, setEditing] = useState<MenuItem | 'new' | null>(null);

  useEffect(() => setMenus(catalog.menus), [catalog.menus]);

  const categories = useMemo(() => sortCategories(catalog.categories), [catalog.categories]);
  const categoryRank = useMemo(
    () => new Map(categories.map((c, i) => [c.name, i])),
    [categories]
  );

  const counts = useMemo(
    () => ({
      total: menus.length,
      soldOut: menus.filter((m) => !isAvailable(m)).length,
      low: menus.filter((m) => isAvailable(m) && m.stock <= LOW_STOCK).length,
    }),
    [menus]
  );

  // Stable order for the admin list: category order, then name.
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menus
      .filter((m) => category === 'All' || m.category === category)
      .filter((m) =>
        status === 'sold-out'
          ? !isAvailable(m)
          : status === 'low'
            ? isAvailable(m) && m.stock <= LOW_STOCK
            : true
      )
      .filter((m) => !q || m.name.toLowerCase().includes(q))
      .sort(
        (a, b) =>
          (categoryRank.get(a.category) ?? 999) - (categoryRank.get(b.category) ?? 999) ||
          a.name.localeCompare(b.name)
      );
  }, [menus, category, status, query, categoryRank]);

  const patchLocal = (id: string, patch: Partial<MenuItem>) =>
    setMenus((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const saveField = async (
    item: MenuItem,
    patch: Partial<Pick<MenuItem, 'stock' | 'is_ready' | 'allow_preorder'>>
  ) => {
    try {
      await updateMenuFields(item.id, patch);
      notify(`${item.name} disimpan.`);
    } catch (err) {
      patchLocal(item.id, {
        stock: item.stock,
        is_ready: item.is_ready,
        allow_preorder: item.allow_preorder,
      });
      notify(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    }
  };

  const statusChips: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: `Semua (${counts.total})` },
    { id: 'sold-out', label: `Habis (${counts.soldOut})` },
    { id: 'low', label: `Stok ≤ ${LOW_STOCK} (${counts.low})` },
  ];

  return (
    <section aria-label="Menu dan stok">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5675]"
            aria-hidden="true"
          />
          <label htmlFor="admin-menu-search" className="sr-only">
            Cari menu
          </label>
          <input
            id="admin-menu-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari menu…"
            className={`${inputClass} pl-11`}
          />
        </div>
        <button type="button" onClick={() => setEditing('new')} className={primaryButton}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Menu
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {statusChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            aria-pressed={status === chip.id}
            onClick={() => setStatus(chip.id)}
            className={`min-h-[36px] rounded-[50px] border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              status === chip.id
                ? 'border-[#363173] bg-[#363173] text-white'
                : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3]'
            }`}
          >
            {chip.label}
          </button>
        ))}
        <label htmlFor="admin-category-filter" className="sr-only">
          Filter kategori
        </label>
        <select
          id="admin-category-filter"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="min-h-[36px] rounded-[50px] border border-[#5B56A3]/20 bg-white px-3.5 py-1.5 text-xs font-medium text-[#1E1B2E] focus:border-[#5B56A3] focus:outline-none cursor-pointer"
        >
          <option value="All">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="mt-5 rounded-[25px] bg-[#EFEBF8] px-6 py-12 text-center text-[13px] text-[#5C5675]">
          Tidak ada menu yang cocok.
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {visible.map((item) => (
            <MenuRow
              key={item.id}
              item={item}
              onLocalChange={(patch) => patchLocal(item.id, patch)}
              onSave={(patch) => saveField(item, patch)}
              onEdit={() => setEditing(item)}
            />
          ))}
        </ul>
      )}

      {editing && (
        <MenuEditor
          item={editing === 'new' ? null : editing}
          categories={categories}
          defaultCategory={category !== 'All' ? category : categories[0]?.name}
          onClose={() => setEditing(null)}
          onSaved={async (message) => {
            setEditing(null);
            notify(message);
            await reload();
          }}
          onError={(message) => notify(message, 'error')}
        />
      )}
    </section>
  );
}

function MenuRow({
  item,
  onLocalChange,
  onSave,
  onEdit,
}: {
  item: MenuItem;
  onLocalChange: (patch: Partial<MenuItem>) => void;
  onSave: (patch: Partial<Pick<MenuItem, 'stock' | 'is_ready' | 'allow_preorder'>>) => void;
  onEdit: () => void;
}) {
  const [draftStock, setDraftStock] = useState(String(item.stock));
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => setDraftStock(String(item.stock)), [item.stock]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Stepper clicks are batched so tapping + five times sends one save.
  const scheduleStockSave = (stock: number) => {
    onLocalChange({ stock });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onSave({ stock }), SAVE_DELAY_MS);
  };

  const commitTypedStock = () => {
    const parsed = Math.max(0, Math.floor(Number(draftStock)));
    if (!Number.isFinite(parsed)) {
      setDraftStock(String(item.stock));
      return;
    }
    if (parsed !== item.stock) {
      window.clearTimeout(timer.current);
      onLocalChange({ stock: parsed });
      onSave({ stock: parsed });
    } else {
      setDraftStock(String(parsed));
    }
  };

  const available = isAvailable(item);

  return (
    <li className="rounded-[22px] bg-[#EFEBF8] p-3.5 sm:p-4">
      <div className="flex gap-3.5">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-[#E3DCF2]">
          <DishImage
            src={item.image_url}
            alt={item.name}
            category={item.category}
            isReady={available}
            crop={item.image_crop}
            compact
            className="h-full w-full"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#5B56A3]">
                {item.category}
              </span>
              <h3 className="truncate text-[14px] font-semibold text-[#1E1B2E]">{item.name}</h3>
              <p className="tabular-nums text-xs text-[#5C5675]">{formatRupiah(item.price)}</p>
            </div>
            <button
              type="button"
              onClick={onEdit}
              className={secondaryButton}
              aria-label={`Edit ${item.name}`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Edit</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#5B56A3]/12 pt-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#1E1B2E]">Stok</span>
          <div
            className="inline-flex items-center rounded-[50px] border border-[#5B56A3]/20 bg-white"
            role="group"
            aria-label={`Stok ${item.name}`}
          >
            <button
              type="button"
              disabled={item.stock <= 0}
              onClick={() => scheduleStockSave(Math.max(0, item.stock - 1))}
              aria-label={`Kurangi stok ${item.name}`}
              className="flex h-[38px] w-[38px] items-center justify-center rounded-l-[50px] text-[#1E1B2E] hover:text-[#5B56A3] disabled:opacity-30 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              value={draftStock}
              onChange={(e) => setDraftStock(e.target.value)}
              onBlur={commitTypedStock}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
              aria-label={`Jumlah stok ${item.name}`}
              className="w-12 bg-transparent text-center text-sm font-semibold tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => scheduleStockSave(item.stock + 1)}
              aria-label={`Tambah stok ${item.name}`}
              className="flex h-[38px] w-[38px] items-center justify-center rounded-r-[50px] text-[#1E1B2E] hover:text-[#5B56A3] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          {!available && (
            <span
              className={`rounded-[4px] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-white ${
                item.is_ready && item.allow_preorder ? 'bg-[#6B2E78]' : 'bg-[#1E1B2E]'
              }`}
            >
              {item.is_ready && item.allow_preorder ? 'Pre-order' : 'Habis'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-medium text-[#1E1B2E]">
            <span>Bisa pre-order</span>
            <Toggle
              checked={Boolean(item.allow_preorder)}
              label={`${item.name} bisa pre-order`}
              onChange={(next) => {
                onLocalChange({ allow_preorder: next });
                onSave({ allow_preorder: next });
              }}
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-[#1E1B2E]">
            <span>Dijual</span>
            <Toggle
              checked={item.is_ready}
              label={`Tampilkan ${item.name} sebagai tersedia`}
              onChange={(next) => {
                onLocalChange({ is_ready: next });
                onSave({ is_ready: next });
              }}
            />
          </label>
        </div>
      </div>
    </li>
  );
}
