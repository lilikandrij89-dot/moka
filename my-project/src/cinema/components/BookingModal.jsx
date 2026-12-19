import { useContext, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Percent,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BookingContext } from '../BookingContext';
import { db, functions, USE_SERVER_BOOKING } from '../../shared/firebase';
import { formatUAH, getFullDateName, isSessionPast } from '../../shared/helpers';
import { calculateOrderTotals, HALL_CONFIG } from '../../shared/pricing';
import ModalShell from '../../shared/components/ModalShell';
import PrivacyModal from '../../shared/components/PrivacyModal';
import SeatMap from '../../shared/components/SeatMap';
import DateSelector from './DateSelector';

export default function BookingModal() {
  const {
    movies,
    bookingModal,
    setBookingModal,
    checkoutStep,
    closeModal,
    handleMovieClick,
    selectSession,
    availableDates,
    selectedDate,
    handleDateChange,
    occupiedSeats,
    selectedSeats,
    toggleSeat,
    changeStep,
    formData,
    setFormData,
    handlePhoneChange,
    phoneError,
    bookingError,
    isProcessing,
    handlePaymentSubmit,
    appliedPromo,
    setAppliedPromo,
  } = useContext(BookingContext);

  const [isAgreed, setIsAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [isPromoChecking, setIsPromoChecking] = useState(false);

  const discountPercent = appliedPromo?.discount || 0;
  const { unitPrice, baseAmount, totalAmount } = calculateOrderTotals({
    date: selectedDate,
    sessionTime: bookingModal.session,
    seatCount: selectedSeats.length,
    discountPercent,
  });

  const handleClose = () => {
    setIsAgreed(false);
    setAgreeError(false);
    setIsPrivacyOpen(false);
    setPromoInput('');
    setAppliedPromo(null);
    closeModal();
  };

  // Точечная проверка промокода по ID (без скачивания всей коллекции promos!)
  const checkPromoCode = async () => {
    const codeToCheck = promoInput.trim().toUpperCase();
    if (!codeToCheck) {
      setAppliedPromo(null);
      return;
    }

    setIsPromoChecking(true);
    try {
      if (USE_SERVER_BOOKING) {
        const validatePromo = httpsCallable(functions, 'validatePromoCode');
        const { data } = await validatePromo({ code: codeToCheck });
        if (data?.valid && Number(data.discount) > 0) {
          setAppliedPromo({ code: data.code || codeToCheck, discount: Number(data.discount) });
          toast.success(`Знижка −${data.discount}% застосована`);
        } else {
          setAppliedPromo(null);
          toast.error('Невірний або неактивний промокод');
        }
      } else {
        const promoSnap = await getDoc(doc(db, 'promos', codeToCheck));
        if (promoSnap.exists() && Number(promoSnap.data()?.discount) > 0) {
          const discount = Number(promoSnap.data().discount);
          setAppliedPromo({ code: codeToCheck, discount });
          toast.success(`Знижка −${discount}% застосована`);
        } else {
          setAppliedPromo(null);
          toast.error('Невірний або неактивний промокод');
        }
      }
    } catch (err) {
      toast.error(err?.message || 'Помилка перевірки промокоду');
    } finally {
      setIsPromoChecking(false);
    }
  };

  const onFormSubmit = (e) => {
    e.preventDefault();
    if (!isAgreed) {
      setAgreeError(true);
      return;
    }
    setAgreeError(false);
    if (!isProcessing) {
      handlePaymentSubmit(e);
    }
  };

  const sessionIsPast = isSessionPast(selectedDate, bookingModal.session);

  return (
    <>
      <ModalShell
        isOpen={bookingModal.isOpen}
        onClose={handleClose}
        title={bookingModal.movie ? `Бронювання: ${bookingModal.movie.title}` : 'Оберіть фільм'}
        maxWidthClass={checkoutStep === 2 ? 'max-w-xl' : 'max-w-5xl'}
        panelClassName="!bg-[#DFDACF] !rounded-[2.5rem] !border-4 !border-white/50"
      >
        {bookingError && (
          <div className="bg-red-600 text-white px-5 py-3 text-xs sm:text-sm font-semibold text-center">
            {bookingError}
          </div>
        )}

        {/* КРОК -1: Вибір фільму */}
        {checkoutStep === -1 && (
          <div className="p-6 sm:p-10 max-h-[85vh] overflow-y-auto overscroll-contain custom-scroll animate-fade-in-up">
            <div className="mb-6 pr-10">
              <p className="font-handwritten text-2xl text-[#A34A28]">MOKA Cinema</p>
              <h3 className="font-display text-2xl font-semibold text-[#1C1E1A]">
                Оберіть фільм та сеанс
              </h3>
            </div>

            {movies.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {movies.map((movie) => (
                  <div
                    key={movie.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Обрати фільм ${movie.title}`}
                    onClick={() => handleMovieClick(movie)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleMovieClick(movie);
                      }
                    }}
                    className="bg-white p-4 rounded-2xl border border-[#232521]/10 hover:border-[#A34A28] transition-colors flex gap-4 items-center cursor-pointer"
                  >
                    <img
                      src={movie.image}
                      alt={movie.title}
                      className="w-20 h-28 object-cover rounded-xl shrink-0 bg-[#DFDACF]"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-display text-base font-semibold text-[#1C1E1A] leading-snug">
                        {movie.title}
                      </h4>
                      <p className="text-xs text-[#5B5650] mt-1 mb-3">{movie.genre}</p>
                      <div className="flex flex-wrap gap-2">
                        {(movie.sessions || []).map((session) => (
                          <button
                            key={session}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              selectSession(movie, session);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#232521] text-[#F6F2EB] hover:bg-[#A34A28] text-xs font-semibold tabular-nums inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Clock size={12} /> {session}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-sm text-[#5B5650]">
                Наразі в афіші немає активних сеансів.
              </div>
            )}
          </div>
        )}

        {/* КРОКИ 0 і 1: Вибір місць та оформлення */}
        {(checkoutStep === 0 || checkoutStep === 1) && bookingModal.movie && (
          <div className="flex flex-col lg:flex-row max-h-[88vh] overflow-y-auto overscroll-contain lg:overflow-hidden">
            {/* Ліва частина */}
            <div className="flex-[3] p-5 sm:p-8 bg-[#EAE5DC]/65 lg:overflow-y-auto overscroll-contain custom-scroll flex flex-col justify-center">
              {checkoutStep === 0 ? (
                <div className="space-y-5 pt-6 lg:pt-0 animate-fade-in-up">
                  <DateSelector
                    availableDates={availableDates}
                    selectedDate={selectedDate}
                    handleDateChange={handleDateChange}
                    movie={bookingModal.movie}
                  />

                  <div className="flex justify-center flex-wrap gap-2">
                    {(bookingModal.movie.sessions || []).map((session) => {
                      const isPassed = isSessionPast(selectedDate, session);
                      const isSelected = bookingModal.session === session;
                      return (
                        <button
                          key={session}
                          type="button"
                          disabled={isPassed}
                          onClick={() =>
                            setBookingModal((prev) => ({ ...prev, session }))
                          }
                          className={`px-4 py-2 rounded-xl text-sm font-semibold tabular-nums border inline-flex items-center gap-1.5 transition-colors ${
                            isPassed
                              ? 'bg-white/40 border-transparent text-[#5B5650]/45 cursor-not-allowed'
                              : isSelected
                                ? 'bg-[#A34A28] border-[#A34A28] text-white cursor-pointer'
                                : 'bg-white border-[#232521]/10 text-[#232521] hover:border-[#A34A28] cursor-pointer'
                          }`}
                        >
                          <Clock size={14} /> {session}
                        </button>
                      );
                    })}
                  </div>

                  {sessionIsPast && (
                    <div className="text-center">
                      <span className="inline-block px-3.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
                        Цей сеанс вже минув
                      </span>
                    </div>
                  )}

                  <SeatMap
                    occupiedSeats={occupiedSeats}
                    selectedSeats={selectedSeats}
                    onToggleSeat={toggleSeat}
                    disabledAll={sessionIsPast}
                  />
                  <p className="text-center text-xs text-[#5B5650]">
                    Максимум {HALL_CONFIG.maxOnlineSeats} місць в одній онлайн-броні
                  </p>
                </div>
              ) : (
                <div className="max-w-md mx-auto w-full py-4 space-y-5 animate-fade-in-up">
                  <button
                    type="button"
                    onClick={() => changeStep(0)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#232521]/10 text-xs font-semibold text-[#232521] hover:border-[#A34A28] hover:text-[#A34A28] transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={14} /> Назад до вибору місць
                  </button>

                  <div>
                    <p className="font-handwritten text-2xl text-[#A34A28]">Крок 2 з 2</p>
                    <h3 className="font-display text-2xl font-semibold text-[#1C1E1A]">
                      Дані для бронювання
                    </h3>
                    <p className="text-sm text-[#5B5650] mt-1">
                      Місця закріпляться за вами одразу. Оплата здійснюється на касі перед сеансом.
                    </p>
                  </div>

                  <form id="cinema-checkout-form" onSubmit={onFormSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="cinema-name" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                        Ім’я та прізвище
                      </label>
                      <input
                        id="cinema-name"
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Наприклад, Іван Петренко"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                      />
                    </div>

                    <div>
                      <label htmlFor="cinema-phone" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                        Телефон
                      </label>
                      <input
                        id="cinema-phone"
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={handlePhoneChange}
                        placeholder="+380950000000"
                        className={`w-full px-4 py-3 rounded-xl bg-white border text-base sm:text-sm font-medium tabular-nums ${
                          phoneError
                            ? 'border-red-500'
                            : 'border-[#232521]/15 focus:border-[#A34A28]'
                        }`}
                      />
                      {phoneError && (
                        <p className="mt-1 text-xs font-medium text-red-600">{phoneError}</p>
                      )}
                    </div>

                    <div
                      className={`rounded-xl p-2.5 transition-colors ${
                        agreeError ? 'bg-red-50 border border-red-300' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          id="privacy-cinema"
                          checked={isAgreed}
                          onChange={(e) => {
                            setIsAgreed(e.target.checked);
                            if (e.target.checked) setAgreeError(false);
                          }}
                          className="w-4 h-4 mt-0.5 rounded accent-[#A34A28] cursor-pointer"
                        />
                        <label htmlFor="privacy-cinema" className="text-xs text-[#5B5650] leading-relaxed">
                          Я погоджуюсь із{' '}
                          <button
                            type="button"
                            onClick={() => setIsPrivacyOpen(true)}
                            className="text-[#232521] underline hover:text-[#A34A28] font-medium cursor-pointer"
                          >
                            політикою обробки даних
                          </button>
                        </label>
                      </div>
                      {agreeError && (
                        <p className="mt-1.5 pl-6 text-xs font-semibold text-red-700">
                          Поставте галочку, щоб підтвердити згоду з обробкою даних
                        </p>
                      )}
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Права колонка: чек замовлення */}
            <aside className="flex-[2] bg-white p-6 sm:p-8 flex flex-col border-t lg:border-t-0 lg:border-l border-[#232521]/10 lg:max-w-[380px]">
              <div className="mb-5 pr-8">
                <span className="inline-block px-3 py-1 rounded-full bg-[#A34A28]/10 text-[#A34A28] text-xs font-semibold mb-2">
                  Ваше бронювання
                </span>
                <h4 className="font-display text-lg sm:text-xl font-semibold text-[#1C1E1A] leading-snug">
                  {bookingModal.movie.title}
                </h4>
                <div className="mt-3 space-y-2 text-xs sm:text-sm font-medium text-[#232521]">
                  <div className="flex items-center gap-2 bg-[#F6F2EB] px-3 py-2 rounded-xl">
                    <CalendarDays size={15} className="text-[#A34A28] shrink-0" />
                    <span className="truncate">
                      {selectedDate ? getFullDateName(selectedDate) : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#F6F2EB] px-3 py-2 rounded-xl">
                    <Clock size={15} className="text-[#A34A28] shrink-0" />
                    <span className="font-bold tabular-nums">{bookingModal.session}</span>
                  </div>
                </div>
              </div>

              <div className="flex-1 min-h-[110px]">
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#232521]/10 text-xs">
                  <span className="font-semibold text-[#5B5650]">Обрані крісла</span>
                  {unitPrice > 0 && (
                    <span className="font-semibold text-[#A34A28] tabular-nums">
                      {formatUAH(unitPrice)} / квиток
                    </span>
                  )}
                </div>

                {selectedSeats.length > 0 ? (
                  <div className="space-y-2 max-h-[180px] overflow-y-auto overscroll-contain pr-1 custom-scroll">
                    {selectedSeats.map((seat) => {
                      const [r, c] = seat.split('-');
                      return (
                        <div
                          key={seat}
                          className="flex items-center justify-between bg-[#232521] text-[#F6F2EB] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm"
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
                  <p className="text-xs sm:text-sm text-[#5B5650] py-4">
                    Оберіть одне або кілька крісел на схемі залу
                  </p>
                )}
              </div>

              {/* Промокод на кроці оформлення */}
              {checkoutStep === 1 && (
                <div className="mt-4 pt-4 border-t border-[#232521]/10">
                  <label htmlFor="cinema-promo" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                    Промокод (якщо є)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="cinema-promo"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          checkPromoCode();
                        }
                      }}
                      placeholder="Введіть код"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#F6F2EB] border border-transparent focus:border-[#A34A28] text-base sm:text-sm font-semibold uppercase"
                    />
                    <button
                      type="button"
                      onClick={checkPromoCode}
                      disabled={isPromoChecking || !promoInput.trim()}
                      className="px-4 py-2 rounded-xl bg-[#232521] text-white text-xs font-semibold hover:bg-[#A34A28] transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      {isPromoChecking ? <Loader2 size={14} className="animate-spin" /> : 'OK'}
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-5 pt-4 border-t border-[#232521]/10 space-y-4">
                <div>
                  {discountPercent > 0 && (
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        <Percent size={11} /> Знижка {discountPercent}%
                      </span>
                      <span className="line-through text-[#5B5650] tabular-nums">
                        {formatUAH(baseAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-[#5B5650]">До сплати на касі</span>
                    <span
                      className={`text-3xl font-bold tabular-nums ${
                        discountPercent > 0 ? 'text-emerald-700' : 'text-[#A34A28]'
                      }`}
                    >
                      {formatUAH(totalAmount)}
                    </span>
                  </div>
                </div>

                {checkoutStep === 0 ? (
                  <button
                    type="button"
                    onClick={() => changeStep(1)}
                    disabled={selectedSeats.length === 0 || sessionIsPast}
                    className="w-full py-3.5 rounded-xl bg-[#A34A28] text-white text-sm font-semibold hover:bg-[#8A3B1E] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Продовжити
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="cinema-checkout-form"
                    disabled={isProcessing}
                    className="w-full py-3.5 rounded-xl bg-[#A34A28] text-white text-sm font-semibold hover:bg-[#8A3B1E] active:scale-[0.96] transition-[background-color,transform] flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={17} className="animate-spin" /> Бронюємо...
                      </>
                    ) : (
                      'Забронювати місця'
                    )}
                  </button>
                )}
              </div>
            </aside>
          </div>
        )}

        {/* КРОК 2: Успішне бронювання */}
        {checkoutStep === 2 && (
          <div className="p-8 sm:p-10 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 size={32} strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-handwritten text-3xl text-[#A34A28]">Готово</p>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1E1A] mt-1">
                Місця заброньовано
              </h3>
              <p className="text-sm text-[#5B5650] mt-2">
                Оплата відбувається на касі MOKA Cinema перед початком сеансу.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#232521]/8 text-sm space-y-1.5 text-left">
              <div className="flex justify-between gap-2">
                <span className="text-[#5B5650]">Фільм</span>
                <span className="font-semibold text-[#1C1E1A] text-right">
                  {bookingModal.movie?.title}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5B5650]">Сеанс</span>
                <span className="font-semibold text-[#1C1E1A] tabular-nums">
                  {selectedDate ? getFullDateName(selectedDate) : ''} · {bookingModal.session}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5B5650]">Місця</span>
                <span className="font-semibold text-[#1C1E1A] tabular-nums">
                  {selectedSeats.join(', ')}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-2 border-t border-[#232521]/10">
                <span className="text-[#5B5650]">До сплати на касі</span>
                <span className="font-bold text-[#A34A28] tabular-nums">
                  {formatUAH(totalAmount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="w-full py-3.5 rounded-xl bg-[#232521] text-[#F6F2EB] text-sm font-semibold hover:bg-[#A34A28] transition-colors cursor-pointer"
            >
              Повернутися на афішу
            </button>
          </div>
        )}
      </ModalShell>

      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
    </>
  );
}
