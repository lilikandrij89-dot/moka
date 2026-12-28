import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { CheckCircle2, Loader2, Sparkles, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, db } from '../../shared/firebase';
import { CONTACTS } from '../../shared/data';
import { formatPhoneInput, isValidUkrainianPhone, toDateInputValue } from '../../shared/helpers';
import { notifyBookingWebhook } from '../../shared/notifications';
import ModalShell from '../../shared/components/ModalShell';
import PrivacyModal from '../../shared/components/PrivacyModal';

const OCCASIONS = [
  'День народження',
  'Компанія друзів',
  'Сімейний перегляд',
  'Корпоратив',
  'Освідчення / романтичний вечір',
  'Інше',
];

const INITIAL_FORM = () => ({
  name: '',
  phone: '+380',
  date: toDateInputValue(new Date()),
  time: '18:00',
  guests: 12,
  occasion: OCCASIONS[0],
  comment: '',
});

export default function PrivateHallModal({ isOpen, onClose }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [isAgreed, setIsAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isDone, setIsDone] = useState(false);

  const handleClose = () => {
    setFormData(INITIAL_FORM());
    setIsAgreed(false);
    setAgreeError(false);
    setError('');
    setPhoneError('');
    setIsDone(false);
    setIsPrivacyOpen(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPhoneError('');

    if (!isAgreed) {
      setAgreeError(true);
      return;
    }
    setAgreeError(false);

    if (!formData.name.trim()) {
      setError("Введіть ваше ім'я");
      return;
    }
    if (!isValidUkrainianPhone(formData.phone)) {
      setPhoneError('Введіть коректний номер (+380XXXXXXXXX)');
      return;
    }
    const guestsNum = Math.min(30, Math.max(1, Number(formData.guests) || 1));

    setIsSubmitting(true);
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        const cred = await signInAnonymously(auth);
        currentUser = cred.user;
      }

      const payload = {
        userId: currentUser.uid,
        name: formData.name.trim(),
        phone: formData.phone,
        date: formData.date,
        time: formData.time,
        guests: guestsNum,
        occasion: formData.occasion,
        comment: formData.comment.trim().slice(0, 500),
        status: 'new',
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'hall_rentals'), payload);
      await notifyBookingWebhook('hall_rental', {
        name: payload.name,
        phone: payload.phone,
        date: payload.date,
        time: payload.time,
        guests: payload.guests,
        occasion: payload.occasion,
        comment: payload.comment,
      });

      setIsDone(true);
      toast.success('Заявку на оренду залу надіслано');
    } catch (err) {
      console.error('Hall rental error:', err);
      setError('Не вдалося надіслати заявку. Спробуйте ще раз або зателефонуйте нам.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <ModalShell
        isOpen={isOpen}
        onClose={handleClose}
        hideFloatingClose
        title="Зал для своїх — оренда кінозалу MOKA"
        maxWidthClass="max-w-xl"
        panelClassName="!bg-[#DFDACF] !rounded-t-[1.75rem] sm:!rounded-[2rem] flex flex-col max-h-[94dvh] sm:max-h-[90vh]"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#DFDACF] border-b border-[#232521]/10">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A34A28]">
              Усі 30 крісел тільки для вас
            </p>
            <h3 className="text-lg font-extrabold text-[#232521] leading-tight">
              Зал для своїх
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрити вікно"
            className="tactile w-11 h-11 rounded-full bg-white text-[#232521] hover:bg-[#A34A28] hover:text-white border border-[#232521]/10 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {isDone ? (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-6 sm:p-10 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 size={32} />
            </div>
            <div>
              <p className="font-handwritten text-3xl text-[#A34A28]">Дякуємо!</p>
              <h4 className="text-xl font-extrabold text-[#232521] mt-1">
                Заявку на оренду залу отримано
              </h4>
              <p className="text-sm text-[#5B5650] mt-2 leading-relaxed">
                Адміністратор зв’яжеться з вами за номером{' '}
                <strong className="text-[#232521] tabular-nums">{formData.phone}</strong>,
                щоб узгодити фільм, дату та деталі.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="tactile w-full min-h-[48px] rounded-xl bg-[#232521] text-[#DFDACF] text-sm font-extrabold hover:bg-[#A34A28] hover:text-white cursor-pointer transition-colors"
            >
              Повернутися на афішу
            </button>
          </div>
        ) : (
          <>
            <form
              id="private-hall-form"
              onSubmit={handleSubmit}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 custom-scroll"
            >
              <div className="bg-[#232521] text-[#DFDACF] p-4 rounded-2xl flex items-start gap-3">
                <Sparkles size={18} className="text-[#D97952] shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm leading-relaxed">
                  Орендуйте весь камерний зал на 30 преміальних крісел для дня народження,
                  зустрічі з друзями або корпоративу. Ціну й фільм узгодимо по телефону{' '}
                  <a
                    href={CONTACTS.cinemaPhoneHref}
                    className="text-[#D97952] font-bold underline whitespace-nowrap"
                  >
                    {CONTACTS.cinemaPhoneDisplay}
                  </a>
                  .
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold rounded-xl px-4 py-2.5">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="hall-name" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                    Ваше ім’я
                  </label>
                  <input
                    id="hall-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Наприклад, Олексій"
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="hall-phone" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                    Телефон
                  </label>
                  <input
                    id="hall-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => {
                      setFormData({ ...formData, phone: formatPhoneInput(e.target.value) });
                      if (phoneError) setPhoneError('');
                    }}
                    placeholder="+380950000000"
                    className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white border text-base sm:text-sm font-medium tabular-nums ${
                      phoneError ? 'border-red-500' : 'border-[#232521]/15 focus:border-[#A34A28]'
                    }`}
                  />
                  {phoneError && (
                    <p className="mt-1 text-xs font-medium text-red-600">{phoneError}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                <div className="col-span-3 sm:col-span-1">
                  <label htmlFor="hall-date" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                    Дата
                  </label>
                  <input
                    id="hall-date"
                    type="date"
                    required
                    min={toDateInputValue(new Date())}
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full min-h-[46px] px-3 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="hall-time" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                    Бажаний час
                  </label>
                  <input
                    id="hall-time"
                    type="time"
                    required
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="w-full min-h-[46px] px-3 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium tabular-nums"
                  />
                </div>
                <div className="col-span-1">
                  <label htmlFor="hall-guests" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                    Гостей
                  </label>
                  <input
                    id="hall-guests"
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={formData.guests}
                    onChange={(e) => setFormData({ ...formData, guests: e.target.value })}
                    className="w-full min-h-[46px] px-3 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-bold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="hall-occasion" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                  Привід
                </label>
                <select
                  id="hall-occasion"
                  value={formData.occasion}
                  onChange={(e) => setFormData({ ...formData, occasion: e.target.value })}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                >
                  {OCCASIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hall-comment" className="block text-xs font-semibold text-[#5B5650] mb-1.5">
                  Побажання або фільм (необов’язково)
                </label>
                <textarea
                  id="hall-comment"
                  rows={2}
                  maxLength={500}
                  value={formData.comment}
                  onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                  placeholder="Наприклад: хочемо мультфільм для дітей або вечірній показ + фуршет з ресторану"
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium resize-none"
                />
              </div>

              <div className={`rounded-xl p-2.5 ${agreeError ? 'bg-red-50 border border-red-300' : ''}`}>
                <div className="flex items-start gap-3">
                  <input
                    id="privacy-hall"
                    type="checkbox"
                    checked={isAgreed}
                    onChange={(e) => {
                      setIsAgreed(e.target.checked);
                      if (e.target.checked) setAgreeError(false);
                    }}
                    className="w-5 h-5 mt-0.5 accent-[#A34A28] rounded shrink-0 cursor-pointer"
                  />
                  <label htmlFor="privacy-hall" className="text-xs text-[#5B5650] leading-relaxed">
                    Погоджуюсь із{' '}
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
                    Поставте галочку для підтвердження згоди
                  </p>
                )}
              </div>
            </form>

            <div className="shrink-0 px-4 sm:px-6 pt-3 pb-safe bg-white border-t border-[#232521]/10">
              <button
                type="submit"
                form="private-hall-form"
                disabled={isSubmitting}
                className="tactile w-full min-h-[48px] rounded-xl bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" /> Надсилаємо...
                  </>
                ) : (
                  'Надіслати заявку на оренду залу'
                )}
              </button>
            </div>
          </>
        )}
      </ModalShell>

      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
    </>
  );
}
