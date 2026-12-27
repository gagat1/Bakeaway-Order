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
  /** When true, customers can still pre-order this menu after stock runs out. */
  allow_preorder?: boolean;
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
  /**
   * YYYY-MM-DD dates customers may pre-order for. Empty: any date from
   * tomorrow on.
   */
  preorder_dates: string[];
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

export type OrderStatus = 'pending' | 'accepted' | 'completed' | 'cancelled';

export interface OrderItem {
  menu_id: string;
  name: string;
  price: number;
  quantity: number;
  note: string;
  /** Stock actually taken when the order was accepted (returned on cancel). */
  deducted?: number;
}

export interface Order {
  id: string;
  code: string;
  created_at: string;
  customer_name: string;
  address: string;
  order_type: OrderType;
  /** YYYY-MM-DD: today for "Order Today", the chosen date for a pre-order. */
  order_date: string;
  payment_method: string;
  delivery_method: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  status_changed_at?: string | null;
}

export interface NewOrder {
  customer_name: string;
  address: string;
  order_type: OrderType;
  order_date: string;
  payment_method: string;
  delivery_method: string;
  items: { menu_id: string; quantity: number; note: string }[];
}
