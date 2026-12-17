import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ImagePlus, Trash2, X } from 'lucide-react';
import { DishImage } from '../components/DishImage';
import { deleteMenu, newMenuId, saveMenu, uploadMenuImage } from '../lib/adminApi';
import { Category, MenuItem } from '../types/menu';
import {
  Field,
  Toggle,
  dangerButton,
  inputClass,
  primaryButton,
  secondaryButton,
  textareaClass,
} from './ui';

interface MenuEditorProps {
  item: MenuItem | null;
  categories: Category[];
  defaultCategory?: string;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}

export function MenuEditor({
  item,
  categories,
  defaultCategory,
  onClose,
  onSaved,
  onError,
}: MenuEditorProps) {
  const isNew = !item;
  const [draft, setDraft] = useState<MenuItem>(
    () =>
      item ?? {
        id: newMenuId(),
        name: '',
        description: '',
        price: 0,
        stock: 0,
        category: defaultCategory ?? categories[0]?.name ?? '',
        image_url: '',
        is_ready: true,
        allow_preorder: false,
      }
  );
  const [priceText, setPriceText] = useState(item ? String(item.price) : '');
  const [stockText, setStockText] = useState(item ? String(item.stock) : '0');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const clearError = (key: string) =>
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const set = <K extends keyof MenuItem>(key: K, value: MenuItem[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  };

  const setImage = (url: string) =>
    // A new image never uses the old poster crop.
    setDraft((prev) => ({ ...prev, image_url: url, image_crop: undefined }));

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onError('File harus berupa gambar.');
      return;
    }
    setUploading(true);
    try {
      setImage(await uploadMenuImage(file));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const price = Number(priceText);
    const stock = Number(stockText);
    const nextErrors: Record<string, string> = {};
    if (!draft.name.trim()) nextErrors.name = 'Nama menu wajib diisi.';
    if (!draft.category) nextErrors.category = 'Pilih kategori.';
    if (priceText.trim() === '' || !Number.isFinite(price) || price < 0)
      nextErrors.price = 'Masukkan harga yang valid.';
    if (stockText.trim() === '' || !Number.isInteger(stock) || stock < 0)
      nextErrors.stock = 'Stok harus angka bulat 0 atau lebih.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    try {
      await saveMenu({ ...draft, price, stock });
      onSaved(isNew ? `${draft.name.trim()} ditambahkan.` : `${draft.name.trim()} disimpan.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menyimpan menu.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    if (!window.confirm(`Hapus "${item.name}" dari menu? Ini tidak bisa dibatalkan.`)) return;
    setBusy(true);
    try {
      await deleteMenu(item.id);
      onSaved(`${item.name} dihapus.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal menghapus menu.');
      setBusy(false);
    }
  };

  const errorText = (key: string) =>
    errors[key] ? <p className="mt-1 text-xs font-medium text-[#6B2E78]">{errors[key]}</p> : null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F8F6FC]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-editor-title"
    >
      <header className="border-b border-[#5B56A3]/20 bg-[#5B56A3] text-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Kembali"
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full border border-white/30 hover:bg-white/15 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <h2 id="menu-editor-title" className="text-[17px] font-semibold">
            {isNew ? 'Tambah Menu' : 'Edit Menu'}
          </h2>
        </div>
      </header>

      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto grid max-w-3xl grid-cols-1 gap-5 px-4 py-6 sm:grid-cols-[220px_1fr] sm:px-6">
            <div>
              <div className="aspect-square w-full max-w-[220px] overflow-hidden rounded-[18px] bg-[#E8E1F6]">
                <DishImage
                  src={draft.image_url}
                  alt={draft.name || 'Foto menu'}
                  category={draft.category}
                  isReady
                  crop={draft.image_crop}
                  className="h-full w-full"
                />
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                id="menu-image-file"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className={secondaryButton}
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploading ? 'Mengunggah…' : draft.image_url ? 'Ganti foto' : 'Unggah foto'}
                </button>
                {draft.image_url && (
                  <button type="button" onClick={() => setImage('')} className={secondaryButton}>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus foto
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-[#5C5675]">
                Foto persegi terlihat paling rapi. Ukuran otomatis diperkecil.
              </p>
            </div>

            <div className="space-y-4">
              <Field label="Nama menu" htmlFor="menu-name" required>
                <input
                  id="menu-name"
                  value={draft.name}
                  onChange={(e) => set('name', e.target.value)}
                  className={inputClass}
                  placeholder="mis. Classic Chocolate"
                />
                {errorText('name')}
              </Field>

              <Field label="Kategori" htmlFor="menu-category" required>
                <select
                  id="menu-category"
                  value={draft.category}
                  onChange={(e) => set('category', e.target.value)}
                  className={`${inputClass} cursor-pointer`}
                >
                  {!categories.some((c) => c.name === draft.category) && (
                    <option value={draft.category}>{draft.category || 'Pilih kategori'}</option>
                  )}
                  {categories.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errorText('category')}
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Harga (Rp)" htmlFor="menu-price" required>
                  <input
                    id="menu-price"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={500}
                    value={priceText}
                    onChange={(e) => {
                      setPriceText(e.target.value);
                      clearError('price');
                    }}
                    className={inputClass}
                    placeholder="19000"
                  />
                  {errorText('price')}
                </Field>
                <Field label="Stok" htmlFor="menu-stock" required>
                  <input
                    id="menu-stock"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={stockText}
                    onChange={(e) => {
                      setStockText(e.target.value);
                      clearError('stock');
                    }}
                    className={inputClass}
                  />
                  {errorText('stock')}
                </Field>
              </div>

              <Field label="Deskripsi" htmlFor="menu-description">
                <textarea
                  id="menu-description"
                  rows={3}
                  value={draft.description}
                  onChange={(e) => set('description', e.target.value)}
                  className={textareaClass}
                />
              </Field>

              <Field label="URL gambar (opsional)" htmlFor="menu-image-url">
                <input
                  id="menu-image-url"
                  value={draft.image_url.startsWith('data:') ? '' : draft.image_url}
                  placeholder={draft.image_url.startsWith('data:') ? 'Foto unggahan' : 'https://…'}
                  onChange={(e) => setImage(e.target.value.trim())}
                  className={inputClass}
                />
              </Field>

              <div className="flex items-center justify-between gap-3 rounded-[18px] bg-[#EFEBF8] px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#1E1B2E]">Dijual</p>
                  <p className="text-xs text-[#5C5675]">
                    Matikan untuk menyembunyikan dari pesanan (tampil "Sold Out").
                  </p>
                </div>
                <Toggle
                  checked={draft.is_ready}
                  label="Dijual"
                  onChange={(next) => set('is_ready', next)}
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-[18px] bg-[#EFEBF8] px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#1E1B2E]">Bisa pre-order</p>
                  <p className="text-xs text-[#5C5675]">
                    Saat stok habis, pelanggan tetap bisa memesan menu ini sebagai pre-order.
                  </p>
                </div>
                <Toggle
                  checked={Boolean(draft.allow_preorder)}
                  label="Bisa pre-order"
                  onChange={(next) => set('allow_preorder', next)}
                />
              </div>

              {!isNew && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={busy}
                  className={dangerButton}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Hapus menu
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-[#5B56A3]/15 bg-white px-4 py-3.5">
          <div className="mx-auto flex max-w-3xl justify-end gap-2">
            <button type="button" onClick={onClose} className={`${secondaryButton} min-h-[44px]`}>
              Batal
            </button>
            <button type="submit" disabled={busy || uploading} className={primaryButton}>
              {busy ? 'Menyimpan…' : 'Simpan'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
