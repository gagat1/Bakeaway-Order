import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { DEMO_MENUS } from '../data/demoMenus';
import { MenuItem } from '../types/menu';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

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
      .select('id, name, description, price, category, image_url, is_ready')
      .order('is_ready', { ascending: false })
      .order('name', { ascending: true });

    if (error) {
      return {
        items: sortMenusByAvailability(DEMO_MENUS),
        isDemo: true,
        errorMessage: error.message,
      };
    }

    const mapped: MenuItem[] = (data ?? []).map((row) => ({
      id: String(row.id),
      name: String(row.name ?? 'Untitled Item'),
      description: String(row.description ?? ''),
      price: Number(row.price ?? 0),
      category: typeof row.category === 'string' && row.category.trim() ? row.category.trim() : 'Cookies',
      image_url: typeof row.image_url === 'string' ? row.image_url : '',
      is_ready: Boolean(row.is_ready),
    }));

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
