import { Category, StoreSettings } from '../types/menu';

// Used when Supabase is not configured (demo mode) and as fallbacks when a
// settings row or category list is missing.
export const DEFAULT_SETTINGS: StoreSettings = {
  whatsapp_number: '6282147991712',
  open_time: '08:00',
  close_time: '21:00',
  today_orders_enabled: true,
  payment_methods: ['QRIS', 'Cash'],
  delivery_options: [
    { name: 'COD', requires_address: true },
    { name: 'Maxim', requires_address: true },
    { name: 'Self Pickup', requires_address: false },
  ],
  preorder_dates: [],
  about_title: 'Buttery salt bread, chunky cookies & Basque cheesecake.',
  about_text:
    'Freshly baked in small batches with Anchor Cream Cheese and selected ingredients. Pick your treats and send your order directly via WhatsApp.',
};

export const DEFAULT_CATEGORIES: Category[] = [
  { name: 'Cookies', sort_order: 1 },
  { name: 'Salt Bread', sort_order: 2 },
  { name: 'Donuts', sort_order: 3 },
  { name: 'Basque Cheesecake', sort_order: 4 },
];
