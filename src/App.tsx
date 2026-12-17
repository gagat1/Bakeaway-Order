import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, ShoppingBag, X } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { MenuCard } from './components/MenuCard';
import { StickyCartBar } from './components/StickyCartBar';
import { DEFAULT_SETTINGS } from './data/defaults';
import { fetchCatalog, isAvailable } from './lib/catalog';
import { CartItem, Category, MenuItem, StoreSettings } from './types/menu';

const CART_STORAGE_KEY = 'bakeawayy_cake_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is CartItem =>
        Boolean(entry?.menu?.id) &&
        typeof entry.quantity === 'number' &&
        entry.quantity > 0 &&
        typeof entry.note === 'string'
    );
  } catch {
    return [];
  }
}

// Refresh cart entries with the latest menu data (price, stock, availability),
// clamp quantities to available stock, and drop items that are gone or sold out.
function syncCartWithMenus(cart: CartItem[], menus: MenuItem[]): CartItem[] {
  const byId = new Map(menus.map((m) => [m.id, m]));
  const next: CartItem[] = [];
  for (const entry of cart) {
    const fresh = byId.get(entry.menu.id);
    if (!fresh || !isAvailable(fresh)) continue;
    next.push({ ...entry, menu: fresh, quantity: Math.min(entry.quantity, fresh.stock) });
  }
  return next;
}

export default function App() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [menuCategories, setMenuCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const result = await fetchCatalog();
      if (!active) return;
      setMenus(result.menus);
      setMenuCategories(result.categories);
      setSettings(result.settings);
      setCart((prev) => syncCartWithMenus(prev, result.menus));
      setIsLoading(false);
    }
    load();

    // Pick up stock and menu changes made on the admin page when the
    // customer comes back to this tab.
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [cart]);

  // Only show categories that currently have menus, in the admin's order.
  const categories = useMemo(() => {
    const present = new Set(menus.map((m) => m.category));
    return ['All', ...menuCategories.map((c) => c.name).filter((name) => present.has(name))];
  }, [menus, menuCategories]);

  useEffect(() => {
    if (!categories.includes(selectedCategory)) setSelectedCategory('All');
  }, [categories, selectedCategory]);

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of cart) {
      map.set(entry.menu.id, entry.quantity);
    }
    return map;
  }, [cart]);

  const totalItems = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const totalPrice = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.menu.price * entry.quantity, 0),
    [cart]
  );

  const filteredMenus = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return menus.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    });
  }, [menus, searchQuery, selectedCategory]);

  const handleAddToCart = (menu: MenuItem) => {
    if (!isAvailable(menu)) return;
    setCart((prev) => {
      const existing = prev.find((entry) => entry.menu.id === menu.id);
      if (existing) {
        if (existing.quantity >= menu.stock) return prev;
        return prev.map((entry) =>
          entry.menu.id === menu.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [...prev, { menu, quantity: 1, note: '' }];
    });
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) => {
          if (entry.menu.id !== id) return entry;
          const maxStock = typeof entry.menu.stock === 'number' ? entry.menu.stock : Infinity;
          const nextQty = Math.min(entry.quantity + delta, maxStock);
          return { ...entry, quantity: nextQty };
        })
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemoveItem = (id: string) => {
    setCart((prev) => prev.filter((entry) => entry.menu.id !== id));
  };

  const handleUpdateNote = (id: string, note: string) => {
    setCart((prev) =>
      prev.map((entry) => (entry.menu.id === id ? { ...entry, note } : entry))
    );
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleCategoryJump = (category: string) => {
    setSelectedCategory(category);
    const section = document.getElementById('menu-section');
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#F8F6FC] text-[#1E1B2E]">
      <header className="sticky top-0 z-30 border-b border-white/15 bg-[#5B56A3] text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex items-center shrink-0"
          >
            <img
              src="/assets/aistudio/logo-bakeaway_d03f7d67.png"
              alt="Bakeawayy Cake"
              className="h-[27px] w-auto object-contain"
            />
          </a>

          <nav
            aria-label="Menu categories"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-white/90"
          >
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryJump(category)}
                className={`py-1 transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === category
                    ? 'text-white underline decoration-white/80 underline-offset-4'
                    : 'text-white/80'
                }`}
              >
                {category}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[50px] border border-white/40 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-[#5B56A3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">
              {totalItems > 0 ? `Order (${totalItems})` : 'Order Bag'}
            </span>
          </button>
        </div>
      </header>

      <main id="top">
        <section
          id="menu-section"
          className="mx-auto max-w-6xl px-4 pt-6 pb-14 sm:px-6 sm:pt-8 sm:pb-16 lg:px-8"
        >
          <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5675]"
                aria-hidden="true"
              />
              <label htmlFor="menu-search" className="sr-only">
                Search cookies, salt bread, donuts, or cheesecake
              </label>
              <input
                id="menu-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search salt bread, cookies, donut, BBC…"
                className="min-h-[44px] w-full rounded-[50px] border border-[#5B56A3]/20 bg-white py-2.5 pl-11 pr-10 text-sm text-[#1E1B2E] placeholder:text-[#5C5675]/75 focus:border-[#5B56A3] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#5C5675] hover:text-[#5B56A3] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0"
              role="tablist"
              aria-label="Filter menu by category"
            >
              {categories.map((category) => {
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(category)}
                    className={`min-h-[40px] sm:min-h-[44px] rounded-[50px] border px-4 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-[#5B56A3] bg-[#5B56A3] text-white'
                        : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3] hover:text-[#5B56A3]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {isLoading ? (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 md:gap-7">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[310px] sm:h-[380px] animate-pulse rounded-[16px] sm:rounded-[24px] bg-[#EFEBF8] p-2 sm:p-4 lg:p-5"
                >
                  <div className="aspect-[15/16] w-full rounded-[12px] sm:rounded-[18px] bg-[#E3DCF2]" />
                  <div className="mt-2.5 h-3 w-16 rounded bg-[#E3DCF2]" />
                  <div className="mt-1.5 h-4 w-28 sm:w-44 rounded bg-[#E3DCF2]" />
                </div>
              ))}
            </div>
          ) : filteredMenus.length === 0 ? (
            <div className="mt-8 rounded-[25px] bg-[#EFEBF8] px-6 py-14 text-center">
              <p className="font-editorial text-3xl font-medium text-[#1E1B2E]">
                No treats match your search
              </p>
              <p className="mt-2 text-sm text-[#5C5675]">
                Try clearing your search or switching back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="mt-6 min-h-[44px] rounded-[50px] border border-[#5B56A3] px-6 py-2 text-sm font-medium text-[#5B56A3] transition-colors hover:bg-[#5B56A3] hover:text-white cursor-pointer"
              >
                Show All Menu
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 md:gap-7">
              {filteredMenus.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  quantity={cartQtyById.get(item.id) ?? 0}
                  onAdd={handleAddToCart}
                  onUpdateQty={handleUpdateQty}
                />
              ))}
            </div>
          )}
        </section>

        <section id="about-section" className="bg-[#5B56A3] text-white">
          <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14 sm:pb-16 lg:px-8">
            <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
              <div className="flex flex-col justify-between lg:col-span-6 lg:py-2">
                <div>
                  <h2 className="font-sans text-[30px] font-normal leading-[36px] tracking-tight text-white text-balance">
                    {settings.about_title}
                  </h2>
                  <p className="mt-4 max-w-md whitespace-pre-line text-[13px] leading-relaxed text-white/90">
                    {settings.about_text}
                  </p>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <a
                    href="#menu-section"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[50px] bg-white px-6 py-2.5 text-sm font-semibold text-[#5B56A3] transition-colors hover:bg-[#EFEBF8] whitespace-nowrap"
                  >
                    <span>Explore Menu</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="flex items-center justify-center rounded-[22px] bg-[#46418A]/60 p-8 sm:p-12 lg:col-span-6">
                <img
                  src="/assets/aistudio/logo-bakeaway_d03f7d67.png"
                  alt="Bakeawayy Cake"
                  className="h-14 w-auto object-contain sm:h-20"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <StickyCartBar
        totalItems={totalItems}
        totalPrice={totalPrice}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        settings={settings}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onUpdateNote={handleUpdateNote}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
