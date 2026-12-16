import { MenuItem } from '../types/menu';

// Poster paths kept for future product photography:
// Cookies: '/assets/aistudio/menu-cookies_e01c060c.png'
// Salt Bread: '/assets/aistudio/menu-saltbread_6f4c141d.png'
// Donuts: '/assets/aistudio/menu-donat_eedbda40.png'
// Cheesecake Slice: '/assets/aistudio/story_-_b2c_283b83de.png'
// Cheesecake 6 Slices: '/assets/aistudio/story_-_b2b_c42f5bc6.png'
const COOKIES_IMG = '';
const SALTBREAD_IMG = '';
const DONUTS_IMG = '';
const BBC_SLICE_IMG = '';
const BBC_BOX_IMG = '';

export const DEMO_MENUS: MenuItem[] = [
  // Cookies
  {
    id: 'bakeaway-cookie-classic',
    name: 'Classic Chocolate',
    description:
      'Thick, soft-baked brown butter cookie loaded with rich dark chocolate chips and crisp caramelized edges.',
    price: 19000,
    stock: 12,
    category: 'Cookies',
    image_url: COOKIES_IMG,
    image_crop: { x: 0.11, y: 0.132, w: 0.23, h: 0.129 },
    is_ready: true,
  },
  {
    id: 'bakeaway-cookie-biscoff',
    name: 'Lotus Biscoff',
    description:
      'Spiced speculoos cookie studded with chocolate chunks and crowned with a whole crisp Lotus Biscoff biscuit.',
    price: 20000,
    stock: 10,
    category: 'Cookies',
    image_url: COOKIES_IMG,
    image_crop: { x: 0.11, y: 0.288, w: 0.23, h: 0.129 },
    is_ready: true,
  },
  {
    id: 'bakeaway-cookie-granola',
    name: 'Granola',
    description:
      'Toasted oat granola, roasted nuts, and dark chocolate chips for a wholesome, nutty crunch in every bite.',
    price: 20000,
    stock: 8,
    category: 'Cookies',
    image_url: COOKIES_IMG,
    image_crop: { x: 0.11, y: 0.598, w: 0.23, h: 0.129 },
    is_ready: true,
  },

  // Salt Bread
  {
    id: 'bakeaway-saltbread-og',
    name: 'OG Saltbread',
    description:
      'Golden crisp crust with a soft, airy buttery crumb and a delicate pinch of flaky sea salt on top.',
    price: 13000,
    stock: 15,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.056, y: 0.276, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-parmesan-cheese',
    name: 'Parmesan Cheese',
    description:
      'Warm savory salt bread blanketed in torched parmesan cheese and aromatic herbs.',
    price: 14000,
    stock: 10,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.698, y: 0.276, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-pistachio',
    name: 'Pistachio',
    description:
      'Cocoa-infused salt bread generously filled with roasted pistachio cream and crushed pistachio nuts.',
    price: 18000,
    stock: 6,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.698, y: 0.582, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-chocolatte',
    name: 'Chocolatte',
    description:
      'Soft chocolate salt bread with rich cocoa cream and crisp chocolate crumble.',
    price: 16000,
    stock: 9,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.377, y: 0.582, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-oreo',
    name: 'Oreo',
    description:
      'Charcoal cocoa salt bread stuffed with crushed Oreo cream filling and topped with flaky sea salt.',
    price: 16000,
    stock: 8,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.056, y: 0.582, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-choco-mint',
    name: 'Choco Mint',
    description:
      'Rich chocolate salt bread paired with a cool, refreshing mint cream filling.',
    price: 18000,
    stock: 5,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.377, y: 0.276, w: 0.246, h: 0.192 },
    is_ready: true,
  },

  // Donuts
  {
    id: 'bakeaway-donut-choco-fudgy',
    name: 'Chocolate Fudgy Donut',
    description:
      'Small-batch pillowy donut generously filled and glazed with velvety dark chocolate fudge.',
    price: 12000,
    stock: 12,
    category: 'Donuts',
    image_url: DONUTS_IMG,
    image_crop: { x: 0.44, y: 0.535, w: 0.54, h: 0.22 },
    is_ready: true,
  },
  {
    id: 'bakeaway-donut-choco-mint',
    name: 'Chocolate Mint Donut',
    description:
      'Rich chocolate cream donut lifted with a cool, refreshing garden mint finish.',
    price: 12000,
    stock: 10,
    category: 'Donuts',
    image_url: DONUTS_IMG,
    image_crop: { x: 0.44, y: 0.535, w: 0.54, h: 0.22 },
    is_ready: true,
  },
  {
    id: 'bakeaway-donut-jasuke',
    name: 'Jasuke Donut',
    description:
      'Freshly fried milk donut topped with creamy grated cheddar cheese, sweet corn kernels, and condensed milk.',
    price: 11000,
    stock: 14,
    category: 'Donuts',
    image_url: DONUTS_IMG,
    image_crop: { x: 0.02, y: 0.54, w: 0.58, h: 0.22 },
    is_ready: true,
  },
  {
    id: 'bakeaway-donut-strawberry-fla',
    name: 'Strawberry Fla Donut',
    description:
      'Soft brioche-style donut filled with silky house-made strawberry custard cream.',
    price: 11000,
    stock: 11,
    category: 'Donuts',
    image_url: DONUTS_IMG,
    image_crop: { x: 0.44, y: 0.535, w: 0.54, h: 0.22 },
    is_ready: true,
  },
  {
    id: 'bakeaway-donut-lotus',
    name: 'Lotus Donut',
    description:
      'Light artisan donut coated in caramelized Biscoff spread and crisp speculoos crumbs.',
    price: 10000,
    stock: 9,
    category: 'Donuts',
    image_url: DONUTS_IMG,
    image_crop: { x: 0.02, y: 0.54, w: 0.58, h: 0.22 },
    is_ready: true,
  },
  {
    id: 'bakeaway-donut-milky',
    name: 'Milky Donut',
    description:
      'Classic cloud-soft donut generously dusted in sweet creamy milk powder.',
    price: 10000,
    stock: 15,
    category: 'Donuts',
    image_url: DONUTS_IMG,
    image_crop: { x: 0.02, y: 0.54, w: 0.58, h: 0.22 },
    is_ready: true,
  },

  // Basque Burnt Cheesecake
  {
    id: 'bakeaway-bbc-ori-slice',
    name: 'BBC Ori (Slice)',
    description:
      'Creamy Basque burnt cheesecake made with the finest Anchor Cream Cheese and caramelized golden top.',
    price: 30000,
    stock: 8,
    category: 'Basque Cheesecake',
    image_url: BBC_SLICE_IMG,
    image_crop: { x: 0.22, y: 0.42, w: 0.72, h: 0.39 },
    is_ready: true,
  },
  {
    id: 'bakeaway-bbc-blueberry-slice',
    name: 'BBC Blueberry (Slice)',
    description:
      'Signature Anchor cream cheese Basque cheesecake topped with luscious house-cooked blueberry compote.',
    price: 34000,
    stock: 6,
    category: 'Basque Cheesecake',
    image_url: BBC_SLICE_IMG,
    image_crop: { x: 0.22, y: 0.42, w: 0.72, h: 0.39 },
    is_ready: true,
  },
  {
    id: 'bakeaway-bbc-ori-6',
    name: 'BBC Ori — 6 Slices',
    description:
      'Sharing box of 6 classic Anchor Cream Cheese Basque burnt cheesecake slices, ideal for gatherings.',
    price: 165000,
    stock: 3,
    category: 'Basque Cheesecake',
    image_url: BBC_BOX_IMG,
    image_crop: { x: 0.22, y: 0.42, w: 0.72, h: 0.39 },
    is_ready: true,
  },
  {
    id: 'bakeaway-bbc-strawberry-6',
    name: 'BBC Strawberry — 6 Slices',
    description:
      'Sharing box of 6 creamy Basque burnt cheesecake slices finished with vibrant berry compote.',
    price: 175000,
    stock: 4,
    category: 'Basque Cheesecake',
    image_url: BBC_BOX_IMG,
    image_crop: { x: 0.22, y: 0.42, w: 0.72, h: 0.39 },
    is_ready: true,
  },
];
