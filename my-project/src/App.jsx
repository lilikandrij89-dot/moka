import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ArrowRight, Clock, Loader2, MapPin, Ticket } from 'lucide-react';
import { CONTACTS, MOKA_PHOTOS } from './shared/data';
import { isComplexOpenNow, isSessionPast } from './shared/helpers';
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
  const [isOpenNow, setIsOpenNow] = useState(() => isComplexOpenNow());
  const [nextSession, setNextSession] = useState(null);
  const [movieCount, setMovieCount] = useState(5);

  useEffect(() => {
    document.title = 'MOKA — Ресторан та Кінотеатр у Маршинцях';
    const interval = setInterval(() => setIsOpenNow(isComplexOpenNow()), 60000);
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

        const visible = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((m) => !m.isHidden);

        if (visible.length > 0) setMovieCount(visible.length);

        const today = new Date();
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
    <div className="min-h-[100dvh] md:h-[100dvh] w-full flex flex-col font-smooth overflow-x-hidden md:overflow-hidden bg-[#232521]">
      {/* ВЕРХНЯ СТАТУС-ПАНЕЛЬ КОМПЛЕКСУ (строго #232521 + #DFDACF + #A34A28/#D97952) */}
      <header className="relative z-40 bg-[#232521] border-b border-[#DFDACF]/15 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#DFDACF]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold">
          <span className="inline-flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isOpenNow
                  ? 'bg-[#D97952] shadow-[0_0_0_3px_rgba(217,121,82,0.25)]'
                  : 'bg-[#DFDACF]/40'
              }`}
              aria-hidden="true"
            />
            <span className="tabular-nums">
              {isOpenNow ? `Відкрито сьогодні ${CONTACTS.hours}` : `Зачинено · ${CONTACTS.hours}`}
            </span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[#DFDACF]/75">
            <MapPin size={13} className="text-[#D97952]" />
            с. Маршинці, ТРЦ «Mary-Gio»
          </span>
        </div>

        <Link
          to="/cinema"
          className="tactile inline-flex items-center gap-2 bg-[#A34A28] hover:bg-[#8A3B1E] text-white px-3.5 py-1.5 rounded-full font-bold text-[11px] sm:text-xs tabular-nums shadow-sm"
        >
          <Ticket size={13} />
          <span className="truncate max-w-[230px] sm:max-w-none">
            {nextSession
              ? `${nextSession.label}: ${nextSession.time} · ${nextSession.title}`
              : `Афіша сьогодні · ${movieCount} прем’єр від 120 ₴`}
          </span>
        </Link>
      </header>

      {/* ГОЛОВНИЙ SPLIT-SCREEN */}
      <main className="hub-split-wrap relative flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* ЦЕНТРАЛЬНИЙ ГРАФІЧНИЙ ЛОГОТИП MOKA COMPLEX */}
        <div className="absolute top-1/2 md:top-[24%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none flex flex-col items-center">
          <div className="relative bg-[#232521]/86 backdrop-blur-xl px-5 py-3 md:px-7 md:py-4 rounded-full shadow-[0_18px_42px_rgba(0,0,0,0.42)] border border-[#DFDACF]/25 flex flex-col items-center justify-center">
            <h1 className="sr-only">MOKA — Ресторан та Кінотеатр у Маршинцях</h1>
            <img
              src={mokaComplexLogo}
              alt="MOKA Complex — food & movies"
              width={900}
              height={322}
              className="h-9 sm:h-11 md:h-14 w-auto object-contain select-none"
            />
          </div>
        </div>

        {/* ЛІВА ПОЛОВИНА — РЕСТОРАН (строго #DFDACF + #232521 + #A34A28) */}
        <Link
          to="/restaurant"
          className="hub-split-pane relative flex-1 min-h-[47dvh] md:min-h-0 flex items-end justify-start group overflow-hidden cursor-pointer border-b md:border-b-0 md:border-r border-[#232521]/15"
        >
          <div
            className="hub-split-bg absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${MOKA_PHOTOS.openKitchen}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#DFDACF]/42 via-[#DFDACF]/82 to-[#DFDACF]/96 transition-opacity duration-500" />

          <div className="relative z-10 w-full max-w-lg px-6 sm:px-10 lg:px-14 pb-12 md:pb-12 pt-10 md:pt-28 text-left">
            <span className="block text-3xl sm:text-4xl lg:text-5xl text-[#A34A28] font-handwritten leading-none mb-1">
              Смакуй
            </span>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#232521] tracking-[-0.03em] leading-[1.02] mb-3">
              Ресторан
            </h2>
            <p className="text-sm sm:text-base text-[#232521]/82 max-w-[38ch] mb-4 leading-relaxed font-medium">
              Відкрита кухня з піччю на дровах, авторські коктейлі та простора дитяча кімната з нянею.
            </p>
            <div className="flex flex-wrap gap-2 mb-5">
              <span className="px-3 py-1 rounded-full bg-[#232521]/10 text-[#232521] text-xs font-bold">
                Піч на дровах
              </span>
              <span className="px-3 py-1 rounded-full bg-[#232521]/10 text-[#232521] text-xs font-bold">
                Дитяча з PS5 та нянею
              </span>
            </div>
            <span className="tactile btn-shine inline-flex items-center gap-2.5 bg-[#232521] text-[#DFDACF] px-6 py-3.5 md:px-7 md:py-3.5 rounded-full text-xs sm:text-sm font-extrabold tracking-wide shadow-lg group-hover:bg-[#A34A28] group-hover:text-white">
              Меню та бронювання <ArrowRight size={17} />
            </span>
          </div>
        </Link>

        {/* ПРАВА ПОЛОВИНА — КІНОТЕАТР (строго #232521 + #DFDACF + #D97952) */}
        <Link
          to="/cinema"
          className="hub-split-pane relative flex-1 min-h-[47dvh] md:min-h-0 flex items-end justify-start md:justify-end group overflow-hidden cursor-pointer"
        >
          <div
            className="hub-split-bg absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${MOKA_PHOTOS.cinemaScreening}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#232521]/45 via-[#232521]/82 to-[#232521]/96 transition-opacity duration-500" />

          <div className="relative z-10 w-full max-w-lg px-6 sm:px-10 lg:px-14 pb-10 md:pb-12 pt-14 md:pt-28 text-left md:text-right">
            <span className="block text-3xl sm:text-4xl lg:text-5xl text-[#D97952] font-handwritten leading-none mb-1">
              Дивись
            </span>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#DFDACF] tracking-[-0.03em] leading-[1.02] mb-3">
              Кінотеатр
            </h2>
            <p className="text-sm sm:text-base text-[#DFDACF]/82 max-w-[38ch] md:ml-auto mb-4 leading-relaxed font-medium">
              Камерний зал на 30 преміальних крісел, актуальні прем’єри у 2D/3D та онлайн-вибір місць за 30 секунд.
            </p>
            <div className="flex flex-wrap gap-2 md:justify-end mb-5 tabular-nums">
              <span className="px-3 py-1 rounded-full bg-[#DFDACF]/14 text-[#DFDACF] text-xs font-bold inline-flex items-center gap-1.5">
                <Clock size={12} className="text-[#D97952]" /> 30 крісел
              </span>
              <span className="px-3 py-1 rounded-full bg-[#DFDACF]/14 text-[#DFDACF] text-xs font-bold">
                {movieCount} прем’єр · від 120 ₴
              </span>
            </div>
            <span className="tactile btn-shine inline-flex items-center gap-2.5 bg-[#DFDACF] text-[#232521] px-6 py-3.5 md:px-7 md:py-3.5 rounded-full text-xs sm:text-sm font-extrabold tracking-wide shadow-lg group-hover:bg-[#A34A28] group-hover:text-white">
              Афіша та квитки <ArrowRight size={17} />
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
