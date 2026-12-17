export type MenuCategory =
  | 'Cookies'
  | 'Salt Bread'
  | 'Donuts'
  | 'Basque Cheesecake';

export type FilterCategory = 'All' | MenuCategory;

export type PaymentMethod = 'QRIS' | 'Cash';

export type PickupDeliveryMethod = 'COD' | 'Maxim' | 'Self Pickup';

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
  category: MenuCategory | string;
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
