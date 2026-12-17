import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// The admin page lives at /admin (or /#admin on hosts without SPA rewrites)
// and is loaded separately so customers never download it.
const AdminApp = lazy(() => import('./admin/AdminApp.tsx'));

const isAdminRoute =
  window.location.pathname.replace(/\/+$/, '') === '/admin' ||
  window.location.hash.replace(/^#\/?/, '') === 'admin';

createRoot(document.getElementById('root')!).render(
  isAdminRoute ? (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F6FC]" />}>
      <AdminApp />
    </Suspense>
  ) : (
    <App />
  )
);
