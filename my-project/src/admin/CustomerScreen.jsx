import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { Armchair, CalendarDays, Clock, Film, Percent } from 'lucide-react';
import { db } from '../shared/firebase';
import { MOKA_PHOTOS } from '../shared/data';
import { formatUAH, getFullDateName } from '../shared/helpers';
import { calculateOrderTotals } from '../shared/pricing';
import SeatMap from '../shared/components/SeatMap';

const MOVIE_QUOTES = [
  { text: 'Хай прибуде з тобою Сила.', movie: 'Зоряні війни' },
  { text: 'Я зроблю йому пропозицію, від якої він не зможе відмовитися.', movie: 'Хрещений батько' },
  { text: 'Hasta la vista, baby.', movie: 'Термінатор 2' },
  { text: 'Той, хто рятує одне життя, рятує весь світ.', movie: 'Список Шиндлера' },
  { text: 'Houston, we have a problem.', movie: 'Аполлон 13' },
  { text: 'Життя — як коробка цукерок. Ніколи не знаєш, що всередині.', movie: 'Форрест Гамп' },
  { text: 'Я король світу!', movie: 'Титанік' },
];

const safeParseScreenData = (raw) => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && !parsed.idle && parsed.movieTitle ? parsed : null;
  } catch {
    return null;
  }
};

export default function CustomerScreen() {
  const [screenData, setScreenData] = useState(() =>
    safeParseScreenData(localStorage.getItem('customer_screen'))
  );
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    document.title = 'MOKA Cinema — Екран клієнта';
  }, []);

  // 1. Мгновенная синхронизация в том же браузере через localStorage
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'customer_screen') {
        setScreenData(safeParseScreenData(e.newValue));
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // 2. Кросс-устройственная синхронизация через Firestore (если экран клиента открыт на отдельном планшете/ТВ)
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'pos_display', 'main'),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data?.idle || !data?.movieTitle) {
          setScreenData(null);
        } else {
          setScreenData(data);
        }
      },
      () => {
        // если правила Firestore не открывают pos_display — спокойно остаёмся на localStorage
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % MOVIE_QUOTES.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // Экран ожидания
  if (!screenData || !screenData.movieTitle) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center p-8 bg-[#232521] overflow-hidden select-none">
        <img
          src={MOKA_PHOTOS.cinemaScreening}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1E1A] via-[#232521]/80 to-[#1C1E1A]/85" />

        <div className="relative z-10 flex flex-col items-center text-center max-w-3xl">
          <div className="w-16 h-16 rounded-2xl bg-[#A34A28]/20 border border-[#A34A28]/40 text-[#DFDACF] flex items-center justify-center mb-6">
            <Film size={32} strokeWidth={1.5} />
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-semibold text-[#F6F2EB] tracking-tight">
            MOKA CINEMA
          </h1>
          <p className="text-base sm:text-lg text-[#DFDACF]/75 font-medium mt-3 mb-14">
            Каса вільна · Оберіть свій сеанс
          </p>

          <div className="min-h-[120px] flex flex-col items-center justify-center px-4">
            <p className="text-xl sm:text-2xl text-[#F6F2EB] font-medium leading-relaxed">
              «{MOVIE_QUOTES[quoteIndex].text}»
            </p>
            <p className="text-sm font-semibold text-[#C59A6D] mt-3">
              — {MOVIE_QUOTES[quoteIndex].movie}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const seats = Array.isArray(screenData.selectedSeats) ? screenData.selectedSeats : [];
  const occupied = Array.isArray(screenData.occupiedSeats) ? screenData.occupiedSeats : [];
  const discountPercent = Number(screenData.appliedDiscount) || 0;
  const { baseAmount, totalAmount } = calculateOrderTotals({
    date: screenData.date ? new Date(screenData.date) : null,
    sessionTime: screenData.session,
    seatCount: seats.length,
    discountPercent,
  });

  const unitPrice = screenData.currentPrice || (seats.length > 0 ? Math.round(baseAmount / seats.length) : 0);

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-8 bg-[#232521] overflow-auto select-none">
      <div className="bg-[#F6F2EB] w-full max-w-5xl rounded-3xl shadow-2xl flex flex-col lg:flex-row overflow-hidden border border-white/15 min-h-[580px]">
        {/* Левая панель: зал */}
        <div className="flex-[3] p-6 sm:p-10 bg-[#EAE5DC]/60 flex flex-col justify-center">
          <SeatMap occupiedSeats={occupied} selectedSeats={seats} readOnly />
        </div>

        {/* Правая панель: чек */}
        <div className="flex-[2] bg-white p-6 sm:p-8 flex flex-col border-t lg:border-t-0 lg:border-l border-[#232521]/10 lg:max-w-[380px]">
          <div className="mb-6">
            <span className="inline-block px-3 py-1 rounded-full bg-[#A34A28] text-white text-xs font-semibold mb-3">
              Оформлення квитка
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#232521] leading-snug">
              {screenData.movieTitle}
            </h2>
            <div className="mt-4 space-y-2 text-sm font-medium text-[#232521]">
              <div className="flex items-center gap-2.5 bg-[#F6F2EB] px-3.5 py-2.5 rounded-xl">
                <CalendarDays size={16} className="text-[#A34A28] shrink-0" />
                <span className="truncate">
                  {screenData.date ? getFullDateName(new Date(screenData.date)) : ''}
                </span>
              </div>
              <div className="flex items-center gap-2.5 bg-[#F6F2EB] px-3.5 py-2.5 rounded-xl">
                <Clock size={16} className="text-[#A34A28] shrink-0" />
                <span className="font-bold tabular-nums">{screenData.session}</span>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-[140px]">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#232521]/10 text-xs">
              <span className="font-semibold text-[#5B5650]">Обрані крісла</span>
              {unitPrice > 0 && (
                <span className="font-semibold text-[#A34A28] tabular-nums">
                  {formatUAH(unitPrice)} / шт.
                </span>
              )}
            </div>

            {seats.length > 0 ? (
              <div className="space-y-2 max-h-[220px] overflow-y-auto overscroll-contain pr-1 custom-scroll">
                {seats.map((seat) => {
                  const [r, c] = seat.split('-');
                  return (
                    <div
                      key={seat}
                      className="flex items-center justify-between bg-[#232521] text-[#F6F2EB] px-4 py-2.5 rounded-xl text-sm"
                    >
                      <span>
                        Ряд {r}, місце {c}
                      </span>
                      <span className="font-semibold tabular-nums">{formatUAH(unitPrice)}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center text-[#5B5650]">
                <Armchair size={34} strokeWidth={1.5} className="mb-2 opacity-35" />
                <p className="text-sm font-medium">Оберіть місця разом із касиром</p>
              </div>
            )}
          </div>

          <div className="pt-5 mt-5 border-t border-[#232521]/10 space-y-2">
            {discountPercent > 0 && (
              <div className="flex items-center justify-between text-sm font-semibold">
                <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                  <Percent size={13} /> Знижка {discountPercent}%
                </span>
                <span className="line-through text-[#5B5650] tabular-nums">
                  {formatUAH(baseAmount)}
                </span>
              </div>
            )}
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-[#5B5650]">До сплати</span>
              <span
                className={`text-4xl font-bold tabular-nums ${
                  discountPercent > 0 ? 'text-emerald-700' : 'text-[#A34A28]'
                }`}
              >
                {formatUAH(totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
