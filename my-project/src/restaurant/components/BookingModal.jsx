import { useState } from 'react';
import { CheckCircle2, ChevronDown, Loader2 } from 'lucide-react';
import { AVAILABLE_TIMES, GUEST_OPTIONS } from '../../shared/data';
import { getMonthShort, getWeekday, isSessionPast } from '../../shared/helpers';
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

  const availableTimesForSelectedDate = AVAILABLE_TIMES.filter(
    (time) => !isSessionPast(formData.date, time)
  );

  return (
    <>
      <ModalShell
        isOpen={bookingModal.isOpen}
        onClose={handleClose}
        title="Бронювання столика в MOKA"
        maxWidthClass="max-w-[420px]"
        panelClassName="!bg-[#DFDACF] !rounded-[3rem] !border-4 !border-white/60"
      >
        {isGuestDropdownOpen && (
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsGuestDropdownOpen(false)}
          />
        )}

        {bookingModal.step === 1 ? (
          <div className="p-6 sm:p-7 max-h-[88vh] overflow-y-auto overscroll-contain custom-scroll animate-fade-in-up">
            <div className="pr-8 mb-6">
              <p className="font-handwritten text-2xl text-[#A34A28] leading-none">
                Ресторан MOKA
              </p>
              <h3 className="font-display text-xl font-semibold text-[#232521] mt-1">
                Бронювання столика
              </h3>
            </div>

            <form onSubmit={onFormSubmit} className="space-y-5">
              {/* Дата */}
              <div>
                <label className="block text-xs font-semibold text-[#5B5650] mb-2">
                  Оберіть дату
                </label>
                <div className="flex gap-2 overflow-x-auto pb-2 custom-scroll snap-x">
                  {scheduleDates.map((date) => {
                    const isSelected = formData.date.getTime() === date.getTime();
                    const isAllPast = AVAILABLE_TIMES.every((t) => isSessionPast(date, t));
                    return (
                      <button
                        key={date.getTime()}
                        type="button"
                        disabled={isAllPast}
                        onClick={() =>
                          handleDateChange
                            ? handleDateChange(date)
                            : setFormData({ ...formData, date })
                        }
                        className={`shrink-0 snap-start min-w-[68px] px-3 py-2.5 rounded-xl border text-center transition-colors ${
                          isAllPast
                            ? 'opacity-40 cursor-not-allowed bg-white/50 border-transparent'
                            : isSelected
                              ? 'bg-[#A34A28] border-[#A34A28] text-white cursor-pointer'
                              : 'bg-white border-[#232521]/10 text-[#232521] hover:border-[#A34A28] cursor-pointer'
                        }`}
                      >
                        <span className="block text-[11px] font-medium opacity-80 capitalize">
                          {getWeekday(date)}
                        </span>
                        <span className="block text-lg font-bold tabular-nums leading-tight">
                          {date.getDate()}
                        </span>
                        <span className="block text-[11px] opacity-80">{getMonthShort(date)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Время */}
              <div>
                <label className="block text-xs font-semibold text-[#5B5650] mb-2">
                  Оберіть час
                </label>
                {availableTimesForSelectedDate.length > 0 ? (
                  <div className="flex gap-2 overflow-x-auto pb-2 custom-scroll snap-x">
                    {availableTimesForSelectedDate.map((time) => {
                      const isSelected = formData.time === time;
                      return (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setFormData({ ...formData, time })}
                          className={`shrink-0 snap-start px-4 py-2.5 rounded-xl border text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#A34A28] border-[#A34A28] text-white'
                              : 'bg-white border-[#232521]/10 text-[#232521] hover:border-[#A34A28]'
                          }`}
                        >
                          {time}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#A34A28] font-medium">
                    На цю дату вільного часу вже немає. Оберіть наступний день.
                  </p>
                )}
              </div>

              {/* Количество гостей */}
              <div className="relative z-20">
                <label className="block text-xs font-semibold text-[#5B5650] mb-2">
                  Кількість гостей
                </label>
                <button
                  type="button"
                  onClick={() => setIsGuestDropdownOpen(!isGuestDropdownOpen)}
                  aria-expanded={isGuestDropdownOpen}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#232521]/12 text-sm font-semibold text-[#232521] flex items-center justify-between cursor-pointer"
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
                  <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl bg-white border border-[#232521]/12 shadow-lg overflow-hidden z-30">
                    {GUEST_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, guests: option });
                          setIsGuestDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 text-sm font-medium border-b border-[#232521]/6 last:border-0 cursor-pointer transition-colors ${
                          formData.guests === option
                            ? 'bg-[#F6F2EB] text-[#A34A28] font-semibold'
                            : 'text-[#232521] hover:bg-[#F6F2EB]/60'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Контактные данные */}
              <div className="space-y-3">
                <div>
                  <label htmlFor="resto-name" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                    Ваше ім’я
                  </label>
                  <input
                    id="resto-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Наприклад, Олександр"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="resto-phone" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                    Телефон
                  </label>
                  <input
                    id="resto-phone"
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
              </div>

              {/* Согласие с явной валидацией при клике */}
              <div
                className={`rounded-xl p-2.5 transition-colors ${
                  agreeError ? 'bg-red-50 border border-red-300' : ''
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="privacy-resto"
                    checked={isAgreed}
                    onChange={(e) => {
                      setIsAgreed(e.target.checked);
                      if (e.target.checked) setAgreeError(false);
                    }}
                    className="w-4 h-4 mt-0.5 rounded accent-[#A34A28] cursor-pointer"
                  />
                  <label htmlFor="privacy-resto" className="text-xs text-[#5B5650] leading-relaxed">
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

              {bookingError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {bookingError}
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessing || availableTimesForSelectedDate.length === 0}
                className="w-full py-3.5 rounded-xl bg-[#A34A28] text-white text-sm font-semibold hover:bg-[#8A3B1E] active:scale-[0.96] transition-[background-color,transform] flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={17} className="animate-spin" /> Надсилаємо заявку...
                  </>
                ) : (
                  'Підтвердити бронювання'
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 size={32} strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-handwritten text-3xl text-[#A34A28]">Готово</p>
              <h3 className="font-display text-xl font-semibold text-[#232521] mt-1">
                Заявку прийнято
              </h3>
              <p className="text-sm text-[#5B5650] mt-2">
                Адміністратор ресторану зв’яжеться з вами для підтвердження столика.
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#232521]/8 text-sm space-y-1">
              <p className="text-xs text-[#5B5650]">Чекаємо на вас</p>
              <p className="font-bold text-[#A34A28] tabular-nums">
                {formData.date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })} о{' '}
                {formData.time}
              </p>
              <p className="text-[#232521] font-medium">Компанія: {formData.guests}</p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-3.5 rounded-xl bg-[#232521] text-[#F6F2EB] text-sm font-semibold hover:bg-[#A34A28] transition-colors cursor-pointer"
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
