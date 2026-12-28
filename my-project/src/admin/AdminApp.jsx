import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Loader2, ShieldAlert } from 'lucide-react';
import ErrorBoundary from '../shared/components/ErrorBoundary';

const Admin = lazy(() => import('./Admin'));
const CustomerScreen = lazy(() => import('./CustomerScreen'));

const DEFAULT_ALLOWED_HOSTS = [
  'moka-staff-panel.pages.dev',
  'localhost',
  '127.0.0.1',
];

function getAllowedHosts() {
  const raw = import.meta.env.VITE_ADMIN_ALLOWED_HOSTS;
  if (!raw || !raw.trim()) return DEFAULT_ALLOWED_HOSTS;
  return raw
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

function isAllowedAdminHost() {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname.toLowerCase();
  const allowed = getAllowedHosts();
  return allowed.includes('*') || allowed.includes(host);
}

function AdminFallback() {
  return (
    <div className="min-h-screen w-full bg-[#232521] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#DFDACF] animate-spin" />
    </div>
  );
}

function HostBlocked() {
  return (
    <div className="min-h-screen bg-[#232521] text-[#DFDACF] flex flex-col items-center justify-center p-6 text-center font-smooth">
      <ShieldAlert className="w-12 h-12 text-[#D97952] mb-4" />
      <h1 className="text-2xl font-bold mb-2">Доступ заборонено</h1>
      <p className="text-sm text-[#DFDACF]/75 max-w-md">
        Панель управління дозволена лише на офіційному адміністративному домені.
      </p>
    </div>
  );
}

function AdminNotFound() {
  return (
    <div className="min-h-screen bg-[#232521] text-[#DFDACF] flex flex-col items-center justify-center p-6 text-center font-smooth">
      <p className="text-xs font-bold uppercase tracking-widest text-[#D97952] mb-2">404</p>
      <h1 className="text-2xl font-bold mb-5">Сторінку не знайдено</h1>
      <Link
        to="/"
        className="px-6 py-3 rounded-xl bg-[#A34A28] text-white text-xs font-bold uppercase tracking-widest hover:bg-[#8A3B1E] transition-colors"
      >
        Перейти в панель
      </Link>
    </div>
  );
}

export default function AdminApp() {
  useEffect(() => {
    document.title = 'MOKA Staff Panel';
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow, noarchive');
  }, []);

  if (!isAllowedAdminHost()) {
    return <HostBlocked />;
  }

  return (
    <ErrorBoundary>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#232521',
            color: '#fff',
            borderRadius: '1rem',
            fontWeight: 'bold',
            fontSize: '14px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
          },
          success: { style: { background: '#10b981' } },
          error: { style: { background: '#ef4444' } },
        }}
      />
      <Suspense fallback={<AdminFallback />}>
        <Routes>
          <Route path="/" element={<Admin />} />
          <Route path="/scan" element={<Admin initialTab="scanner" standaloneScanner />} />
          <Route path="/customer-screen" element={<CustomerScreen />} />
          <Route path="*" element={<AdminNotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
