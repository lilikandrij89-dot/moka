import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ArrowRight, Loader2 } from 'lucide-react';
import { CONTACTS, MOKA_PHOTOS } from './shared/data';
import mokaComplexLogo from './assets/logo-complex-dark.webp';

// Code splitting: публичный сайт содержит только Ресторан и Кинотеатр (код админки полностью вынесен в сборку build:admin)
const Restaurant = lazy(() => import('./restaurant/pages/Restaurant'));
const Cinema = lazy(() => import('./cinema/pages/Cinema'));

function RouteFallback() {
  return (
    <div className="min-h-screen w-full bg-[#232521] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#DFDACF] animate-spin" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

function HomeHub() {
  useEffect(() => {
    document.title = 'MOKA — Ресторан та Кінотеатр у Маршинцях';
  }, []);

  return (
    <div className="h-[100dvh] w-full flex flex-col md:flex-row font-smooth overflow-hidden relative bg-[#232521]">
      {/* ЦЕНТРАЛЬНИЙ ЛОГОТИП */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none flex flex-col items-center">
        <div className="absolute inset-0 bg-[#A34A28] blur-[40px] rounded-full opacity-35 scale-150" />
        <div className="relative bg-[#232521]/82 md:bg-[#232521]/70 backdrop-blur-xl px-5 py-3 md:px-6 md:py-3.5 lg:px-7 lg:py-4 rounded-full shadow-[0_0_40px_rgba(0,0,0,0.45)] border border-white/20 flex flex-col items-center justify-center">
          <h1 className="sr-only">MOKA — Ресторан та Кінотеатр у Маршинцях</h1>
          <img
            src={mokaComplexLogo}
            alt="MOKA Complex — food & movies"
            width={900}
            height={322}
            className="h-10 sm:h-11 md:h-12 lg:h-14 w-auto object-contain select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
          />
        </div>
      </div>

      {/* РЕСТОРАН */}
      <Link
        to="/restaurant"
        className="relative flex-1 h-[50dvh] md:h-full flex items-center justify-center group overflow-hidden cursor-pointer"
      >
        <div
          className="absolute inset-0 bg-cover bg-center bg-breathe"
          style={{
            backgroundImage: `url("${MOKA_PHOTOS.hall}")`,
            transformOrigin: 'center',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#DFDACF]/90 to-[#DFDACF]/72 md:group-hover:bg-[#DFDACF]/60 transition-colors duration-700" />

        <div className="relative z-10 flex flex-col items-center text-center transform transition-transform duration-500 md:group-hover:scale-105 pb-12 md:pb-0 px-6 md:pr-28 lg:pr-32 xl:pr-36 w-full">
          <span className="text-3xl md:text-5xl text-[#A34A28] font-handwritten mb-1 md:mb-2 drop-shadow-sm">
            Смакуй
          </span>
          <h2 className="text-4xl sm:text-5xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-black text-[#232521] tracking-widest uppercase mb-4 md:mb-6 drop-shadow-lg">
            Ресторан
          </h2>
          <span className="btn-shine inline-flex items-center gap-2 bg-[#232521] text-[#DFDACF] px-6 py-3.5 md:px-8 md:py-4 rounded-full text-xs md:text-sm uppercase tracking-widest font-black shadow-xl md:group-hover:bg-[#A34A28] md:group-hover:text-white transition-colors">
            Меню та Бронь <ArrowRight size={18} />
          </span>
        </div>
      </Link>

      {/* КІНОТЕАТР (контрастний #D97952 на темному фоні — 5.44:1 AA) */}
      <Link
        to="/cinema"
        className="relative flex-1 h-[50dvh] md:h-full flex items-center justify-center group overflow-hidden cursor-pointer"
      >
        <div
          className="absolute inset-0 bg-cover bg-center bg-breathe"
          style={{
            backgroundImage: `url("${MOKA_PHOTOS.cinemaScreening}")`,
            transformOrigin: 'center',
            animationDelay: '-12s',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b18]/92 to-[#232521]/68 md:group-hover:bg-[#232521]/55 transition-colors duration-700" />

        <div className="relative z-10 flex flex-col items-center text-center transform transition-transform duration-500 md:group-hover:scale-105 pt-12 md:pt-0 px-6 md:pl-28 lg:pl-32 xl:pl-36 w-full">
          <span className="text-3xl md:text-5xl text-[#D97952] font-handwritten mb-1 md:mb-2 drop-shadow-sm">
            Дивись
          </span>
          <h2 className="text-4xl sm:text-5xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-black text-[#DFDACF] tracking-widest uppercase mb-4 md:mb-6 drop-shadow-2xl">
            Кінотеатр
          </h2>
          <span className="btn-shine inline-flex items-center gap-2 bg-[#DFDACF] text-[#232521] px-6 py-3.5 md:px-8 md:py-4 rounded-full text-xs md:text-sm uppercase tracking-widest font-black shadow-xl md:group-hover:bg-[#A34A28] md:group-hover:text-white transition-colors border-2 border-transparent">
            Афіша та Квитки <ArrowRight size={18} />
          </span>
        </div>
      </Link>
    </div>
  );
}

function NotFound() {
  return (
    <div className="min-h-screen bg-[#DFDACF] text-[#232521] flex flex-col items-center justify-center p-6 text-center font-smooth">
      <p className="text-sm font-black uppercase tracking-widest text-[#A34A28] mb-2">404</p>
      <h1 className="text-4xl font-black uppercase tracking-widest mb-4">Сторінку не знайдено</h1>
      <p className="text-base text-[#232521]/75 max-w-md mb-8">
        Оберіть потрібний розділ комплексу MOKA або зателефонуйте нам:{' '}
        <a href={CONTACTS.restaurantPhoneHref} className="text-[#A34A28] font-bold underline">
          {CONTACTS.restaurantPhoneDisplay}
        </a>
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="px-7 py-3.5 rounded-full bg-[#232521] text-[#DFDACF] text-xs font-black uppercase tracking-widest hover:bg-[#A34A28] hover:text-white transition-colors"
        >
          На головну
        </Link>
        <Link
          to="/restaurant"
          className="px-7 py-3.5 rounded-full bg-white text-[#232521] text-xs font-black uppercase tracking-widest hover:bg-[#A34A28] hover:text-white transition-colors"
        >
          Ресторан
        </Link>
        <Link
          to="/cinema"
          className="px-7 py-3.5 rounded-full bg-white text-[#232521] text-xs font-black uppercase tracking-widest hover:bg-[#A34A28] hover:text-white transition-colors"
        >
          Кінотеатр
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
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
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<HomeHub />} />
          <Route path="/restaurant" element={<Restaurant />} />
          <Route path="/cinema" element={<Cinema />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}
