import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, Loader2, X } from 'lucide-react';
import { GUEST_OPTIONS } from '../../shared/data';
import {
  getAvailableTimesForDate,
  getHoursForDate,
  getMonthShort,
  getWeekday,
  isSessionPast,
  toDateInputValue,
} from '../../shared/helpers';
import ModalShell from '../../shared/components/ModalShell';
import PrivacyModal from '../../shared/components/PrivacyModal';

export default function BookingModal({
  bookingModal,
  closeBooking,
  handleBookingSubmit,
  scheduleDates,
  formData,
  setFormData,
  handleDateChange,
  isGuestDropdownOpen,
  setIsGuestDropdownOpen,
  handlePhoneChange,
  phoneError,
  bookingError,
  isProcessing,
}) {
  const [isAgreed, setIsAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const dateStripRef = useRef(null);
  const timeStripRef = useRef(null);

  useEffect(() => {
    if (!bookingModal.isOpen || bookingModal.step !== 1) return undefined;
    const timer = setTimeout(() => {
      dateStripRef.current
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
      timeStripRef.current
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
    }, 30);
    return () => clearTimeout(timer);
  }, [bookingModal.isOpen, bookingModal.step, bookingModal.eventTitle]);

  const handleClose = () => {
    setIsAgreed(false);
    setAgreeError(false);
    setIsPrivacyOpen(false);
    closeBooking();
  };

  const onFormSubmit = (e) => {
    e.preventDefault();
    if (!isAgreed) {
      setAgreeError(true);
      return;
    }
    setAgreeError(false);
    handleBookingSubmit(e);
  };

  const selectedHours = getHoursForDate(formData.date);
  const availableTimesForSelectedDate = getAvailableTimesForDate(formData.date).filter(
    (time) => !isSessionPast(formData.date, time)
  );

  // Якщо передано дату події поза базовими 10 днями — додаємо її в стрічку, щоб завжди підсвічувалась
  const selectedKey = toDateInputValue(formData.date);
  const displayDates = scheduleDates.some((d) => toDateInputValue(d) === selectedKey)
    ? scheduleDates
    : [...scheduleDates, formData.date].sort((a, b) => a.getTime() - b.getTime());

  return (
    <>
      <ModalShell
        isOpen={bookingModal.isOpen}
        onClose={handleClose}
        title="Бронювання столика в MOKA"
        variant="drawer"
        maxWidthClass="sm:max-w-[440px]"
        hideFloatingClose
      >
        {isGuestDropdownOpen && (
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsGuestDropdownOpen(false)}
          />
        )}

        {/* Фіксована верхня шапка шторки — кнопка X ніколи не перекриває поля */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 pt-3 pb-3 border-b border-[#232521]/12 bg-[#DFDACF]">
          <div>
            <p className="font-handwritten text-2xl text-[#A34A28] leading-none">Ресторан MOKA</p>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#232521] mt-0.5">
              {bookingModal.step === 1 ? 'Бронювання столика' : 'Заявку прийнято'}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрити вікно"
            className="tactile w-11 h-11 rounded-full bg-white text-[#232521] hover:bg-[#A34A28] hover:text-white flex items-center justify-center cursor-pointer shadow-xs border border-[#232521]/10 shrink-0"
          >
            <X size={19} strokeWidth={2.2} />
          </button>
        </div>

        {bookingModal.step === 1 ? (
          <>
            <form
              id="resto-booking-form"
              onSubmit={onFormSubmit}
              className="flex-1 overflow-y-auto overscroll-contain custom-scroll px-5 sm:px-6 py-4 space-y-4"
            >
              {bookingModal.eventTitle && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#232521] text-[#DFDACF] text-xs font-bold flex items-center justify-between gap-2">
                  <span className="truncate">
                    Подія: <strong className="text-white">«{bookingModal.eventTitle}»</strong>
                  </span>
                  <span className="shrink-0 text-[#D97952] tabular-nums">
                    {formData.date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' })} · {formData.time}
                  </span>
                </div>
              )}
              {/* Дата */}
              <div>
                <label className="block text-xs font-bold text-[#232521]/75 mb-2">
                  Оберіть дату
                </label>
                <div ref={dateStripRef} className="flex gap-2 overflow-x-auto pb-1.5 custom-scroll snap-x">
                  {displayDates.map((date) => {
                    const isSelected = toDateInputValue(formData.date) === toDateInputValue(date);
                    const isAllPast = getAvailableTimesForDate(date).every((t) =>
                      isSessionPast(date, t)
                    );
                    return (
                      <button
                        key={date.getTime()}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={isAllPast}
                        onClick={() =>
                          handleDateChange
                            ? handleDateChange(date)
                            : setFormData({ ...formData, date })
                        }
                        className={`tactile shrink-0 snap-start min-w-[68px] min-h-[62px] px-3 py-2 rounded-xl border text-center ${
                          isAllPast
                            ? 'opacity-40 cursor-not-allowed bg-white/50 border-transparent'
                            : isSelected
                              ? 'bg-[#A34A28] border-[#A34A28] text-white cursor-pointer'
                              : 'bg-white border-[#232521]/12 text-[#232521] hover:border-[#A34A28] cursor-pointer'
                        }`}
                      >
                        <span className="block text-[11px] font-semibold opacity-80 capitalize">
                          {getWeekday(date)}
                        </span>
                        <span className="block text-base font-extrabold tabular-nums leading-tight">
                          {date.getDate()}
                        </span>
                        <span className="block text-[11px] opacity-80">{getMonthShort(date)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Час (>=44px тап-таргет) */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-bold text-[#232521]/75">
                    Оберіть час
                  </label>
                  {selectedHours.isHoliday && (
                    <span className="px-2 py-0.5 rounded-full bg-[#A34A28]/12 text-[#A34A28] text-[11px] font-extrabold tabular-nums">
                      Святковий графік: {selectedHours.label}
                    </span>
                  )}
                </div>
                {availableTimesForSelectedDate.length > 0 ? (
                  <div ref={timeStripRef} className="flex gap-2 overflow-x-auto pb-1.5 custom-scroll snap-x">
                    {availableTimesForSelectedDate.map((time) => {
                      const isSelected = formData.time === time;
                      return (
                        <button
                          key={time}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setFormData({ ...formData, time })}
                          className={`tactile shrink-0 snap-start min-h-[44px] px-4 py-2 rounded-xl border text-sm font-extrabold tabular-nums cursor-pointer ${
                            isSelected
                              ? 'bg-[#A34A28] border-[#A34A28] text-white'
                              : 'bg-white border-[#232521]/12 text-[#232521] hover:border-[#A34A28]'
                          }`}
                        >
                          {time}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#A34A28] font-bold">
                    На цю дату вільного часу вже немає. Оберіть наступний день.
                  </p>
                )}
              </div>

              {/* Кількість гостей */}
              <div className="relative z-20">
                <label className="block text-xs font-bold text-[#232521]/75 mb-1.5">
                  Кількість гостей
                </label>
                <button
                  type="button"
                  onClick={() => setIsGuestDropdownOpen(!isGuestDropdownOpen)}
                  aria-expanded={isGuestDropdownOpen}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white border border-[#232521]/15 text-sm font-bold text-[#232521] flex items-center justify-between cursor-pointer"
                >
                  <span>{formData.guests}</span>
                  <ChevronDown
                    size={16}
                    className={`text-[#A34A28] transition-transform duration-150 ${
                      isGuestDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isGuestDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl bg-white border border-[#232521]/15 shadow-lg overflow-hidden z-30">
                    {GUEST_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, guests: option });
                          setIsGuestDropdownOpen(false);
                        }}
                        className={`w-full min-h-[44px] text-left px-4 py-2.5 text-sm font-semibold border-b border-[#232521]/8 last:border-0 cursor-pointer transition-colors ${
                          formData.guests === option
                            ? 'bg-[#DFDACF]/50 text-[#A34A28] font-extrabold'
                            : 'text-[#232521] hover:bg-[#DFDACF]/30'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Контактні дані (16px — без автозуму на iPhone) */}
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label htmlFor="resto-name" className="block text-xs font-bold text-[#232521]/75 mb-1">
                    Ваше ім’я
                  </label>
                  <input
                    id="resto-name"
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Наприклад, Олександр"
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="resto-phone" className="block text-xs font-bold text-[#232521]/75 mb-1">
                    Телефон
                  </label>
                  <input
                    id="resto-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="done"
                    required
                    value={formData.phone}
                    onChange={handlePhoneChange}
                    placeholder="+380950000000"
                    className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white border text-base sm:text-sm font-medium tabular-nums ${
                      phoneError
                        ? 'border-red-500'
                        : 'border-[#232521]/15 focus:border-[#A34A28]'
                    }`}
                  />
                  {phoneError && (
                    <p className="mt-1 text-xs font-semibold text-red-600">{phoneError}</p>
                  )}
                </div>
              </div>

              {/* Згода (велика зручна зона кліку >=44px) */}
              <div
                className={`rounded-xl p-2.5 transition-colors ${
                  agreeError ? 'bg-red-50 border border-red-300' : 'bg-white/55'
                }`}
              >
                <div className="flex items-center gap-3 min-h-[36px]">
                  <input
                    type="checkbox"
                    id="privacy-resto"
                    checked={isAgreed}
                    onChange={(e) => {
                      setIsAgreed(e.target.checked);
                      if (e.target.checked) setAgreeError(false);
                    }}
                    className="w-5 h-5 rounded accent-[#A34A28] cursor-pointer shrink-0"
                  />
                  <label htmlFor="privacy-resto" className="text-xs text-[#232521]/80 leading-relaxed">
                    Я погоджуюсь із{' '}
                    <button
                      type="button"
                      onClick={() => setIsPrivacyOpen(true)}
                      className="text-[#232521] underline hover:text-[#A34A28] font-bold py-1 cursor-pointer"
                    >
                      політикою обробки даних
                    </button>
                  </label>
                </div>
                {agreeError && (
                  <p className="mt-1 pl-8 text-xs font-bold text-red-700">
                    Поставте галочку, щоб підтвердити згоду з обробкою даних
                  </p>
                )}
              </div>

              {bookingError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                  {bookingError}
                </div>
              )}
            </form>

            {/* Липкий нижній футер шторки — кнопка ЗАВЖДИ на екрані навіть на 360x800 */}
            <div className="shrink-0 px-5 sm:px-6 pt-3 pb-safe bg-[#DFDACF] border-t border-[#232521]/12">
              <button
                type="submit"
                form="resto-booking-form"
                disabled={isProcessing || availableTimesForSelectedDate.length === 0}
                className="tactile w-full min-h-[48px] py-3.5 rounded-xl bg-[#A34A28] text-white text-sm font-extrabold hover:bg-[#8A3B1E] flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-md"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={17} className="animate-spin" /> Надсилаємо заявку...
                  </>
                ) : (
                  'Підтвердити бронювання'
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="p-6 sm:p-8 pb-safe text-center space-y-5 flex-1 flex flex-col justify-center">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 size={32} strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-handwritten text-3xl text-[#A34A28]">Готово</p>
              <h4 className="font-display text-xl font-extrabold text-[#232521] mt-1">
                Заявку прийнято
              </h4>
              <p className="text-sm text-[#232521]/75 mt-2">
                Адміністратор ресторану зв’яжеться з вами для підтвердження столика.
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#232521]/10 text-sm space-y-1">
              <p className="text-xs text-[#232521]/70">Чекаємо на вас</p>
              <p className="font-extrabold text-[#A34A28] tabular-nums">
                {formData.date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })} о{' '}
                {formData.time}
              </p>
              <p className="text-[#232521] font-semibold">Компанія: {formData.guests}</p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="tactile w-full min-h-[48px] py-3.5 rounded-xl bg-[#232521] text-[#DFDACF] text-sm font-extrabold hover:bg-[#A34A28] hover:text-white cursor-pointer"
            >
              Закрити
            </button>
          </div>
        )}
      </ModalShell>

      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
    </>
  );
}
