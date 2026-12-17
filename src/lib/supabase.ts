import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { DEMO_MENUS } from '../data/demoMenus';
import { ImageCrop, MenuItem } from '../types/menu';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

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
  const nums = [x, y, w, h];
  if (!nums.every((n) => typeof n === 'number' && Number.isFinite(n))) return undefined;
  return { x: x as number, y: y as number, w: w as number, h: h as number };
}

export function sortMenusByAvailability(items: MenuItem[]): MenuItem[] {
  return [...items].sort((a, b) => {
    if (a.is_ready === b.is_ready) {
      return 0;
    }
    return a.is_ready ? -1 : 1;
  });
}

export interface FetchMenusResult {
  items: MenuItem[];
  isDemo: boolean;
  errorMessage?: string;
}

export async function fetchMenus(): Promise<FetchMenusResult> {
  if (!supabase) {
    return {
      items: sortMenusByAvailability(DEMO_MENUS),
      isDemo: true,
    };
  }

  try {
    const { data, error } = await supabase
      .from('menus')
      .select('*')
      .order('is_ready', { ascending: false })
      .order('name', { ascending: true });

    if (error) {
      return {
        items: sortMenusByAvailability(DEMO_MENUS),
        isDemo: true,
        errorMessage: error.message,
      };
    }

    const mapped: MenuItem[] = (data ?? []).map((row) => {
      const rawReady = Boolean(row.is_ready);
      const parsedStock =
        typeof row.stock === 'number' && Number.isFinite(row.stock)
          ? Math.max(0, Math.floor(row.stock))
          : rawReady
            ? 10
            : 0;

      return {
        id: String(row.id),
        name: String(row.name ?? 'Untitled Item'),
        description: String(row.description ?? ''),
        price: Number(row.price ?? 0),
        stock: parsedStock,
        category:
          typeof row.category === 'string' && row.category.trim()
            ? row.category.trim()
            : 'Cookies',
        image_url: typeof row.image_url === 'string' ? row.image_url : '',
        image_crop: parseImageCrop(row.image_crop),
        is_ready: rawReady && parsedStock > 0,
      };
    });

    return {
      items: sortMenusByAvailability(mapped),
      isDemo: false,
    };
  } catch (err) {
    return {
      items: sortMenusByAvailability(DEMO_MENUS),
      isDemo: true,
      errorMessage: err instanceof Error ? err.message : 'Unable to connect to Supabase',
    };
  }
}
