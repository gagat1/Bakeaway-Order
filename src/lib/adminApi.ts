// Everything the admin page can change. Each function works against Supabase
// when it is configured, otherwise against the demo data in localStorage.
// The storefront reads the same tables (see catalog.ts), so changes show up
// there on the next load or when the customer returns to the tab.
import { Category, MenuItem, StoreSettings } from '../types/menu';
import { readDemoData, writeDemoData } from './demoStore';
import { blobToDataUrl, resizeImage } from './image';
import { MENU_IMAGE_BUCKET, supabase } from './supabase';

export interface AdminSession {
  email: string;
  isAdmin: boolean;
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

// ---------- Auth ----------

async function checkAdmin(): Promise<boolean> {
  if (!supabase) return true;
  const { data, error } = await supabase.rpc('is_admin');
  if (error) return false;
  return data === true;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!supabase) return { email: 'demo', isAdmin: true };
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  return { email: user.email ?? '', isAdmin: await checkAdmin() };
}

export async function signIn(email: string, password: string): Promise<AdminSession> {
  if (!supabase) return { email: 'demo', isAdmin: true };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  fail(error);
  return { email: data.user?.email ?? email, isAdmin: await checkAdmin() };
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

// ---------- Menus ----------

export function newMenuId(): string {
  return `menu-${crypto.randomUUID().slice(0, 8)}`;
}

function menuToRow(item: MenuItem) {
  return {
    id: item.id,
    name: item.name.trim(),
    description: item.description.trim(),
    price: Math.max(0, Math.round(item.price)),
    stock: Math.max(0, Math.floor(item.stock)),
    category: item.category,
    image_url: item.image_url,
    image_crop: item.image_crop ?? null,
    is_ready: item.is_ready,
    allow_preorder: Boolean(item.allow_preorder),
  };
}

export async function saveMenu(item: MenuItem): Promise<void> {
  const row = menuToRow(item);
  if (!supabase) {
    const data = readDemoData();
    const saved: MenuItem = { ...row, image_crop: row.image_crop ?? undefined };
    const exists = data.menus.some((m) => m.id === item.id);
    data.menus = exists
      ? data.menus.map((m) => (m.id === item.id ? saved : m))
      : [...data.menus, saved];
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.from('menus').upsert(row);
  fail(error);
}

export async function updateMenuFields(
  id: string,
  patch: Partial<Pick<MenuItem, 'stock' | 'is_ready' | 'price' | 'allow_preorder'>>
): Promise<void> {
  if (!supabase) {
    const data = readDemoData();
    data.menus = data.menus.map((m) => (m.id === id ? { ...m, ...patch } : m));
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.from('menus').update(patch).eq('id', id);
  fail(error);
}

export async function deleteMenu(id: string): Promise<void> {
  if (!supabase) {
    const data = readDemoData();
    data.menus = data.menus.filter((m) => m.id !== id);
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.from('menus').delete().eq('id', id);
  fail(error);
}

export async function uploadMenuImage(file: File): Promise<string> {
  const blob = await resizeImage(file);
  if (!supabase) {
    // Demo mode keeps a small copy inside localStorage.
    return blobToDataUrl(blob);
  }
  const path = `menus/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from(MENU_IMAGE_BUCKET)
    .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  fail(error);
  return supabase.storage.from(MENU_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

// ---------- Categories ----------

export async function addCategory(name: string, sortOrder: number): Promise<void> {
  if (!supabase) {
    const data = readDemoData();
    if (data.categories.some((c) => c.name === name)) throw new Error('Kategori dengan nama itu sudah ada.');
    data.categories = [...data.categories, { name, sort_order: sortOrder }];
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.from('categories').insert({ name, sort_order: sortOrder });
  fail(error);
}

/** Renames a category; menus in it move along (ON UPDATE CASCADE in Supabase). */
export async function renameCategory(oldName: string, newName: string): Promise<void> {
  if (!supabase) {
    const data = readDemoData();
    if (data.categories.some((c) => c.name === newName)) throw new Error('Kategori dengan nama itu sudah ada.');
    data.categories = data.categories.map((c) => (c.name === oldName ? { ...c, name: newName } : c));
    data.menus = data.menus.map((m) => (m.category === oldName ? { ...m, category: newName } : m));
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.from('categories').update({ name: newName }).eq('name', oldName);
  fail(error);
}

export async function deleteCategory(name: string): Promise<void> {
  if (!supabase) {
    const data = readDemoData();
    if (data.menus.some((m) => m.category === name)) {
      throw new Error('Pindahkan atau hapus menu di kategori ini terlebih dahulu.');
    }
    data.categories = data.categories.filter((c) => c.name !== name);
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.from('categories').delete().eq('name', name);
  // 23001 = restrict violation, 23503 = foreign key violation
  if (error?.code === '23001' || error?.code === '23503') {
    throw new Error('Pindahkan atau hapus menu di kategori ini terlebih dahulu.');
  }
  fail(error);
}

export async function saveCategoryOrder(categories: Category[]): Promise<void> {
  const rows = categories.map((c, i) => ({ name: c.name, sort_order: i + 1 }));
  if (!supabase) {
    const data = readDemoData();
    data.categories = rows;
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.from('categories').upsert(rows);
  fail(error);
}

// ---------- Store settings ----------

export async function saveSettings(settings: StoreSettings): Promise<void> {
  if (!supabase) {
    const data = readDemoData();
    data.settings = settings;
    writeDemoData(data);
    return;
  }
  const { error } = await supabase.from('store_settings').upsert({ id: 1, ...settings });
  fail(error);
}
