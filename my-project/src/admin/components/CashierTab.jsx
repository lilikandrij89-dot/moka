import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  Armchair,
  Banknote,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  MonitorPlay,
  Printer,
  Ticket,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { db } from '../../shared/firebase';
import {
  formatCompactDate,
  formatUAH,
  getDatesForMovie,
  getFullDateName,
  isSessionPast,
  toSessionDateKey,
} from '../../shared/helpers';
import { calculateOrderTotals } from '../../shared/pricing';
import SeatMap from '../../shared/components/SeatMap';
import ModalShell from '../../shared/components/ModalShell';

const syncCustomerDisplay = async (payload) => {
  try {
    if (!payload) {
      localStorage.removeItem('customer_screen');
    } else {
      localStorage.setItem('customer_screen', JSON.stringify(payload));
    }
  } catch {
    // ignore storage errors
  }

  // Также пробуем синхронизировать через Firestore для отдельного планшета/монитора
  try {
    await setDoc(doc(db, 'pos_display', 'main'), payload || { idle: true, updatedAt: Date.now() });
  } catch {
    // безопасно игнорируем, если правила Firestore ещё не обновлены для pos_display
  }
};

export default function CashierTab({ movies, promos }) {
  const [selectedMovieId, setSelectedMovieId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSession, setSelectedSession] = useState('');
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [receivedCash, setReceivedCash] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [isSelling, setIsSelling] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);

  const activeMovie = useMemo(
    () => movies.find((m) => m.id === selectedMovieId) || null,
    [movies, selectedMovieId]
  );

  const availableDates = useMemo(
    () => (activeMovie ? getDatesForMovie(activeMovie) : []),
    [activeMovie]
  );

  const safeDateStr = selectedDate ? toSessionDateKey(selectedDate) : '';

  const { unitPrice, baseAmount, totalAmount } = calculateOrderTotals({
    date: selectedDate,
    sessionTime: selectedSession,
    seatCount: selectedSeats.length,
    discountPercent: appliedPromo?.discount || 0,
  });

  const cashChange = receivedCash ? Number(receivedCash) - totalAmount : 0;

  // Realtime подписка на занятые места выбранного сеанса
  useEffect(() => {
    if (!activeMovie || !safeDateStr || !selectedSession) {
      return undefined;
    }

    const sessionId = `${activeMovie.id}-${safeDateStr}-${selectedSession.replace(':', '')}`;
    const unsubscribe = onSnapshot(
      doc(db, 'sessions', sessionId),
      (snap) => {
        const booked = snap.exists() ? snap.data().bookedSeats || [] : [];
        setOccupiedSeats(booked);
        setSelectedSeats((prev) => prev.filter((seat) => !booked.includes(seat)));
      },
      (err) => {
        console.error('Cashier seat sync error:', err);
      }
    );

    return () => unsubscribe();
  }, [activeMovie, safeDateStr, selectedSession]);

  // Синхронизация с экраном покупателя (/customer-screen)
  useEffect(() => {
    if (!activeMovie) {
      syncCustomerDisplay(null);
      return undefined;
    }

    syncCustomerDisplay({
      idle: false,
      movieTitle: activeMovie.title,
      date: selectedDate ? selectedDate.getTime() : null,
      session: selectedSession || null,
      occupiedSeats,
      selectedSeats,
      currentPrice: unitPrice,
      appliedDiscount: appliedPromo?.discount || 0,
      updatedAt: Date.now(),
    });

    return undefined;
  }, [
    activeMovie,
    selectedDate,
    selectedSession,
    occupiedSeats,
    selectedSeats,
    unitPrice,
    appliedPromo,
  ]);

  // При размонтировании вкладки Кассы сбрасываем экран покупателя в режим ожидания
  useEffect(() => {
    return () => {
      syncCustomerDisplay(null);
    };
  }, []);

  const handleSelectMovie = (movie) => {
    const dates = getDatesForMovie(movie);
    let nextDate = dates[0] || null;
    const sessions = Array.isArray(movie.sessions) ? movie.sessions : [];
    let nextSession = sessions[0] || '';

    if (nextDate && nextSession && isSessionPast(nextDate, nextSession)) {
      const futureToday = sessions.find((s) => !isSessionPast(nextDate, s));
      if (futureToday) {
        nextSession = futureToday;
      } else if (dates.length > 1) {
        nextDate = dates[1];
        nextSession = sessions[0] || '';
      }
    }

    setSelectedMovieId(movie.id);
    setSelectedDate(nextDate);
    setSelectedSession(nextSession);
    setSelectedSeats([]);
    setReceivedCash('');
    setPromoInput('');
    setAppliedPromo(null);
  };

  const handleDateSelect = (timestampStr) => {
    const newDate = new Date(Number(timestampStr));
    setSelectedDate(newDate);
    setSelectedSeats([]);
    setAppliedPromo(null);
    setPromoInput('');

    if (activeMovie && Array.isArray(activeMovie.sessions)) {
      if (!selectedSession || isSessionPast(newDate, selectedSession)) {
        const firstFuture = activeMovie.sessions.find((s) => !isSessionPast(newDate, s));
        setSelectedSession(firstFuture || activeMovie.sessions[0] || '');
      }
    }
  };

  const handleSessionSelect = (session) => {
    setSelectedSession(session);
    setSelectedSeats([]);
    setAppliedPromo(null);
    setPromoInput('');
  };

  const toggleSeat = (seatId) => {
    if (occupiedSeats.includes(seatId)) return;
    setSelectedSeats((prev) =>
      prev.includes(seatId) ? prev.filter((s) => s !== seatId) : [...prev, seatId]
    );
  };

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo(null);
      return;
    }
    const found = promos.find((p) => p.id === code);
    if (found) {
      setAppliedPromo({ code: found.id, discount: found.discount });
      toast.success(`Знижка -${found.discount}% застосована`);
    } else {
      setAppliedPromo(null);
      toast.error('Промокод не знайдено');
    }
  };

  const handleSale = async () => {
    if (!activeMovie || !safeDateStr || !selectedSession) {
      toast.error('Оберіть фільм, дату та сеанс');
      return;
    }
    if (selectedSeats.length === 0) {
      toast.error('Оберіть хоча б одне місце');
      return;
    }
    if (paymentMethod === 'cash' && receivedCash && cashChange < 0) {
      toast.error('Недостатньо готівки');
      return;
    }

    setIsSelling(true);
    const sessionId = `${activeMovie.id}-${safeDateStr}-${selectedSession.replace(':', '')}`;
    const sessionRef = doc(db, 'sessions', sessionId);
    const newOrderRef = doc(collection(db, 'orders'));

    const seatsToSell = [...selectedSeats];
    const salePayload = {
      customerName: 'Каса (Офлайн)',
      customerPhone: '-',
      movieId: activeMovie.id,
      movieTitle: activeMovie.title,
      sessionDate: safeDateStr,
      sessionTime: selectedSession,
      seats: seatsToSell,
      unitPrice,
      totalPrice: totalAmount,
      promoUsed: appliedPromo ? appliedPromo.code : null,
      paymentMethod,
      source: 'cashier_sale',
      createdAt: serverTimestamp(),
    };

    try {
      await runTransaction(db, async (transaction) => {
        const sessionDoc = await transaction.get(sessionRef);
        const currentBooked = sessionDoc.exists() ? sessionDoc.data().bookedSeats || [] : [];
        const conflicts = seatsToSell.filter((seat) => currentBooked.includes(seat));
        if (conflicts.length > 0) {
          throw new Error(`Місця вже зайняті: ${conflicts.join(', ')}`);
        }

        transaction.set(
          sessionRef,
          { bookedSeats: [...currentBooked, ...seatsToSell] },
          { merge: true }
        );
        transaction.set(newOrderRef, salePayload);
      });

      toast.success('Квитки успішно продано');
      setLastReceipt({
        id: newOrderRef.id.slice(0, 8).toUpperCase(),
        movieTitle: activeMovie.title,
        date: formatCompactDate(safeDateStr),
        session: selectedSession,
        seats: seatsToSell,
        totalAmount,
        promoUsed: appliedPromo?.code || null,
        paymentMethod,
      });

      setSelectedSeats([]);
      setReceivedCash('');
      setPromoInput('');
      setAppliedPromo(null);
    } catch (error) {
      toast.error(error?.message || 'Помилка продажу');
    } finally {
      setIsSelling(false);
    }
  };

  const sessionIsPast = isSessionPast(selectedDate, selectedSession);

  return (
    <>
      <div className="bg-white rounded-3xl border border-[#232521]/8 overflow-hidden flex flex-col lg:flex-row min-h-[620px]">
        {/* Левая колонка: выбор фильма, даты, сеанса */}
        <div className="w-full lg:w-[340px] shrink-0 p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#232521]/8 bg-[#F6F2EB]/60 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#232521] flex items-center gap-2">
              <MonitorPlay size={18} className="text-[#A34A28]" /> Оберіть сеанс
            </h2>
            <a
              href="/customer-screen"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A34A28] hover:underline"
            >
              Екран клієнта <ExternalLink size={12} />
            </a>
          </div>

          <div className="space-y-2.5 max-h-[300px] overflow-y-auto overscroll-contain pr-1 custom-scroll mb-5">
            {movies.map((movie) => {
              const isSelected = activeMovie?.id === movie.id;
              return (
                <button
                  key={movie.id}
                  type="button"
                  onClick={() => handleSelectMovie(movie)}
                  className={`w-full text-left p-2.5 rounded-2xl border transition-colors flex gap-3 items-center cursor-pointer ${
                    isSelected
                      ? 'border-[#A34A28] bg-white shadow-sm'
                      : 'border-transparent bg-white/80 hover:border-[#232521]/20'
                  }`}
                >
                  <img
                    src={movie.image}
                    alt={movie.title}
                    className="w-11 h-16 object-cover rounded-lg shrink-0 bg-[#DFDACF]"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#232521] truncate">
                      {movie.title}
                    </div>
                    <div className="text-xs text-[#5B5650] mt-0.5 truncate">{movie.genre}</div>
                  </div>
                </button>
              );
            })}
            {movies.length === 0 && (
              <p className="text-sm text-[#5B5650] py-6 text-center">
                Немає активних фільмів в афіші
              </p>
            )}
          </div>

          {activeMovie && (
            <div className="space-y-4 pt-4 border-t border-[#232521]/10">
              <div>
                <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">Дата</label>
                {availableDates.length > 0 ? (
                  <select
                    value={selectedDate ? selectedDate.getTime() : ''}
                    onChange={(e) => handleDateSelect(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white border border-[#232521]/15 text-base sm:text-sm font-medium text-[#232521] focus:border-[#A34A28]"
                  >
                    {availableDates.map((d) => (
                      <option key={d.getTime()} value={d.getTime()}>
                        {getFullDateName(d)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-red-600 font-medium">
                    Прокат фільму завершено
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                  Час сеансу
                </label>
                <div className="flex flex-wrap gap-2">
                  {(activeMovie.sessions || []).map((session) => {
                    const past = isSessionPast(selectedDate, session);
                    const isSelected = selectedSession === session;
                    return (
                      <button
                        key={session}
                        type="button"
                        disabled={past}
                        onClick={() => handleSessionSelect(session)}
                        className={`px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors tabular-nums ${
                          past
                            ? 'bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#A34A28] border-[#A34A28] text-white cursor-pointer'
                              : 'bg-white border-[#232521]/15 text-[#232521] hover:border-[#A34A28] cursor-pointer'
                        }`}
                      >
                        {session}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Правая часть: схема зала и кассовый расчёт */}
        <div className="flex-1 p-5 sm:p-8 flex flex-col justify-between">
          {!activeMovie ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-[#5B5650] py-16">
              <Armchair size={40} strokeWidth={1.5} className="mb-3 opacity-30" />
              <p className="font-semibold text-[#232521]">Оберіть фільм зліва</p>
              <p className="text-sm mt-1">
                Схема залу синхронізується з онлайн-продажами у реальному часі
              </p>
            </div>
          ) : (
            <>
              <div className="py-2">
                {sessionIsPast && (
                  <div className="mb-4 text-center">
                    <span className="inline-block px-3.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
                      Обраний сеанс вже минув
                    </span>
                  </div>
                )}

                <SeatMap
                  occupiedSeats={occupiedSeats}
                  selectedSeats={selectedSeats}
                  onToggleSeat={toggleSeat}
                  disabledAll={sessionIsPast}
                  compact
                />
              </div>

              {/* Кассовый блок расчёта */}
              <div className="mt-6 pt-5 border-t border-[#232521]/10 bg-[#F6F2EB]/70 rounded-2xl p-5">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  <div className="space-y-3">
                    <div>
                      <span className="text-xs font-medium text-[#5B5650]">Обрані крісла</span>
                      <div className="font-semibold text-[#232521] mt-0.5 tabular-nums">
                        {selectedSeats.length > 0 ? selectedSeats.join(', ') : '—'}
                      </div>
                      {unitPrice > 0 && (
                        <div className="text-xs text-[#5B5650] mt-0.5 tabular-nums">
                          {selectedSeats.length} шт. × {formatUAH(unitPrice)}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyPromo();
                          }
                        }}
                        placeholder="Промокод"
                        className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-semibold uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="px-4 py-2 rounded-xl bg-[#232521] text-white text-xs font-semibold hover:bg-[#A34A28] transition-colors cursor-pointer"
                      >
                        OK
                      </button>
                    </div>

                    <div className="pt-2 border-t border-[#232521]/10 flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-[#5B5650]">До сплати</span>
                      <div className="flex items-center gap-2 tabular-nums">
                        {appliedPromo && (
                          <span className="text-sm text-[#5B5650] line-through">
                            {formatUAH(baseAmount)}
                          </span>
                        )}
                        <span className="text-2xl font-bold text-[#A34A28]">
                          {formatUAH(totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Способ оплаты и сдача */}
                  <div className="bg-white rounded-xl p-4 border border-[#232521]/8 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cash')}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                          paymentMethod === 'cash'
                            ? 'bg-[#232521] text-white border-[#232521]'
                            : 'bg-[#F6F2EB] text-[#232521] border-transparent'
                        }`}
                      >
                        <Banknote size={14} /> Готівка
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod('card');
                          setReceivedCash('');
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                          paymentMethod === 'card'
                            ? 'bg-[#232521] text-white border-[#232521]'
                            : 'bg-[#F6F2EB] text-[#232521] border-transparent'
                        }`}
                      >
                        <CreditCard size={14} /> Термінал
                      </button>
                    </div>

                    {paymentMethod === 'cash' ? (
                      <>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#5B5650]">Отримано готівки (₴)</span>
                          {totalAmount > 0 && (
                            <button
                              type="button"
                              onClick={() => setReceivedCash(String(totalAmount))}
                              className="inline-flex items-center gap-1 text-[#A34A28] font-semibold hover:underline cursor-pointer"
                            >
                              <CheckCircle2 size={12} /> Без решти
                            </button>
                          )}
                        </div>
                        <input
                          type="number"
                          min="0"
                          value={receivedCash}
                          onChange={(e) => setReceivedCash(e.target.value)}
                          placeholder="0"
                          className="w-full px-3 py-2.5 rounded-xl bg-[#F6F2EB] text-lg font-bold tabular-nums border border-transparent focus:border-[#A34A28]"
                        />
                        <div className="flex items-center justify-between pt-1 text-sm">
                          <span className="text-[#5B5650] font-medium">Решта:</span>
                          <span
                            className={`text-lg font-bold tabular-nums ${
                              cashChange < 0 ? 'text-red-600' : 'text-emerald-700'
                            }`}
                          >
                            {receivedCash ? formatUAH(cashChange) : '0 ₴'}
                          </span>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-[#5B5650] py-4 text-center">
                        Оплата через банківський термінал на суму{' '}
                        <strong className="text-[#232521] tabular-nums">
                          {formatUAH(totalAmount)}
                        </strong>
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSale}
                  disabled={
                    selectedSeats.length === 0 ||
                    isSelling ||
                    sessionIsPast ||
                    (paymentMethod === 'cash' && Boolean(receivedCash) && cashChange < 0)
                  }
                  className="w-full mt-4 py-3.5 rounded-xl bg-[#A34A28] text-white text-sm font-semibold hover:bg-[#8A3B1E] transition-colors disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSelling ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Ticket size={18} />
                  )}
                  Продати квитки
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Модалка печати чека/билета после продажи */}
      <ModalShell
        isOpen={Boolean(lastReceipt)}
        onClose={() => setLastReceipt(null)}
        title="Квиток продано"
        maxWidthClass="max-w-md"
      >
        {lastReceipt && (
          <div className="p-6 space-y-5">
            <div id="printable-ticket" className="bg-white rounded-2xl p-5 border border-[#232521]/10 space-y-3">
              <div className="text-center border-b border-dashed border-[#232521]/20 pb-3">
                <p className="font-display text-lg font-semibold text-[#232521]">MOKA CINEMA</p>
                <p className="text-xs text-[#5B5650]">Чек № {lastReceipt.id}</p>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B5650]">Фільм:</span>
                  <span className="font-semibold text-[#232521] text-right">
                    {lastReceipt.movieTitle}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B5650]">Сеанс:</span>
                  <span className="font-semibold text-[#232521] tabular-nums">
                    {lastReceipt.date} о {lastReceipt.session}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B5650]">Місця:</span>
                  <span className="font-semibold text-[#232521] tabular-nums">
                    {lastReceipt.seats.join(', ')}
                  </span>
                </div>
                {lastReceipt.promoUsed && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#5B5650]">Промокод:</span>
                    <span className="font-semibold text-emerald-700">{lastReceipt.promoUsed}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2 pt-2 border-t border-dashed border-[#232521]/20">
                  <span className="font-semibold text-[#232521]">Сплачено:</span>
                  <span className="font-bold text-[#A34A28] tabular-nums">
                    {formatUAH(lastReceipt.totalAmount)} (
                    {lastReceipt.paymentMethod === 'card' ? 'Картка' : 'Готівка'})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-3 rounded-xl bg-[#232521] text-white text-sm font-semibold hover:bg-[#A34A28] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer size={16} /> Друкувати
              </button>
              <button
                type="button"
                onClick={() => setLastReceipt(null)}
                className="flex-1 py-3 rounded-xl bg-[#DFDACF] text-[#232521] text-sm font-semibold hover:bg-[#d3ccc0] transition-colors cursor-pointer"
              >
                Готово
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </>
  );
}
