// Demo mode (no Supabase): the admin page saves to this browser's localStorage
// and the storefront reads the same data, so both pages stay connected for
// trying things out. Nothing here is shared with other devices.
import { DEMO_MENUS } from '../data/demoMenus';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../data/defaults';
import { Category, MenuItem, Order, StoreSettings } from '../types/menu';

const DEMO_STORAGE_KEY = 'bakeawayy_demo_catalog_v1';

export interface DemoData {
  menus: MenuItem[];
  categories: Category[];
  settings: StoreSettings;
  orders: Order[];
}

function defaults(): DemoData {
  return structuredClone({
    menus: DEMO_MENUS,
    categories: DEFAULT_CATEGORIES,
    settings: DEFAULT_SETTINGS,
    orders: [] as Order[],
  });
}

export function readDemoData(): DemoData {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw) as Partial<DemoData>;
    const base = defaults();
    return {
      menus: Array.isArray(parsed.menus) ? parsed.menus : base.menus,
      categories: Array.isArray(parsed.categories) ? parsed.categories : base.categories,
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return defaults();
  }
}

export function writeDemoData(data: DemoData): void {
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
}

export function resetDemoData(): void {
  window.localStorage.removeItem(DEMO_STORAGE_KEY);
}
