import { FormEvent, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { addCategory, deleteCategory, renameCategory, saveCategoryOrder } from '../lib/adminApi';
import { sortCategories } from '../lib/catalog';
import { Category } from '../types/menu';
import type { AdminContext } from './AdminApp';
import { SectionLabel, iconButton, inputClass, primaryButton } from './ui';

export function CategoriesTab({ catalog, reload, notify }: AdminContext) {
  const [list, setList] = useState<Category[]>(() => sortCategories(catalog.categories));
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setList(sortCategories(catalog.categories)), [catalog.categories]);

  const menuCount = (name: string) => catalog.menus.filter((m) => m.category === name).length;
  const exists = (name: string) =>
    list.some((c) => c.name.toLowerCase() === name.trim().toLowerCase());

  const run = async (action: () => Promise<void>, success: string) => {
    setBusy(true);
    try {
      await action();
      notify(success);
      await reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    if (exists(name)) {
      notify('Kategori dengan nama itu sudah ada.', 'error');
      return;
    }
    const nextOrder = list.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1;
    run(async () => {
      await addCategory(name, nextOrder);
      setNewName('');
    }, `Kategori ${name} ditambahkan.`);
  };

  const handleRename = (oldName: string) => {
    const name = editName.trim();
    if (!name || name === oldName) {
      setEditing(null);
      return;
    }
    if (exists(name)) {
      notify('Kategori dengan nama itu sudah ada.', 'error');
      return;
    }
    run(async () => {
      await renameCategory(oldName, name);
      setEditing(null);
    }, `Kategori diganti menjadi ${name}.`);
  };

  const move = (index: number, delta: number) => {
    const next = [...list];
    const [moved] = next.splice(index, 1);
    next.splice(index + delta, 0, moved);
    setList(next);
    run(() => saveCategoryOrder(next), 'Urutan kategori disimpan.');
  };

  return (
    <section aria-label="Kategori" className="max-w-2xl">
      <div className="rounded-[25px] bg-[#EFEBF8] p-5 sm:p-6">
        <div className="border-b border-[#5B56A3]/20 pb-2">
          <SectionLabel>Kategori menu</SectionLabel>
        </div>
        <p className="mt-3 text-xs text-[#5C5675]">
          Urutan di sini menjadi urutan tab kategori di toko. Kategori tanpa menu tidak tampil di
          toko.
        </p>

        <ul className="mt-4 space-y-2">
          {list.map((cat, index) => {
            const count = menuCount(cat.name);
            const isEditing = editing === cat.name;
            return (
              <li
                key={cat.name}
                className="flex items-center gap-2 rounded-[18px] bg-white px-3 py-2"
              >
                <div className="flex flex-col">
                  <button
                    type="button"
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={`Naikkan ${cat.name}`}
                    className={`${iconButton} h-[30px] w-[30px]`}
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={busy || index === list.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`Turunkan ${cat.name}`}
                    className={`${iconButton} h-[30px] w-[30px]`}
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {isEditing ? (
                  <form
                    className="flex flex-1 items-center gap-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleRename(cat.name);
                    }}
                  >
                    <label htmlFor={`rename-${index}`} className="sr-only">
                      Nama baru untuk {cat.name}
                    </label>
                    <input
                      id={`rename-${index}`}
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className={`${inputClass} min-h-[40px] py-1.5`}
                    />
                    <button type="submit" disabled={busy} aria-label="Simpan nama" className={iconButton}>
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      aria-label="Batal ganti nama"
                      className={iconButton}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#1E1B2E]">{cat.name}</p>
                      <p className="text-xs text-[#5C5675]">{count} menu</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditing(cat.name);
                        setEditName(cat.name);
                      }}
                      aria-label={`Ganti nama ${cat.name}`}
                      className={iconButton}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || count > 0}
                      title={count > 0 ? 'Pindahkan atau hapus menunya terlebih dahulu' : undefined}
                      onClick={() => {
                        if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
                        run(() => deleteCategory(cat.name), `Kategori ${cat.name} dihapus.`);
                      }}
                      aria-label={`Hapus ${cat.name}`}
                      className={iconButton}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>

        <form onSubmit={handleAdd} className="mt-4 flex gap-2">
          <label htmlFor="new-category" className="sr-only">
            Nama kategori baru
          </label>
          <input
            id="new-category"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Kategori baru, mis. Brownies"
            className={inputClass}
          />
          <button type="submit" disabled={busy || !newName.trim()} className={`${primaryButton} shrink-0`}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah
          </button>
        </form>
      </div>
    </section>
  );
}
