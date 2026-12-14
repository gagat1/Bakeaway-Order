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
    name: 'Classic Chocolate Cookie',
    description:
      'Thick, soft-baked brown butter cookie loaded with rich dark chocolate chips and crisp caramelized edges.',
    price: 25000,
    category: 'Cookies',
    image_url: COOKIES_IMG,
    image_crop: { x: 0.11, y: 0.132, w: 0.23, h: 0.129 },
    is_ready: true,
  },
  {
    id: 'bakeaway-cookie-biscoff',
    name: 'Lotus Biscoff Cookie',
    description:
      'Spiced speculoos cookie studded with chocolate chunks and crowned with a whole crisp Lotus Biscoff biscuit.',
    price: 26000,
    category: 'Cookies',
    image_url: COOKIES_IMG,
    image_crop: { x: 0.11, y: 0.288, w: 0.23, h: 0.129 },
    is_ready: true,
  },
  {
    id: 'bakeaway-cookie-marshmallow',
    name: 'Marshmallow Cookie',
    description:
      'Gooey torched marshmallows and dark chocolate drizzle baked atop our signature chunky chocolate chip dough.',
    price: 26000,
    category: 'Cookies',
    image_url: COOKIES_IMG,
    image_crop: { x: 0.11, y: 0.443, w: 0.23, h: 0.129 },
    is_ready: true,
  },
  {
    id: 'bakeaway-cookie-granola',
    name: 'Granola Cookie',
    description:
      'Toasted oat granola, roasted nuts, and dark chocolate chips for a wholesome, nutty crunch in every bite.',
    price: 26000,
    category: 'Cookies',
    image_url: COOKIES_IMG,
    image_crop: { x: 0.11, y: 0.598, w: 0.23, h: 0.129 },
    is_ready: true,
  },
  {
    id: 'bakeaway-cookie-cadbury',
    name: 'Choco Cadbury Cookies',
    description:
      'Melted Cadbury Dairy Milk chocolate squares baked right into the center of our warm chocolate chip cookie.',
    price: 26000,
    category: 'Cookies',
    image_url: COOKIES_IMG,
    image_crop: { x: 0.11, y: 0.753, w: 0.23, h: 0.129 },
    is_ready: true,
  },

  // Salt Bread
  {
    id: 'bakeaway-saltbread-original',
    name: 'Salt Bread Original',
    description:
      'Golden crisp crust with a soft, airy buttery crumb and a delicate pinch of flaky sea salt on top.',
    price: 13000,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.056, y: 0.276, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-ubi',
    name: 'Salt Bread Ubi',
    description:
      'Fluffy purple sweet potato swirl salt bread combining gentle natural sweetness with rich salted butter.',
    price: 14000,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.377, y: 0.276, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-cheese',
    name: 'Salt Bread Cheese',
    description:
      'Warm savory salt bread blanketed in torched melted cheese and aromatic herbs.',
    price: 14000,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.698, y: 0.276, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-mochi-oreo',
    name: 'Salt Bread Mochi Oreo',
    description:
      'Charcoal cocoa salt bread stuffed with chewy mochi and crushed Oreo cream filling, topped with sea salt.',
    price: 17000,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.056, y: 0.582, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-choco-mochi',
    name: 'Salt Bread Choco Mochi',
    description:
      'Deep chocolate salt bread filled with stretchy mochi and finished with crunchy cocoa crumble.',
    price: 18000,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.377, y: 0.582, w: 0.246, h: 0.192 },
    is_ready: true,
  },
  {
    id: 'bakeaway-saltbread-pistachio',
    name: 'Salt Bread Pistachio',
    description:
      'Cocoa-infused salt bread generously filled with roasted pistachio cream and crushed pistachio nuts.',
    price: 18000,
    category: 'Salt Bread',
    image_url: SALTBREAD_IMG,
    image_crop: { x: 0.698, y: 0.582, w: 0.246, h: 0.192 },
    is_ready: true,
  },

  // Donuts
  {
    id: 'bakeaway-donut-choco-fudgy',
    name: 'Chocolate Fudgy Donut',
    description:
      'Small-batch pillowy donut generously filled and glazed with velvety dark chocolate fudge.',
    price: 12000,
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
    category: 'Basque Cheesecake',
    image_url: BBC_BOX_IMG,
    image_crop: { x: 0.22, y: 0.42, w: 0.72, h: 0.39 },
    is_ready: true,
  },
];
