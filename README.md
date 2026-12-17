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

## Menu data (Supabase)

Without Supabase settings the app shows the built-in menu from
`src/data/demoMenus.ts`. To manage the menu and stock from Supabase:

1. Create a Supabase project.
2. Open the SQL editor and run `supabase/schema.sql`. It creates the `menus`
   table, allows public read access only, and seeds it with the current menu.
3. Copy `.env.example` to `.env` and fill in:

   ```
   VITE_SUPABASE_URL="https://<project>.supabase.co"
   VITE_SUPABASE_ANON_KEY="<anon public key>"
   ```

Update `stock`, `price` or `is_ready` in the Supabase table editor; items with
`stock = 0` or `is_ready = false` show as Sold Out. Carts saved in a customer's
browser are refreshed against the latest menu each time the page loads.

## Ordering flow

- Order schedule follows Jakarta time (WIB): "Order Today" is available
  08:00–21:00, otherwise customers can only pre-order from tomorrow.
- Payment: QRIS or Cash. Pickup/Delivery: COD, Maxim, or Self Pickup.
- COD and Maxim require a delivery address.
- Each item can carry an optional note (e.g. gift box).
- Name and address are remembered in the browser for the next order.

The shop's WhatsApp number is set in `src/components/CartDrawer.tsx`
(`WHATSAPP_NUMBER`), and opening hours in `STORE_OPEN_HOUR` / `STORE_CLOSE_HOUR`.
