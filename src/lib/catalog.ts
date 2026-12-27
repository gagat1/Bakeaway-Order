import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../data/defaults';
import {
  Catalog,
  Category,
  DeliveryOption,
  ImageCrop,
  MenuItem,
  StoreSettings,
} from '../types/menu';
import { readDemoData } from './demoStore';
import { supabase } from './supabase';

type Row = Record<string, unknown>;

function parseImageCrop(raw: unknown): ImageCrop | undefined {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return undefined;
    }
  }
  if (!value || typeof value !== 'object') return undefined;
  const { x, y, w, h } = value as Record<string, unknown>;
  if (![x, y, w, h].every((n) => typeof n === 'number' && Number.isFinite(n))) return undefined;
  return { x: x as number, y: y as number, w: w as number, h: h as number };
}

export function mapMenuRow(row: Row): MenuItem {
  const rawReady = Boolean(row.is_ready);
  const stock =
    typeof row.stock === 'number' && Number.isFinite(row.stock)
      ? Math.max(0, Math.floor(row.stock))
      : 0;
  return {
    id: String(row.id),
    name: String(row.name ?? 'Untitled Item'),
    description: String(row.description ?? ''),
    price: Number(row.price ?? 0),
    stock,
    category:
      typeof row.category === 'string' && row.category.trim() ? row.category.trim() : 'Cookies',
    image_url: typeof row.image_url === 'string' ? row.image_url : '',
    image_crop: parseImageCrop(row.image_crop),
    is_ready: rawReady,
    allow_preorder: Boolean(row.allow_preorder),
  };
}

export function mapCategoryRow(row: Row): Category {
  return { name: String(row.name), sort_order: Number(row.sort_order ?? 0) };
}

function parseDeliveryOptions(raw: unknown): DeliveryOption[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const list = raw
    .filter((o): o is Row => Boolean(o) && typeof o === 'object')
    .map((o) => ({ name: String(o.name ?? '').trim(), requires_address: Boolean(o.requires_address) }))
    .filter((o) => o.name);
  return list.length ? list : undefined;
}

export function mapSettingsRow(row: Row | null | undefined): StoreSettings {
  if (!row) return structuredClone(DEFAULT_SETTINGS);
  const text = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v : fallback);
  const payments = Array.isArray(row.payment_methods)
    ? row.payment_methods.map(String).filter(Boolean)
    : [];
  return {
    whatsapp_number: text(row.whatsapp_number, DEFAULT_SETTINGS.whatsapp_number),
    open_time: text(row.open_time, DEFAULT_SETTINGS.open_time).slice(0, 5),
    close_time: text(row.close_time, DEFAULT_SETTINGS.close_time).slice(0, 5),
    today_orders_enabled:
      typeof row.today_orders_enabled === 'boolean'
        ? row.today_orders_enabled
        : DEFAULT_SETTINGS.today_orders_enabled,
    payment_methods: payments.length ? payments : [...DEFAULT_SETTINGS.payment_methods],
    delivery_options:
      parseDeliveryOptions(row.delivery_options) ??
      structuredClone(DEFAULT_SETTINGS.delivery_options),
    preorder_dates: parsePreorderDates(row.preorder_dates),
    about_title: text(row.about_title, DEFAULT_SETTINGS.about_title),
    about_text: text(row.about_text, DEFAULT_SETTINGS.about_text),
  };
}

/** Sorted, unique YYYY-MM-DD dates; anything else is dropped. */
export function parsePreorderDates(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const dates = value
    .map((v) => String(v).slice(0, 10))
    .filter((v) => /^\d{4}-\d{2}-\d{2}$/.test(v));
  return [...new Set(dates)].sort();
}

/**
 * Dates a customer can pre-order for right now, or null when any date from
 * tomorrow is allowed.
 */
export function openPreorderDates(settings: StoreSettings, tomorrow: string): string[] | null {
  if (settings.preorder_dates.length === 0) return null;
  return settings.preorder_dates.filter((d) => d >= tomorrow);
}

/** Ready to sell from stock right now. */
export function isAvailable(item: MenuItem): boolean {
  return item.is_ready && item.stock > 0;
}

/** Can be put in the bag: in stock, or open for pre-order. */
export function canOrder(item: MenuItem): boolean {
  return item.is_ready && (item.stock > 0 || Boolean(item.allow_preorder));
}

export const PREORDER_MAX_QTY = 99;

/** Most a customer may put in the bag for this menu. */
export function maxOrderQty(item: MenuItem): number {
  if (!item.is_ready) return 0;
  return item.allow_preorder ? Math.max(item.stock, PREORDER_MAX_QTY) : item.stock;
}

export function sortCategories(categories: Category[]): Category[] {
  return [...categories].sort(
    (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)
  );
}

/** Available items first, then by category order, then by name. */
export function sortMenus(menus: MenuItem[], categories: Category[]): MenuItem[] {
  const rank = new Map(sortCategories(categories).map((c, i) => [c.name, i]));
  return [...menus].sort((a, b) => {
    const avail =
      Number(isAvailable(b)) * 2 + Number(canOrder(b)) - (Number(isAvailable(a)) * 2 + Number(canOrder(a)));
    if (avail) return avail;
    const cat = (rank.get(a.category) ?? 999) - (rank.get(b.category) ?? 999);
    if (cat) return cat;
    return a.name.localeCompare(b.name);
  });
}

/** Categories from the table, plus any category a menu uses that is missing. */
function withMenuCategories(categories: Category[], menus: MenuItem[]): Category[] {
  const names = new Set(categories.map((c) => c.name));
  const extra = Array.from(new Set(menus.map((m) => m.category)))
    .filter((name) => !names.has(name))
    .map((name, i) => ({ name, sort_order: 1000 + i }));
  return sortCategories([...categories, ...extra]);
}

function demoCatalog(errorMessage?: string): Catalog {
  const data = readDemoData();
  return {
    menus: sortMenus(data.menus, data.categories),
    categories: withMenuCategories(data.categories, data.menus),
    settings: data.settings,
    mode: 'demo',
    errorMessage,
  };
}

/**
 * Loads everything the storefront and admin page show. With `strict`, Supabase
 * errors are thrown (admin) instead of falling back to the demo data (storefront).
 */
export async function fetchCatalog({ strict = false } = {}): Promise<Catalog> {
  if (!supabase) return demoCatalog();

  try {
    const [menusRes, categoriesRes, settingsRes] = await Promise.all([
      supabase.from('menus').select('*'),
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (menusRes.error) throw new Error(menusRes.error.message);
    if (strict && categoriesRes.error) throw new Error(categoriesRes.error.message);
    if (strict && settingsRes.error) throw new Error(settingsRes.error.message);

    const menus = (menusRes.data ?? []).map(mapMenuRow);
    const categories = categoriesRes.error
      ? DEFAULT_CATEGORIES
      : (categoriesRes.data ?? []).map(mapCategoryRow);
    const settings = mapSettingsRow(settingsRes.error ? null : settingsRes.data);

    return {
      menus: sortMenus(menus, categories),
      categories: withMenuCategories(categories, menus),
      settings,
      mode: 'supabase',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to connect to Supabase';
    if (strict) throw new Error(message);
    return demoCatalog(message);
  }
}
