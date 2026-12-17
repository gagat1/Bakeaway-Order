// Category names are managed from the admin page, so they are plain strings.
export type MenuCategory = string;

export type OrderType = 'Order Today' | 'Pre-Order';

export interface ImageCrop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: MenuCategory;
  image_url: string;
  image_crop?: ImageCrop;
  is_ready: boolean;
}

export interface CartItem {
  menu: MenuItem;
  quantity: number;
  note: string;
}

export interface CustomerDetails {
  name: string;
  address: string;
}

export interface Category {
  name: string;
  sort_order: number;
}

export interface DeliveryOption {
  name: string;
  /** When true, checkout asks the customer for a delivery address. */
  requires_address: boolean;
}

export interface StoreSettings {
  /** International format without "+" or spaces, e.g. 6282147991712. */
  whatsapp_number: string;
  /** "HH:MM", Jakarta time (WIB). */
  open_time: string;
  close_time: string;
  /** When false, customers can only pre-order (e.g. sold out or day off). */
  today_orders_enabled: boolean;
  payment_methods: string[];
  delivery_options: DeliveryOption[];
  about_title: string;
  about_text: string;
}

export type DataMode = 'supabase' | 'demo';

export interface Catalog {
  menus: MenuItem[];
  categories: Category[];
  settings: StoreSettings;
  mode: DataMode;
  errorMessage?: string;
}
