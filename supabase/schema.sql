-- Bakeawayy Cake — Supabase schema for the storefront menu.
-- Run this in the Supabase SQL editor, then set VITE_SUPABASE_URL and
-- VITE_SUPABASE_ANON_KEY in .env. The app reads the "menus" table only.

create table if not exists public.menus (
  id          text primary key,
  name        text not null,
  description text not null default '',
  price       integer not null check (price >= 0),
  stock       integer not null default 0 check (stock >= 0),
  category    text not null default 'Cookies',
  image_url   text not null default '',
  image_crop  jsonb,
  is_ready    boolean not null default true,
  updated_at  timestamptz not null default now()
);

-- Customers can read the menu; only the dashboard / service role can change it.
alter table public.menus enable row level security;

drop policy if exists "Public can read menus" on public.menus;
create policy "Public can read menus"
  on public.menus for select
  to anon, authenticated
  using (true);

-- Seed with the current menu (same as src/data/demoMenus.ts).
insert into public.menus (id, name, description, price, stock, category, image_url, image_crop, is_ready)
values
  ('bakeaway-cookie-classic', 'Classic Chocolate', 'Thick, soft-baked brown butter cookie loaded with rich dark chocolate chips and crisp caramelized edges.', 19000, 12, 'Cookies', '', '{"x":0.11,"y":0.132,"w":0.23,"h":0.129}'::jsonb, true),
  ('bakeaway-cookie-biscoff', 'Lotus Biscoff', 'Spiced speculoos cookie studded with chocolate chunks and crowned with a whole crisp Lotus Biscoff biscuit.', 20000, 10, 'Cookies', '', '{"x":0.11,"y":0.288,"w":0.23,"h":0.129}'::jsonb, true),
  ('bakeaway-cookie-granola', 'Granola', 'Toasted oat granola, roasted nuts, and dark chocolate chips for a wholesome, nutty crunch in every bite.', 20000, 8, 'Cookies', '', '{"x":0.11,"y":0.598,"w":0.23,"h":0.129}'::jsonb, true),
  ('bakeaway-saltbread-og', 'OG Saltbread', 'Golden crisp crust with a soft, airy buttery crumb and a delicate pinch of flaky sea salt on top.', 13000, 15, 'Salt Bread', '', '{"x":0.056,"y":0.276,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-parmesan-cheese', 'Parmesan Cheese', 'Warm savory salt bread blanketed in torched parmesan cheese and aromatic herbs.', 14000, 10, 'Salt Bread', '', '{"x":0.698,"y":0.276,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-pistachio', 'Pistachio', 'Cocoa-infused salt bread generously filled with roasted pistachio cream and crushed pistachio nuts.', 18000, 6, 'Salt Bread', '', '{"x":0.698,"y":0.582,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-chocolatte', 'Chocolatte', 'Soft chocolate salt bread with rich cocoa cream and crisp chocolate crumble.', 16000, 9, 'Salt Bread', '', '{"x":0.377,"y":0.582,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-oreo', 'Oreo', 'Charcoal cocoa salt bread stuffed with crushed Oreo cream filling and topped with flaky sea salt.', 16000, 8, 'Salt Bread', '', '{"x":0.056,"y":0.582,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-saltbread-choco-mint', 'Choco Mint', 'Rich chocolate salt bread paired with a cool, refreshing mint cream filling.', 18000, 5, 'Salt Bread', '', '{"x":0.377,"y":0.276,"w":0.246,"h":0.192}'::jsonb, true),
  ('bakeaway-donut-choco-fudgy', 'Chocolate Fudgy Donut', 'Small-batch pillowy donut generously filled and glazed with velvety dark chocolate fudge.', 12000, 12, 'Donuts', '', '{"x":0.44,"y":0.535,"w":0.54,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-choco-mint', 'Chocolate Mint Donut', 'Rich chocolate cream donut lifted with a cool, refreshing garden mint finish.', 12000, 10, 'Donuts', '', '{"x":0.44,"y":0.535,"w":0.54,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-jasuke', 'Jasuke Donut', 'Freshly fried milk donut topped with creamy grated cheddar cheese, sweet corn kernels, and condensed milk.', 11000, 14, 'Donuts', '', '{"x":0.02,"y":0.54,"w":0.58,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-strawberry-fla', 'Strawberry Fla Donut', 'Soft brioche-style donut filled with silky house-made strawberry custard cream.', 11000, 11, 'Donuts', '', '{"x":0.44,"y":0.535,"w":0.54,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-lotus', 'Lotus Donut', 'Light artisan donut coated in caramelized Biscoff spread and crisp speculoos crumbs.', 10000, 9, 'Donuts', '', '{"x":0.02,"y":0.54,"w":0.58,"h":0.22}'::jsonb, true),
  ('bakeaway-donut-milky', 'Milky Donut', 'Classic cloud-soft donut generously dusted in sweet creamy milk powder.', 10000, 15, 'Donuts', '', '{"x":0.02,"y":0.54,"w":0.58,"h":0.22}'::jsonb, true),
  ('bakeaway-bbc-ori-slice', 'BBC Ori (Slice)', 'Creamy Basque burnt cheesecake made with the finest Anchor Cream Cheese and caramelized golden top.', 30000, 8, 'Basque Cheesecake', '', '{"x":0.22,"y":0.42,"w":0.72,"h":0.39}'::jsonb, true),
  ('bakeaway-bbc-blueberry-slice', 'BBC Blueberry (Slice)', 'Signature Anchor cream cheese Basque cheesecake topped with luscious house-cooked blueberry compote.', 34000, 6, 'Basque Cheesecake', '', '{"x":0.22,"y":0.42,"w":0.72,"h":0.39}'::jsonb, true),
  ('bakeaway-bbc-ori-6', 'BBC Ori — 6 Slices', 'Sharing box of 6 classic Anchor Cream Cheese Basque burnt cheesecake slices, ideal for gatherings.', 165000, 3, 'Basque Cheesecake', '', '{"x":0.22,"y":0.42,"w":0.72,"h":0.39}'::jsonb, true),
  ('bakeaway-bbc-strawberry-6', 'BBC Strawberry — 6 Slices', 'Sharing box of 6 creamy Basque burnt cheesecake slices finished with vibrant berry compote.', 175000, 4, 'Basque Cheesecake', '', '{"x":0.22,"y":0.42,"w":0.72,"h":0.39}'::jsonb, true)
on conflict (id) do nothing;
