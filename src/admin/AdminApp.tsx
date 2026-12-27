import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, LogOut, RotateCcw } from 'lucide-react';
import { getAdminSession, signOut } from '../lib/adminApi';
import { fetchCatalog } from '../lib/catalog';
import { fetchOrders } from '../lib/orders';
import { resetDemoData } from '../lib/demoStore';
import { Catalog, Order } from '../types/menu';
import { CategoriesTab } from './CategoriesTab';
import { LoginScreen } from './LoginScreen';
import { MenuTab } from './MenuTab';
import { InvoiceSeed, InvoiceTab } from './InvoiceTab';
import { OrdersTab } from './OrdersTab';
import { SettingsTab } from './SettingsTab';
import { Toast, ToastMessage, primaryButton, secondaryButton } from './ui';

type Tab = 'orders' | 'invoice' | 'menu' | 'categories' | 'settings';
type SessionState = 'checking' | 'signed-out' | 'not-admin' | 'ready';

const ORDERS_POLL_MS = 30_000;

const TABS: { id: Tab; label: string }[] = [
  { id: 'orders', label: 'Pesanan' },
  { id: 'invoice', label: 'Invoice' },
  { id: 'menu', label: 'Menu & Stok' },
  { id: 'categories', label: 'Kategori' },
  { id: 'settings', label: 'Pengaturan Toko' },
];

export interface AdminContext {
  catalog: Catalog;
  orders: Order[] | null;
  ordersError?: string;
  reload: () => Promise<void>;
  reloadOrders: () => Promise<void>;
  notify: (text: string, kind?: ToastMessage['kind']) => void;
  /** Open the Invoice tab filled in from this order. */
  openInvoice: (order: Order) => void;
}

export default function AdminApp() {
  const [sessionState, setSessionState] = useState<SessionState>('checking');
  const [email, setEmail] = useState('');
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState<string | undefined>();
  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [ordersError, setOrdersError] = useState<string | undefined>();
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [invoiceSeed, setInvoiceSeed] = useState<InvoiceSeed | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const notify = useCallback((text: string, kind: ToastMessage['kind'] = 'success') => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text, kind });
    toastTimer.current = window.setTimeout(() => setToast(null), kind === 'error' ? 5000 : 2500);
  }, []);

  const reload = useCallback(async () => {
    try {
      setCatalog(await fetchCatalog({ strict: true }));
      setLoadError(undefined);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Gagal memuat data.');
    }
  }, []);

  const reloadOrders = useCallback(async () => {
    try {
      setOrders(await fetchOrders());
      setOrdersError(undefined);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Gagal memuat pesanan.');
    }
  }, []);

  const checkSession = useCallback(async () => {
    const session = await getAdminSession();
    if (!session) {
      setSessionState('signed-out');
      return;
    }
    setEmail(session.email);
    if (!session.isAdmin) {
      setSessionState('not-admin');
      return;
    }
    setSessionState('ready');
    await Promise.all([reload(), reloadOrders()]);
  }, [reload, reloadOrders]);

  // Check for new orders regularly while the admin page is open.
  useEffect(() => {
    if (sessionState !== 'ready') return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') reloadOrders();
    }, ORDERS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [sessionState, reloadOrders]);

  useEffect(() => {
    document.title = 'Admin — Bakeawayy Cake';
    checkSession();
  }, [checkSession]);

  const handleSignOut = async () => {
    await signOut();
    setCatalog(null);
    setSessionState('signed-out');
  };

  if (sessionState === 'checking') {
    return <div className="min-h-screen bg-[#F8F6FC]" aria-busy="true" />;
  }

  if (sessionState === 'signed-out') {
    return <LoginScreen onSignedIn={checkSession} />;
  }

  if (sessionState === 'not-admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F6FC] px-4">
        <div className="max-w-sm rounded-[25px] bg-[#EFEBF8] p-6 text-center">
          <p className="text-base font-semibold text-[#1E1B2E]">Bukan akun admin</p>
          <p className="mt-2 text-[13px] text-[#5C5675]">
            {email} belum terdaftar di tabel <code>admin_users</code>. Lihat README untuk cara
            menambahkannya.
          </p>
          <button type="button" onClick={handleSignOut} className={`${primaryButton} mt-5`}>
            Keluar
          </button>
        </div>
      </div>
    );
  }

  const isDemo = catalog?.mode === 'demo';
  const context: AdminContext | null = catalog
    ? {
        catalog,
        orders,
        ordersError,
        reload,
        reloadOrders,
        notify,
        openInvoice: (order: Order) => {
          setInvoiceSeed({ order, nonce: Date.now() });
          setTab('invoice');
          window.scrollTo({ top: 0 });
        },
      }
    : null;
  const pendingCount = orders?.filter((o) => o.status === 'pending').length ?? 0;

  return (
    <div className="min-h-screen bg-[#F8F6FC] pb-16 text-[#1E1B2E]">
      <header className="sticky top-0 z-30 border-b border-white/15 bg-[#5B56A3] text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/logo-bakeaway_d03f7d67.png"
              alt="Bakeawayy Cake"
              className="h-[24px] w-auto object-contain"
            />
            <span className="rounded-[4px] bg-white/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em]">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[50px] px-3 text-xs font-medium text-white/90 hover:bg-white/10 hover:text-white"
            >
              <span className="hidden sm:inline">Lihat Toko</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            {!isDemo && (
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Keluar"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[50px] px-3 text-xs font-medium text-white/90 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <span className="hidden sm:inline">Keluar</span>
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {isDemo && (
        <div className="border-b border-[#6B2E78]/15 bg-[#EAE5F7]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
            <p className="text-xs text-[#1E1B2E]">
              <strong>Mode demo:</strong> Supabase belum diatur, jadi perubahan hanya tersimpan di
              browser ini dan tidak terlihat oleh pelanggan lain.
            </p>
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Kembalikan semua data demo ke awal?')) return;
                resetDemoData();
                await reload();
                notify('Data demo dikembalikan ke awal.');
              }}
              className={secondaryButton}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset demo
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8">
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Bagian admin"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-[50px] border px-5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-[#5B56A3] bg-[#5B56A3] text-white'
                  : 'border-[#5B56A3]/20 bg-white text-[#1E1B2E] hover:border-[#5B56A3] hover:text-[#5B56A3]'
              }`}
            >
              {t.label}
              {t.id === 'orders' && pendingCount > 0 && (
                <span className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#6B2E78] px-1.5 text-[11px] font-semibold text-white tabular-nums">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {loadError && (
          <div className="mt-5 rounded-[20px] border border-[#6B2E78]/30 bg-white p-4 text-[13px] text-[#6B2E78]">
            <p className="font-semibold">Gagal memuat data dari Supabase.</p>
            <p className="mt-1 text-[#5C5675]">{loadError}</p>
            <p className="mt-1 text-[#5C5675]">
              Pastikan <code>supabase/schema.sql</code> sudah dijalankan.
            </p>
            <button type="button" onClick={reload} className={`${secondaryButton} mt-3`}>
              Coba lagi
            </button>
          </div>
        )}

        {!context && !loadError && (
          <div className="mt-6 h-64 animate-pulse rounded-[25px] bg-[#EFEBF8]" aria-busy="true" />
        )}

        {context && (
          <div className="mt-5">
            {tab === 'orders' && <OrdersTab {...context} />}
            {tab === 'invoice' && <InvoiceTab {...context} seed={invoiceSeed} />}
            {tab === 'menu' && <MenuTab {...context} />}
            {tab === 'categories' && <CategoriesTab {...context} />}
            {tab === 'settings' && <SettingsTab {...context} />}
          </div>
        )}
      </main>

      <Toast toast={toast} />
    </div>
  );
}
