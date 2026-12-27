# Bakeawayy Cake — Order Web

Mobile-first ordering storefront for Bakeawayy Cake (cookies, salt bread, donuts,
Basque burnt cheesecake). Customers pick items, fill in their details, and the
order is sent to the shop as a pre-filled WhatsApp message.

Stack: React 19, Vite 8, Tailwind CSS 4, Supabase (optional).

## Run locally

```bash
bun install
```

```bash
bun run dev
```

The app runs on http://localhost:3000. `npm install` / `npm run dev` work too.

Other scripts: `bun run build` (production build to `dist/`), `bun run lint`
(TypeScript check), `bun run preview` (serve the build).

## Admin page

Open `/admin` (e.g. http://localhost:3000/admin). On Vercel, `vercel.json`
routes `/admin` to the app. On other hosts that do not send unknown paths to
`index.html`, use `/#admin` instead.

The admin page manages everything the storefront shows, and both read the same
data, so changes appear in the store on the next page load (or when a customer
returns to the tab):

- **Pesanan** – every order a customer sends is saved here as *Menunggu*
  (pending) with an order ID (e.g. `BK-482913`) that also appears in the
  WhatsApp message. *Terima* takes the quantities out of stock, *Tolak*
  rejects, *Tandai selesai* completes, and *Batalkan* on an accepted order puts
  the stock back. New orders are checked every 30 seconds.
- **Menu & Stok** – add, edit and delete menus, upload photos, change price,
  quick +/- stock buttons, the "Dijual" switch (off = shown as Sold Out) and
  the "Bisa pre-order" switch (when stock runs out the menu shows PRE-ORDER
  and can still be ordered as a pre-order). Filters for sold-out and low-stock
  items.
- **Kategori** – add, rename (menus move along), reorder and delete categories.
  The order here is the order of the category tabs in the store.
- **Pengaturan Toko** – WhatsApp number that receives orders, opening hours
  (WIB), a switch to stop same-day orders (pre-order only), payment methods,
  pickup/delivery options (and whether each one asks for an address), and the
  text shown on the store page.

### Demo mode

Without Supabase settings, the store and admin page run in demo mode: admin
changes are saved only in that browser's localStorage, so you can try
everything, but customers on other devices will not see them. There is no
login in demo mode. "Reset demo" restores the original menu.

## Going live with Supabase

1. Create a Supabase project.
2. Open the SQL editor and run `supabase/schema.sql`. It creates the tables
   (`menus`, `categories`, `store_settings`, `orders`, `admin_users`), the
   order functions, the access rules, and the `menu-images` storage bucket for
   photos, and seeds the current menu. It is safe to run again; existing data
   is kept. Run it again whenever this file changes (e.g. after pulling a new
   version) **before** deploying the new code. For an existing database, the
   smaller files in `supabase/migrations/` add just one change each.
3. Copy `.env.example` to `.env` and fill in:

   ```
   VITE_SUPABASE_URL="https://<project>.supabase.co"
   VITE_SUPABASE_ANON_KEY="<anon public key>"
   ```

4. Create the admin login: in Supabase go to Authentication → Users → Add user
   (email + password). Then make that user an admin in the SQL editor:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'you@example.com';
   ```

5. Recommended: Authentication → Sign In / Providers → turn off "Allow new
   users to sign up". Other accounts could not change anything anyway, since
   only users in `admin_users` can write.

Access rules: anyone can read the menu, categories and store settings (that is
what the storefront needs); only admins can change them, upload photos, or see
orders. Customers save orders only through the `place_order` function, which
takes prices and stock from the menu table, so a tampered request cannot change
prices. Stock changes happen inside `update_order_status`, atomically. The
publishable/anon key in `.env` is meant to be public; never use a secret or
`service_role` key there.

## Deploying to Vercel

1. Merge the work into `main` on GitHub.
2. In Vercel: Add New → Project → import this repository. The Vite preset is
   detected automatically; keep the default build settings.
3. Under Environment Variables add `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` (same values as `.env`), then Deploy.
4. The store is at `https://<project>.vercel.app` and the admin page at
   `https://<project>.vercel.app/admin`. Every push to `main` redeploys.

Changing an environment variable later needs a redeploy (Deployments → ⋯ →
Redeploy), because Vite bakes them in at build time.

## Ordering flow

- Order schedule follows Jakarta time (WIB) and the opening hours set in the
  admin page. Outside those hours, or when same-day orders are switched off,
  customers can only pre-order from tomorrow.
- Payment and pickup/delivery options come from the admin page; options marked
  "Perlu alamat" require a delivery address.
- Tapping "Order via WhatsApp" saves the order first, then opens WhatsApp with
  the order ID. Tapping again with the same bag reuses the same order. If the
  server cannot be reached, WhatsApp still opens (without an order ID).
- Items bought beyond their stock (only possible for "Bisa pre-order" menus)
  make the whole order a pre-order.
- Each item can carry an optional note (e.g. gift box).
- Name and address are remembered in the browser for the next order.
- Saved carts are refreshed against the latest menu (price, stock, sold out)
  each time the page loads.

## Code map

- `src/App.tsx`, `src/components/` – storefront
- `src/admin/` – admin page (loaded only on `/admin`)
- `src/lib/catalog.ts` – loads menus, categories and settings for both pages
- `src/lib/adminApi.ts` – admin login and every save/delete action
- `src/lib/orders.ts` – saving orders and changing their status
- `src/lib/demoStore.ts` – demo-mode storage
- `src/data/` – default menu and settings
- `supabase/schema.sql` – database tables, access rules and seed data
