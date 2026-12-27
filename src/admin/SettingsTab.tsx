import { FormEvent, useEffect, useState } from 'react';
import { CalendarDays, ExternalLink, Plus, X } from 'lucide-react';
import { saveSettings } from '../lib/adminApi';
import { StoreSettings } from '../types/menu';
import type { AdminContext } from './AdminApp';
import {
  AutoTextarea,
  Field,
  SectionLabel,
  Toggle,
  iconButton,
  inputClass,
  primaryButton,
  secondaryButton,
  timeInputClass,
} from './ui';

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

function jakartaDate(offsetDays = 0): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day') + offsetDays))
    .toISOString()
    .slice(0, 10);
}

function formatDateId(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function validate(s: StoreSettings): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!/^62\d{8,13}$/.test(s.whatsapp_number))
    errors.whatsapp_number = 'Gunakan format 62xxxxxxxxxx (tanpa + atau spasi).';
  if (!s.open_time || !s.close_time || s.open_time >= s.close_time)
    errors.hours = 'Jam tutup harus setelah jam buka.';
  if (!s.payment_methods.length) errors.payment_methods = 'Minimal satu metode pembayaran.';
  if (!s.delivery_options.length) errors.delivery_options = 'Minimal satu opsi pengambilan/pengiriman.';
  if (s.delivery_options.some((o) => !o.name.trim()))
    errors.delivery_options = 'Nama opsi tidak boleh kosong.';
  return errors;
}

export function SettingsTab({ catalog, reload, notify }: AdminContext) {
  const [draft, setDraft] = useState<StoreSettings>(() => structuredClone(catalog.settings));
  const [newPayment, setNewPayment] = useState('');
  const [newPoDate, setNewPoDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => setDraft(structuredClone(catalog.settings)), [catalog.settings]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(catalog.settings);
  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const addPayment = () => {
    const name = newPayment.trim();
    if (!name || draft.payment_methods.includes(name)) return;
    set('payment_methods', [...draft.payment_methods, name]);
    setNewPayment('');
  };

  const tomorrow = jakartaDate(1);
  const limitPreorder = draft.preorder_dates.length > 0;
  const openPoDates = draft.preorder_dates.filter((d) => d >= tomorrow);

  const addPoDate = () => {
    if (!newPoDate || newPoDate < tomorrow) {
      setErrors((e) => ({ ...e, preorder_dates: 'Pilih tanggal mulai besok.' }));
      return;
    }
    if (!draft.preorder_dates.includes(newPoDate)) {
      set('preorder_dates', [...draft.preorder_dates, newPoDate].sort());
    }
    setNewPoDate('');
    setErrors(({ preorder_dates: _removed, ...rest }) => rest);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned: StoreSettings = {
      ...draft,
      delivery_options: draft.delivery_options.map((o) => ({ ...o, name: o.name.trim() })),
      about_title: draft.about_title.trim(),
      about_text: draft.about_text.trim(),
    };
    const nextErrors = validate(cleaned);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      notify('Periksa kembali isian yang ditandai.', 'error');
      return;
    }
    setBusy(true);
    try {
      await saveSettings(cleaned);
      notify('Pengaturan toko disimpan.');
      await reload();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.';
      notify(
        message.includes('preorder_dates')
          ? 'Kolom preorder_dates belum ada di database. Jalankan SQL migrasi pre-order dulu di Supabase.'
          : message,
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const errorText = (key: string) =>
    errors[key] ? <p className="mt-1 text-xs font-medium text-[#6B2E78]">{errors[key]}</p> : null;

  const card = 'space-y-4 rounded-[25px] bg-[#EFEBF8] p-5 sm:p-6';

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Pengaturan toko">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className={card}>
          <div className="border-b border-[#5B56A3]/20 pb-2">
            <SectionLabel>Pesanan & WhatsApp</SectionLabel>
          </div>

          <Field
            label="Nomor WhatsApp toko"
            htmlFor="wa-number"
            required
            hint="Pesanan pelanggan dikirim ke nomor ini."
          >
            <div className="flex gap-2">
              <input
                id="wa-number"
                inputMode="tel"
                value={draft.whatsapp_number}
                onChange={(e) => set('whatsapp_number', normalizePhone(e.target.value))}
                className={inputClass}
                placeholder="6282147991712"
              />
              <a
                href={`https://wa.me/${draft.whatsapp_number}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${secondaryButton} min-h-[44px] shrink-0`}
              >
                Tes
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            {errorText('whatsapp_number')}
          </Field>

          <div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jam buka (WIB)" htmlFor="open-time" required>
                <input
                  id="open-time"
                  type="time"
                  value={draft.open_time}
                  onChange={(e) => set('open_time', e.target.value)}
                  className={timeInputClass}
                />
              </Field>
              <Field label="Jam tutup (WIB)" htmlFor="close-time" required>
                <input
                  id="close-time"
                  type="time"
                  value={draft.close_time}
                  onChange={(e) => set('close_time', e.target.value)}
                  className={timeInputClass}
                />
              </Field>
            </div>
            <p className="mt-1 text-xs text-[#5C5675]">
              "Order Today" hanya bisa dipilih di jam ini. Di luar jam, pelanggan hanya bisa
              pre-order.
            </p>
            {errorText('hours')}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-[18px] bg-white px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[#1E1B2E]">Terima pesanan hari ini</p>
              <p className="text-xs text-[#5C5675]">
                Matikan saat libur atau penuh; pelanggan tetap bisa pre-order.
              </p>
            </div>
            <Toggle
              checked={draft.today_orders_enabled}
              label="Terima pesanan hari ini"
              onChange={(next) => set('today_orders_enabled', next)}
            />
          </div>

          <div className="space-y-3 rounded-[18px] bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1E1B2E]">Pre-order hanya di tanggal tertentu</p>
                <p className="text-xs text-[#5C5675]">
                  {limitPreorder
                    ? 'Pelanggan hanya bisa memilih tanggal di bawah ini.'
                    : 'Mati: pelanggan bebas memilih tanggal pre-order mulai besok.'}
                </p>
              </div>
              <Toggle
                checked={limitPreorder}
                label="Pre-order hanya di tanggal tertentu"
                onChange={(next) => {
                  set('preorder_dates', next ? [tomorrow] : []);
                  setErrors(({ preorder_dates: _removed, ...rest }) => rest);
                }}
              />
            </div>

            {limitPreorder && (
              <>
                <ul className="flex flex-wrap gap-2" aria-label="Tanggal pre-order">
                  {draft.preorder_dates.map((d) => {
                    const past = d < tomorrow;
                    return (
                      <li
                        key={d}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[50px] pl-3.5 pr-1 text-[13px] font-medium ${
                          past ? 'bg-[#1E1B2E]/5 text-[#5C5675] line-through' : 'bg-[#EFEBF8] text-[#1E1B2E]'
                        }`}
                      >
                        <CalendarDays className="h-3.5 w-3.5 text-[#5B56A3]" aria-hidden="true" />
                        {formatDateId(d)}
                        <button
                          type="button"
                          onClick={() =>
                            set(
                              'preorder_dates',
                              draft.preorder_dates.filter((x) => x !== d)
                            )
                          }
                          aria-label={`Hapus tanggal ${formatDateId(d)}`}
                          className={`${iconButton} h-[30px] w-[30px]`}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex gap-2">
                  <label htmlFor="new-po-date" className="sr-only">
                    Tambah tanggal pre-order
                  </label>
                  <input
                    id="new-po-date"
                    type="date"
                    min={tomorrow}
                    value={newPoDate}
                    onChange={(e) => setNewPoDate(e.target.value)}
                    className={timeInputClass}
                  />
                  <button
                    type="button"
                    onClick={addPoDate}
                    disabled={!newPoDate}
                    aria-label="Tambahkan tanggal"
                    className={`${secondaryButton} min-h-[44px] shrink-0`}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Tambah
                  </button>
                </div>
                {errorText('preorder_dates')}
                {openPoDates.length === 0 && (
                  <p className="text-xs font-medium text-[#6B2E78]">
                    Semua tanggal sudah lewat, jadi pre-order sedang tertutup. Tambahkan tanggal baru.
                  </p>
                )}
                <p className="text-xs text-[#5C5675]">
                  Menghapus semua tanggal mengembalikan pre-order ke tanggal bebas.
                </p>
              </>
            )}
          </div>
        </div>

        <div className={card}>
          <div className="border-b border-[#5B56A3]/20 pb-2">
            <SectionLabel>Pembayaran & Pengiriman</SectionLabel>
          </div>

          <Field label="Metode pembayaran" required>
            <div className="flex flex-wrap gap-2">
              {draft.payment_methods.map((method) => (
                <span
                  key={method}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-[50px] bg-white pl-4 pr-1 text-[13px] font-medium"
                >
                  {method}
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        'payment_methods',
                        draft.payment_methods.filter((m) => m !== method)
                      )
                    }
                    aria-label={`Hapus ${method}`}
                    className={`${iconButton} h-[30px] w-[30px]`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <label htmlFor="new-payment" className="sr-only">
                Metode pembayaran baru
              </label>
              <input
                id="new-payment"
                value={newPayment}
                onChange={(e) => setNewPayment(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addPayment();
                  }
                }}
                placeholder="mis. Transfer BCA"
                className={inputClass}
              />
              <button
                type="button"
                onClick={addPayment}
                disabled={!newPayment.trim()}
                className={`${secondaryButton} min-h-[44px] shrink-0`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah
              </button>
            </div>
            {errorText('payment_methods')}
          </Field>

          <Field label="Pengambilan / pengiriman" required>
            <ul className="space-y-2">
              {draft.delivery_options.map((option, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 rounded-[18px] bg-white py-1.5 pl-2 pr-1"
                >
                  <label htmlFor={`delivery-${index}`} className="sr-only">
                    Nama opsi {index + 1}
                  </label>
                  <input
                    id={`delivery-${index}`}
                    value={option.name}
                    onChange={(e) =>
                      set(
                        'delivery_options',
                        draft.delivery_options.map((o, i) =>
                          i === index ? { ...o, name: e.target.value } : o
                        )
                      )
                    }
                    className="min-h-[36px] min-w-0 flex-1 rounded-[50px] px-2 text-[13px] font-medium focus:outline-none focus:ring-1 focus:ring-[#5B56A3]"
                  />
                  <span className="text-[11px] text-[#5C5675]">Perlu alamat</span>
                  <Toggle
                    checked={option.requires_address}
                    label={`${option.name} perlu alamat`}
                    onChange={(next) =>
                      set(
                        'delivery_options',
                        draft.delivery_options.map((o, i) =>
                          i === index ? { ...o, requires_address: next } : o
                        )
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        'delivery_options',
                        draft.delivery_options.filter((_, i) => i !== index)
                      )
                    }
                    aria-label={`Hapus ${option.name}`}
                    className={iconButton}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() =>
                set('delivery_options', [
                  ...draft.delivery_options,
                  { name: '', requires_address: true },
                ])
              }
              className={`${secondaryButton} mt-2`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Tambah opsi
            </button>
            {errorText('delivery_options')}
          </Field>
        </div>

        <div className={`${card} lg:col-span-2`}>
          <div className="border-b border-[#5B56A3]/20 pb-2">
            <SectionLabel>Teks di halaman toko</SectionLabel>
          </div>
          <Field
            label="Judul"
            htmlFor="about-title"
            hint={`${draft.about_title.length} karakter · tampil sebagai judul besar di bagian bawah toko.`}
          >
            <AutoTextarea
              id="about-title"
              minRows={2}
              value={draft.about_title}
              // The title is a single heading: keep it on one line of text.
              onChange={(e) => set('about_title', e.target.value.replace(/\s*\n\s*/g, ' '))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault();
              }}
            />
          </Field>
          <Field
            label="Deskripsi"
            htmlFor="about-text"
            hint={`${draft.about_text.length} karakter · Enter untuk membuat baris baru.`}
          >
            <AutoTextarea
              id="about-text"
              minRows={5}
              value={draft.about_text}
              onChange={(e) => set('about_text', e.target.value)}
            />
          </Field>
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-5 border-t border-[#5B56A3]/15 bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[25px] sm:border">
        <div className="flex items-center justify-end gap-2">
          {dirty && (
            <button
              type="button"
              onClick={() => {
                setDraft(structuredClone(catalog.settings));
                setErrors({});
              }}
              className={`${secondaryButton} min-h-[44px]`}
            >
              Batalkan perubahan
            </button>
          )}
          <button type="submit" disabled={busy || !dirty} className={primaryButton}>
            {busy ? 'Menyimpan…' : 'Simpan Pengaturan'}
          </button>
        </div>
      </div>
    </form>
  );
}
