import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Loader2,
  Percent,
  Share2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BookingContext } from '../BookingContext';
import { CONTACTS, MOKA_PHOTOS } from '../../shared/data';
import { db, functions, USE_SERVER_BOOKING } from '../../shared/firebase';
import {
  buildCinemaTicketIcs,
  formatSeatLabel,
  formatSeatsList,
  formatUAH,
  getFullDateName,
  isSessionPast,
} from '../../shared/helpers';
import { calculateOrderTotals, HALL_CONFIG } from '../../shared/pricing';
import { downloadCinemaTicketPng } from '../../shared/ticketImage';
import ModalShell from '../../shared/components/ModalShell';
import PrivacyModal from '../../shared/components/PrivacyModal';
import SeatMap from '../../shared/components/SeatMap';
import TicketQr from '../../shared/components/TicketQr';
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
    bookingCode,
    confirmedBooking,
  } = useContext(BookingContext);

  const [isAgreed, setIsAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [isPromoChecking, setIsPromoChecking] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isSavingPng, setIsSavingPng] = useState(false);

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
    setIsCopied(false);
    setAppliedPromo(null);
    closeModal();
  };

  const ticketData = confirmedBooking || {
    bookingCode,
    movieTitle: bookingModal.movie?.title || '—',
    sessionDate: selectedDate,
    sessionTime: bookingModal.session || '',
    seats: selectedSeats,
    totalAmount,
  };

  const buildTicketShareText = () => {
    const dateLabel = ticketData.sessionDate ? getFullDateName(ticketData.sessionDate) : '';
    const seatsFormatted = formatSeatsList(ticketData.seats);
    return [
      `MOKA Cinema — Бронь ${ticketData.bookingCode || ''}`.trim(),
      `Фільм: ${ticketData.movieTitle || '—'}`,
      `Сеанс: ${dateLabel} · ${ticketData.sessionTime || ''}`,
      `Місця: ${seatsFormatted}`,
      `До сплати на касі: ${formatUAH(ticketData.totalAmount)}`,
      `Адреса: ${CONTACTS.addressLine1}`,
    ].join('\n');
  };

  const handleCopyTicket = async () => {
    const text = buildTicketShareText();
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      toast.success('Деталі квитка скопійовано');
      setTimeout(() => setIsCopied(false), 2200);
    } catch {
      toast.error('Не вдалося скопіювати — зробіть скріншот екрана');
    }
  };

  const handleShareTicket = async () => {
    const text = buildTicketShareText();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Квиток MOKA Cinema ${ticketData.bookingCode || ''}`.trim(),
          text,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await handleCopyTicket();
  };

  const handleDownloadIcs = () => {
    const ics = buildCinemaTicketIcs({
      movieTitle: ticketData.movieTitle,
      date: ticketData.sessionDate,
      sessionTime: ticketData.sessionTime,
      seats: ticketData.seats,
      bookingCode: ticketData.bookingCode,
      address: CONTACTS.addressLine1,
      totalPrice: ticketData.totalAmount,
    });
    if (!ics) return;

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeCode = (ticketData.bookingCode || 'ticket').toLowerCase().replace(/[^a-z0-9-]/g, '');
    link.setAttribute('download', `moka-cinema-${safeCode}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Подію для календаря завантажено');
  };

  const handleDownloadPng = async () => {
    setIsSavingPng(true);
    try {
      await downloadCinemaTicketPng(ticketData);
      toast.success('Картинку квитка збережено');
    } catch {
      toast.error('Не вдалося створити PNG — зробіть скріншот екрана');
    } finally {
      setIsSavingPng(false);
    }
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

  const modalHeading =
    checkoutStep === -1
      ? 'Оберіть фільм та сеанс'
      : checkoutStep === 2
        ? 'Бронювання підтверджено'
        : bookingModal.movie?.title || 'Бронювання місць';

  const modalSubtitle =
    checkoutStep === -1
      ? 'MOKA Cinema · 30 крісел'
      : checkoutStep === 2
        ? 'Оплата на касі перед сеансом'
        : `${selectedDate ? getFullDateName(selectedDate) : ''}${bookingModal.session ? ` · ${bookingModal.session}` : ''}`;

  return (
    <>
      <ModalShell
        isOpen={bookingModal.isOpen}
        onClose={handleClose}
        hideFloatingClose
        title={bookingModal.movie ? `Бронювання: ${bookingModal.movie.title}` : 'Оберіть фільм'}
        maxWidthClass={checkoutStep === 2 ? 'max-w-xl' : 'max-w-5xl'}
        panelClassName="!bg-[#DFDACF] !rounded-t-[1.75rem] sm:!rounded-[2.5rem] !border-0 sm:!border-4 sm:!border-white/50 flex flex-col max-h-[94dvh] sm:max-h-[90vh]"
      >
        {/* Виділена липка шапка модалки (кнопка закриття 44x44px ніколи не перекриває поля вводу) */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-3.5 bg-[#DFDACF] border-b border-[#232521]/10 z-20">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A34A28] truncate">
              {modalSubtitle}
            </p>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1C1E1A] leading-tight truncate">
              {modalHeading}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрити вікно"
            className="tactile w-11 h-11 rounded-full bg-white text-[#232521] hover:bg-[#A34A28] hover:text-white border border-[#232521]/10 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {bookingError && (
          <div className="shrink-0 bg-red-600 text-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-center">
            {bookingError}
          </div>
        )}

        {/* КРОК -1: Вибір фільму */}
        {checkoutStep === -1 && (
          <div className="flex-1 min-h-0 p-4 sm:p-8 overflow-y-auto overscroll-contain custom-scroll animate-fade-in-up">
            {movies.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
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
                    className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#232521]/10 hover:border-[#A34A28] transition-colors flex gap-3.5 sm:gap-4 items-center cursor-pointer"
                  >
                    <img
                      src={movie.image}
                      alt={movie.title}
                      className="w-18 h-26 sm:w-20 sm:h-28 object-cover rounded-xl shrink-0 bg-[#DFDACF]"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-display text-sm sm:text-base font-semibold text-[#1C1E1A] leading-snug">
                        {movie.title}
                      </h4>
                      <p className="text-xs text-[#5B5650] mt-1 mb-2.5 line-clamp-1">{movie.genre}</p>
                      <div className="flex flex-wrap gap-2">
                        {(movie.sessions || []).map((session) => (
                          <button
                            key={session}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              selectSession(movie, session);
                            }}
                            className="tactile min-h-[44px] px-3.5 py-2 rounded-xl bg-[#232521] text-[#F6F2EB] hover:bg-[#A34A28] text-xs font-semibold tabular-nums inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Clock size={13} /> {session}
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
          <>
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              {/* Ліва частина: схема залу або форма */}
              <div className="flex-1 md:flex-[3] p-4 sm:p-6 lg:p-8 bg-[#EAE5DC]/65 overflow-y-auto overscroll-contain custom-scroll flex flex-col">
                {checkoutStep === 0 ? (
                  <div className="space-y-4 sm:space-y-5 my-auto animate-fade-in-up">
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
                            className={`tactile min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold tabular-nums border inline-flex items-center gap-1.5 transition-colors ${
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
                  <div className="max-w-md mx-auto w-full py-1 sm:py-3 space-y-4 sm:space-y-5 animate-fade-in-up">
                    <button
                      type="button"
                      onClick={() => changeStep(0)}
                      className="tactile inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-white border border-[#232521]/10 text-xs font-semibold text-[#232521] hover:border-[#A34A28] hover:text-[#A34A28] transition-colors cursor-pointer"
                    >
                      <ArrowLeft size={14} /> Назад до вибору місць
                    </button>

                    <div>
                      <p className="font-handwritten text-2xl text-[#A34A28]">Крок 2 з 2</p>
                      <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1E1A]">
                        Дані для бронювання
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5B5650] mt-1">
                        Місця закріпляться за вами одразу. Оплата здійснюється на касі перед сеансом.
                      </p>
                    </div>

                    {/* Компактний підсумок обраних місць на мобільному */}
                    <div className="md:hidden bg-white rounded-2xl p-3.5 border border-[#232521]/10 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#5B5650]">Обрані крісла</span>
                        <span className="font-bold text-[#A34A28] tabular-nums">
                          {formatUAH(unitPrice)} / квиток
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedSeats.map((seat) => {
                          const [r, c] = seat.split('-');
                          return (
                            <span
                              key={seat}
                              className="px-2.5 py-1 rounded-lg bg-[#232521] text-[#DFDACF] text-[11px] font-bold tabular-nums"
                            >
                              Ряд {r}, місце {c}
                            </span>
                          );
                        })}
                      </div>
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
                          autoComplete="name"
                          enterKeyHint="next"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Наприклад, Іван Петренко"
                          className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                        />
                      </div>

                      <div>
                        <label htmlFor="cinema-phone" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                          Телефон
                        </label>
                        <input
                          id="cinema-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          enterKeyHint="done"
                          required
                          value={formData.phone}
                          onChange={handlePhoneChange}
                          placeholder="+380950000000"
                          className={`w-full min-h-[48px] px-4 py-3 rounded-xl bg-white border text-base sm:text-sm font-medium tabular-nums ${
                            phoneError
                              ? 'border-red-500'
                              : 'border-[#232521]/15 focus:border-[#A34A28]'
                          }`}
                        />
                        {phoneError && (
                          <p className="mt-1 text-xs font-medium text-red-600">{phoneError}</p>
                        )}
                      </div>

                      {/* Промокод на мобільному прямо у формі Кроку 2 */}
                      <div className="md:hidden pt-1">
                        <label htmlFor="cinema-promo-mobile" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                          Промокод (якщо є)
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="cinema-promo-mobile"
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
                            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base font-semibold uppercase"
                          />
                          <button
                            type="button"
                            onClick={checkPromoCode}
                            disabled={isPromoChecking || !promoInput.trim()}
                            className="tactile min-h-[44px] min-w-[56px] px-4 py-2 rounded-xl bg-[#232521] text-white text-xs font-semibold hover:bg-[#A34A28] transition-colors disabled:opacity-45 cursor-pointer"
                          >
                            {isPromoChecking ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'OK'}
                          </button>
                        </div>
                        {discountPercent > 0 && (
                          <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <Percent size={12} /> Знижка {discountPercent}% застосована
                          </p>
                        )}
                      </div>

                      <div
                        className={`rounded-xl p-2.5 transition-colors ${
                          agreeError ? 'bg-red-50 border border-red-300' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            id="privacy-cinema"
                            checked={isAgreed}
                            onChange={(e) => {
                              setIsAgreed(e.target.checked);
                              if (e.target.checked) setAgreeError(false);
                            }}
                            className="w-5 h-5 mt-0.5 rounded accent-[#A34A28] cursor-pointer shrink-0"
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
                          <p className="mt-1.5 pl-8 text-xs font-semibold text-red-700">
                            Поставте галочку, щоб підтвердити згоду з обробкою даних
                          </p>
                        )}
                      </div>
                    </form>
                  </div>
                )}
              </div>

              {/* Права колонка (планшет md+ та десктоп): чек замовлення */}
              <aside className="hidden md:flex md:flex-[2] bg-white p-5 lg:p-7 flex-col border-l border-[#232521]/10 md:max-w-[300px] lg:max-w-[360px] overflow-y-auto overscroll-contain custom-scroll">
                <div className="mb-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#A34A28]/10 text-[#A34A28] text-xs font-semibold mb-2">
                    Ваше бронювання
                  </span>
                  <h4 className="font-display text-lg font-semibold text-[#1C1E1A] leading-snug">
                    {bookingModal.movie.title}
                  </h4>
                  <div className="mt-3 space-y-2 text-xs font-medium text-[#232521]">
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

                <div className="flex-1 min-h-[100px]">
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
                            className="flex items-center justify-between bg-[#232521] text-[#F6F2EB] px-3.5 py-2.5 rounded-xl text-xs"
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
                    <p className="text-xs text-[#5B5650] py-4">
                      Оберіть одне або кілька крісел на схемі залу
                    </p>
                  )}
                </div>

                {/* Промокод на кроці оформлення (планшет/десктоп) */}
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
                        className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F2EB] border border-transparent focus:border-[#A34A28] text-base sm:text-sm font-semibold uppercase"
                      />
                      <button
                        type="button"
                        onClick={checkPromoCode}
                        disabled={isPromoChecking || !promoInput.trim()}
                        className="tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#232521] text-white text-xs font-semibold hover:bg-[#A34A28] transition-colors disabled:opacity-45 cursor-pointer shrink-0"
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
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#5B5650]">До сплати на касі</span>
                      <span
                        className={`text-2xl lg:text-3xl font-bold tabular-nums ${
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
                      className="tactile w-full min-h-[48px] py-3 rounded-xl bg-[#A34A28] text-white text-sm font-semibold hover:bg-[#8A3B1E] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Продовжити
                    </button>
                  ) : (
                    <button
                      type="submit"
                      form="cinema-checkout-form"
                      disabled={isProcessing}
                      className="tactile w-full min-h-[48px] py-3 rounded-xl bg-[#A34A28] text-white text-sm font-semibold hover:bg-[#8A3B1E] transition-colors flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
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

            {/* Липка нижня панель на мобільному (< md): сума та кнопка завжди на екрані */}
            <div className="md:hidden shrink-0 px-4 pt-3 pb-safe bg-white border-t border-[#232521]/12 shadow-[0_-6px_20px_rgba(35,37,33,0.08)] flex items-center justify-between gap-3 z-20">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#5B5650] truncate">
                  {selectedSeats.length > 0
                    ? `Обрано місць: ${selectedSeats.length}`
                    : 'Оберіть крісла на схемі'}
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`text-xl font-extrabold tabular-nums ${
                      discountPercent > 0 ? 'text-emerald-700' : 'text-[#A34A28]'
                    }`}
                  >
                    {formatUAH(totalAmount)}
                  </span>
                  {discountPercent > 0 && (
                    <span className="text-xs line-through text-[#5B5650] tabular-nums">
                      {formatUAH(baseAmount)}
                    </span>
                  )}
                  <span className="text-[11px] text-[#5B5650]">на касі</span>
                </div>
              </div>

              {checkoutStep === 0 ? (
                <button
                  type="button"
                  onClick={() => changeStep(1)}
                  disabled={selectedSeats.length === 0 || sessionIsPast}
                  className="tactile shrink-0 min-h-[48px] px-5 rounded-xl bg-[#A34A28] text-white text-sm font-bold hover:bg-[#8A3B1E] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Продовжити
                </button>
              ) : (
                <button
                  type="submit"
                  form="cinema-checkout-form"
                  disabled={isProcessing}
                  className="tactile shrink-0 min-h-[48px] px-5 rounded-xl bg-[#A34A28] text-white text-sm font-bold hover:bg-[#8A3B1E] transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Бронюємо...
                    </>
                  ) : (
                    'Забронювати'
                  )}
                </button>
              )}
            </div>
          </>
        )}

        {/* КРОК 2: Успішне бронювання — готовий квиток з кодом для каси, копіюванням/шером та .ics */}
        {checkoutStep === 2 && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 size={28} strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-handwritten text-3xl text-[#A34A28] leading-none">Готово</p>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#1C1E1A] mt-1">
                Ваш квиток заброньовано
              </h3>
              <p className="text-xs sm:text-sm text-[#5B5650] mt-1.5">
                Назвіть код броні на касі MOKA Cinema перед початком сеансу.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#232521]/10 shadow-sm overflow-hidden text-left">
              <div className="bg-[#232521] text-[#DFDACF] px-4 sm:px-5 py-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#D97952]">
                    Код броні для каси
                  </span>
                  <span className="block text-2xl sm:text-3xl font-extrabold tracking-widest text-white tabular-nums mt-0.5">
                    {ticketData.bookingCode || 'MOKA'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyTicket}
                    aria-label="Скопіювати деталі бронювання"
                    className="tactile mt-2.5 min-h-[38px] px-3 rounded-lg bg-[#DFDACF]/12 hover:bg-[#A34A28] border border-[#DFDACF]/25 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check size={14} /> Скопійовано
                      </>
                    ) : (
                      <>
                        <Copy size={14} /> Копіювати
                      </>
                    )}
                  </button>
                </div>
                <TicketQr value={ticketData.bookingCode || 'MOKA'} size={84} />
              </div>

              <div className="relative px-5 py-4 space-y-2.5 text-sm border-t-2 border-dashed border-[#DFDACF]">
                {/* Напівкруглі відривні вирізи квитка */}
                <span
                  aria-hidden="true"
                  className="absolute -top-3 -left-3 w-6 h-6 rounded-full bg-[#DFDACF]"
                />
                <span
                  aria-hidden="true"
                  className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-[#DFDACF]"
                />
                <div className="flex justify-between gap-3">
                  <span className="text-[#5B5650] shrink-0">Фільм</span>
                  <span className="font-bold text-[#1C1E1A] text-right">
                    {ticketData.movieTitle}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#5B5650] shrink-0">Сеанс</span>
                  <span className="font-bold text-[#1C1E1A] tabular-nums text-right">
                    {ticketData.sessionDate ? getFullDateName(ticketData.sessionDate) : ''} · {ticketData.sessionTime}
                  </span>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[#5B5650] shrink-0">Місця</span>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {ticketData.seats.map((seat) => (
                      <span
                        key={seat}
                        className="px-2.5 py-1 rounded-lg bg-[#F6F2EB] border border-[#232521]/10 text-[#232521] text-xs font-bold tabular-nums"
                      >
                        {formatSeatLabel(seat)}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between items-baseline gap-3 pt-2.5 border-t border-[#232521]/10">
                  <span className="text-[#5B5650] font-medium">До сплати на касі</span>
                  <span className="text-xl font-extrabold text-[#A34A28] tabular-nums">
                    {formatUAH(ticketData.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#232521]/[0.06] border border-[#232521]/10 rounded-2xl px-4 py-2.5 text-xs text-[#232521]/80 leading-relaxed">
              <strong className="text-[#232521]">Не загубіть квиток:</strong> він автоматично збережений у розділі{' '}
              <strong>«Мій квиток»</strong> на цьому пристрої — також можете зберегти його як фото або зробити скріншот.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={isSavingPng}
                className="tactile min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55"
              >
                {isSavingPng ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                Зберегти фото
              </button>
              <button
                type="button"
                onClick={handleShareTicket}
                className="tactile min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 hover:border-[#A34A28] text-[#232521] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 size={15} /> Поділитися
              </button>
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="tactile min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#232521]/15 hover:border-[#A34A28] text-[#232521] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <CalendarPlus size={15} /> В календар
              </button>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="tactile w-full min-h-[48px] py-3 rounded-xl bg-[#232521] text-[#F6F2EB] text-sm font-semibold hover:bg-[#A34A28] transition-colors cursor-pointer"
            >
              Повернутися на афішу
            </button>

            {/* Інтерактивний крос-продаж після броні квитка */}
            <div className="bg-[#232521] text-[#DFDACF] rounded-3xl p-4 sm:p-5 text-left flex flex-col sm:flex-row items-center gap-4 shadow-sm border border-[#232521]/10">
              <img
                src={MOKA_PHOTOS.hall}
                alt="Ресторан MOKA"
                className="w-20 h-20 rounded-full object-cover border-2 border-[#DFDACF]/25 shrink-0"
              />
              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                <div>
                  <h4 className="text-base font-extrabold text-white leading-tight">
                    Спершу вечеря?
                  </h4>
                  <p className="text-xs text-[#DFDACF]/80 mt-0.5 leading-relaxed">
                    Ресторан MOKA за кілька кроків від залу. Забронюйте стіл до або після сеансу.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-0.5">
                  <Link
                    to="/restaurant?book=1"
                    onClick={handleClose}
                    className="tactile min-h-[38px] px-4 py-1.5 rounded-full bg-[#DFDACF] hover:bg-[#A34A28] text-[#232521] hover:text-white text-xs font-extrabold inline-flex items-center justify-center transition-colors"
                  >
                    Забронювати стіл
                  </Link>
                  <Link
                    to="/restaurant"
                    onClick={handleClose}
                    className="tactile min-h-[38px] px-4 py-1.5 rounded-full bg-transparent border border-[#DFDACF]/35 hover:border-white text-[#DFDACF] hover:text-white text-xs font-bold inline-flex items-center justify-center transition-colors"
                  >
                    Про ресторан
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </ModalShell>

      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
    </>
  );
}
