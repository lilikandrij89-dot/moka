import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ArrowRight, Clock, Loader2, MapPin, Ticket } from 'lucide-react';
import { CONTACTS, FEATURED_EVENT, isFeaturedEventActive, MOKA_PHOTOS } from './shared/data';
import {
  getTodayHours,
  isComplexOpenNow,
  isMovieActiveOnDate,
  isSessionPast,
  updateCanonicalMeta,
} from './shared/helpers';
import ErrorBoundary from './shared/components/ErrorBoundary';
import UpdatePrompt from './shared/components/UpdatePrompt';
import mokaComplexLogo from './assets/logo-complex-dark.webp';

// Code splitting: публичный сайт содержит только Ресторан и Кинотеатр (код админки полностью вынесен в сборку build:admin)
const Restaurant = lazy(() => import('./restaurant/pages/Restaurant'));
const Cinema = lazy(() => import('./cinema/pages/Cinema'));
const MovieDetail = lazy(() => import('./cinema/pages/MovieDetail'));

function RouteFallback() {
  return (
    <div className="min-h-screen w-full bg-[#232521] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#DFDACF] animate-spin" />
    </div>
  );
}

function RouteEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    updateCanonicalMeta(pathname);
  }, [pathname]);

  return null;
}

function HomeHub() {
  const [isOpenNow, setIsOpenNow] = useState(() => isComplexOpenNow());
  const [todayHours, setTodayHours] = useState(() => getTodayHours());
  const [nextSession, setNextSession] = useState(null);
  const [movieCount, setMovieCount] = useState(5);

  useEffect(() => {
    document.title = 'MOKA — Ресторан та Кінотеатр у Маршинцях';
    const interval = setInterval(() => {
      setIsOpenNow(isComplexOpenNow());
      setTodayHours(getTodayHours());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Лениво подгружаем ближайший сеанс из Firestore, не утяжеляя начальный бандл /
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [{ collection, getDocs }, { db }] = await Promise.all([
          import('firebase/firestore'),
          import('./shared/firebase'),
        ]);
        const snap = await getDocs(collection(db, 'movies'));
        if (!active) return;

        const today = new Date();
        const visible = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((m) => !m.isHidden && isMovieActiveOnDate(m, today));

        if (visible.length > 0) setMovieCount(visible.length);
        const upcoming = [];
        for (const movie of visible) {
          const sessions = Array.isArray(movie.sessions) ? movie.sessions : [];
          for (const time of sessions) {
            if (!isSessionPast(today, time)) {
              upcoming.push({ time, title: movie.title });
            }
          }
        }
        upcoming.sort((a, b) => a.time.localeCompare(b.time));
        if (upcoming.length > 0) {
          setNextSession({ label: 'Найближчий сеанс', ...upcoming[0] });
        } else if (visible.length > 0) {
          const firstSorted = [...visible].sort((a, b) =>
            (a.sessions?.[0] || '').localeCompare(b.sessions?.[0] || '')
          )[0];
          if (firstSorted?.sessions?.[0]) {
            setNextSession({
              label: 'Завтра о',
              time: firstSorted.sessions[0],
              title: firstSorted.title,
            });
          }
        }
      } catch {
        // Если сеть недоступна — оставляем базовый бейдж без ошибок
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="h-[100dvh] w-full flex flex-col font-smooth overflow-hidden bg-[#232521]">
      {/* ВЕРХНЯ СТАТУС-ПАНЕЛЬ КОМПЛЕКСУ — компактна однорядна на мобільному (>=44px) */}
      <header className="relative z-40 shrink-0 bg-[#232521] border-b border-[#DFDACF]/15 px-3 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-2 text-xs text-[#DFDACF] min-h-[48px]">
        <div className="flex items-center gap-x-4 font-semibold min-w-0">
          <span className="inline-flex items-center gap-2 shrink-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isOpenNow
                  ? 'bg-[#D97952] shadow-[0_0_0_3px_rgba(217,121,82,0.25)]'
                  : 'bg-[#DFDACF]/40'
              }`}
              aria-hidden="true"
            />
            <span className="tabular-nums whitespace-nowrap">
              <span className="sm:hidden">
                {isOpenNow ? 'Відкрито' : 'Зачинено'} · {todayHours.label}
              </span>
              <span className="hidden sm:inline">
                {isOpenNow
                  ? `Відкрито сьогодні ${todayHours.label}${todayHours.isHoliday ? ' (святковий графік)' : ''}`
                  : `Зачинено · ${todayHours.label}${todayHours.isHoliday ? ' (святковий графік)' : ''}`}
              </span>
            </span>
          </span>
          <span className="hidden lg:inline-flex items-center gap-1.5 text-[#DFDACF]/75 whitespace-nowrap">
            <MapPin size={13} className="text-[#D97952]" />
            с. Маршинці, ТРЦ «Mary-Gio»
          </span>
        </div>

        <Link
          to="/cinema"
          className="tactile shrink-0 min-h-[44px] inline-flex items-center gap-1.5 bg-[#A34A28] hover:bg-[#8A3B1E] text-white px-3.5 sm:px-4 py-2 rounded-full font-extrabold text-[11px] sm:text-xs tabular-nums shadow-sm"
        >
          <Ticket size={13} className="shrink-0" />
          <span className="sm:hidden">
            {nextSession ? `Сеанс ${nextSession.time} →` : 'Афіша · від 120 ₴'}
          </span>
          <span className="hidden sm:inline truncate max-w-[340px] lg:max-w-none">
            {nextSession
              ? `${nextSession.label}: ${nextSession.time} · ${nextSession.title}`
              : `Афіша сьогодні · ${movieCount} прем’єр від 120 ₴`}
          </span>
        </Link>
      </header>

      {/* АНОНС НАЙБЛИЖЧОЇ ПОДІЇ (автоматично приховується після 2 січня) */}
      {isFeaturedEventActive() && (
        <Link
          to="/restaurant#events"
          className="relative z-30 shrink-0 bg-[#A34A28] hover:bg-[#8A3B1E] text-white px-3 sm:px-6 py-2 flex items-center justify-center gap-2 text-[11px] sm:text-xs font-bold transition-colors border-b border-white/15"
        >
          <span className="inline-block px-2 py-0.5 rounded-full bg-white/18 font-extrabold whitespace-nowrap tabular-nums">
            {FEATURED_EVENT.shortDate}
          </span>
          <span className="truncate">
            <strong className="font-extrabold">«{FEATURED_EVENT.title}»</strong>
            <span className="hidden sm:inline"> — {FEATURED_EVENT.subtitle.toLowerCase()}, жива музика, вхід вільний</span>
          </span>
          <ArrowRight size={14} className="shrink-0" />
        </Link>
      )}

      {/* ГОЛОВНИЙ SPLIT-SCREEN — точний 100dvh без вертикального вильоту */}
      <main className="hub-split-wrap relative flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* ЦЕНТРАЛЬНИЙ ГРАФІЧНИЙ ЛОГОТИП MOKA COMPLEX */}
        <div className="absolute top-1/2 md:top-[24%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none flex flex-col items-center">
          <div className="relative bg-[#232521]/88 backdrop-blur-xl px-4 py-2 sm:px-5 sm:py-3 md:px-7 md:py-4 rounded-full shadow-[0_14px_36px_rgba(0,0,0,0.42)] border border-[#DFDACF]/25 flex flex-col items-center justify-center">
            <h1 className="sr-only">MOKA — Ресторан та Кінотеатр у Маршинцях</h1>
            <img
              src={mokaComplexLogo}
              alt="MOKA Complex — food & movies"
              width={900}
              height={322}
              className="h-8 sm:h-11 md:h-14 w-auto object-contain select-none"
            />
          </div>
        </div>

        {/* ЛІВА / ВЕРХНЯ ПОЛОВИНА — РЕСТОРАН */}
        <Link
          to="/restaurant"
          className="hub-split-pane relative flex-1 min-h-0 flex items-center md:items-end justify-start group overflow-hidden cursor-pointer border-b md:border-b-0 md:border-r border-[#232521]/15"
        >
          <div
            className="hub-split-bg absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${MOKA_PHOTOS.openKitchen}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#DFDACF]/48 via-[#DFDACF]/84 to-[#DFDACF]/96 transition-opacity duration-500" />

          <div className="relative z-10 w-full max-w-lg px-5 sm:px-10 lg:px-14 pt-3 pb-10 md:pt-28 md:pb-12 text-left">
            <span className="block text-2xl sm:text-4xl lg:text-5xl text-[#A34A28] font-handwritten leading-none mb-0.5">
              Смакуй
            </span>
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#232521] tracking-[-0.03em] leading-[1.02] mb-2 md:mb-3">
              Ресторан
            </h2>
            <p className="text-xs sm:text-base text-[#232521]/84 max-w-[36ch] mb-3 md:mb-4 leading-snug sm:leading-relaxed font-medium">
              Відкрита кухня з піччю на дровах, авторський бар та дитяча кімната з нянею.
            </p>
            <div className="hidden sm:flex flex-wrap gap-2 mb-5">
              <span className="px-3 py-1 rounded-full bg-[#232521]/10 text-[#232521] text-xs font-bold">
                Піч на дровах
              </span>
              <span className="px-3 py-1 rounded-full bg-[#232521]/10 text-[#232521] text-xs font-bold">
                Дитяча з PS5 та нянею
              </span>
            </div>
            <span className="tactile btn-shine min-h-[44px] inline-flex items-center gap-2 bg-[#232521] text-[#DFDACF] px-5 py-2.5 md:px-7 md:py-3.5 rounded-full text-xs sm:text-sm font-extrabold tracking-wide shadow-lg group-hover:bg-[#A34A28] group-hover:text-white">
              Меню та бронювання <ArrowRight size={16} />
            </span>
          </div>
        </Link>

        {/* ПРАВА / НИЖНЯ ПОЛОВИНА — КІНОТЕАТР */}
        <Link
          to="/cinema"
          className="hub-split-pane relative flex-1 min-h-0 flex items-center md:items-end justify-start md:justify-end group overflow-hidden cursor-pointer"
        >
          <div
            className="hub-split-bg absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${MOKA_PHOTOS.cinemaScreening}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#232521]/48 via-[#232521]/84 to-[#232521]/96 transition-opacity duration-500" />

          <div className="relative z-10 w-full max-w-lg px-5 sm:px-10 lg:px-14 pt-10 pb-4 md:pt-28 md:pb-12 text-left md:text-right">
            <span className="block text-2xl sm:text-4xl lg:text-5xl text-[#D97952] font-handwritten leading-none mb-0.5">
              Дивись
            </span>
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#DFDACF] tracking-[-0.03em] leading-[1.02] mb-2 md:mb-3">
              Кінотеатр
            </h2>
            <p className="text-xs sm:text-base text-[#DFDACF]/84 max-w-[36ch] md:ml-auto mb-3 md:mb-4 leading-snug sm:leading-relaxed font-medium">
              Камерний зал на 30 крісел, прем’єри у 2D/3D та онлайн-вибір місць за 30 секунд.
            </p>
            <div className="hidden sm:flex flex-wrap gap-2 md:justify-end mb-5 tabular-nums">
              <span className="px-3 py-1 rounded-full bg-[#DFDACF]/14 text-[#DFDACF] text-xs font-bold inline-flex items-center gap-1.5">
                <Clock size={12} className="text-[#D97952]" /> 30 крісел
              </span>
              <span className="px-3 py-1 rounded-full bg-[#DFDACF]/14 text-[#DFDACF] text-xs font-bold">
                {movieCount} прем’єр · від 120 ₴
              </span>
            </div>
            <span className="tactile btn-shine min-h-[44px] inline-flex items-center gap-2 bg-[#DFDACF] text-[#232521] px-5 py-2.5 md:px-7 md:py-3.5 rounded-full text-xs sm:text-sm font-extrabold tracking-wide shadow-lg group-hover:bg-[#A34A28] group-hover:text-white">
              Афіша та квитки <ArrowRight size={16} />
            </span>
          </div>
        </Link>
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <div className="min-h-screen bg-[#DFDACF] text-[#232521] flex flex-col items-center justify-center p-6 text-center font-smooth">
      <p className="text-sm font-extrabold uppercase tracking-widest text-[#A34A28] mb-2">404</p>
      <h1 className="text-4xl font-extrabold tracking-tight mb-4">Сторінку не знайдено</h1>
      <p className="text-base text-[#232521]/75 max-w-md mb-8">
        Оберіть потрібний розділ комплексу MOKA або зателефонуйте нам:{' '}
        <a href={CONTACTS.restaurantPhoneHref} className="text-[#A34A28] font-bold underline">
          {CONTACTS.restaurantPhoneDisplay}
        </a>
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="tactile px-7 py-3.5 rounded-full bg-[#232521] text-[#DFDACF] text-xs font-extrabold uppercase tracking-wider hover:bg-[#A34A28] hover:text-white"
        >
          На головну
        </Link>
        <Link
          to="/restaurant"
          className="tactile px-7 py-3.5 rounded-full bg-white text-[#232521] text-xs font-extrabold uppercase tracking-wider hover:bg-[#A34A28] hover:text-white"
        >
          Ресторан
        </Link>
        <Link
          to="/cinema"
          className="tactile px-7 py-3.5 rounded-full bg-white text-[#232521] text-xs font-extrabold uppercase tracking-wider hover:bg-[#A34A28] hover:text-white"
        >
          Кінотеатр
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RouteEffects />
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
          <Route path="/cinema/film/:movieId" element={<MovieDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <UpdatePrompt />
    </ErrorBoundary>
  );
}
