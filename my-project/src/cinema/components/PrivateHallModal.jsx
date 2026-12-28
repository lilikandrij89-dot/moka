import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { CheckCircle2, ChevronDown, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, db } from '../../shared/firebase';
import { CONTACTS } from '../../shared/data';
import { formatPhoneInput, isValidUkrainianPhone, toDateInputValue } from '../../shared/helpers';
import { notifyBookingWebhook } from '../../shared/notifications';
import ModalShell from '../../shared/components/ModalShell';
import PrivacyModal from '../../shared/components/PrivacyModal';

const GUEST_TIERS = [
  { label: 'До 10', value: 10 },
  { label: '10–20', value: 16 },
  { label: '20–30', value: 25 },
];

const OCCASIONS = [
  'Оренда залу',
  'День народження',
  'Компанія друзів',
  'Сімейний перегляд',
  'Корпоратив',
  'Романтичний вечір',
];

const INITIAL_FORM = () => ({
  name: '',
  phone: '+380',
  date: toDateInputValue(new Date()),
  time: '18:00',
  guests: 16,
  occasion: OCCASIONS[0],
  comment: '',
});

export default function PrivateHallModal({ isOpen, onClose }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [showDetails, setShowDetails] = useState(false);
  const [isAgreed, setIsAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isDone, setIsDone] = useState(false);

  const handleClose = () => {
    setFormData(INITIAL_FORM());
    setShowDetails(false);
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
    const guestsNum = Math.min(30, Math.max(1, Number(formData.guests) || 12));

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
        time: formData.time || '18:00',
        guests: guestsNum,
        occasion: formData.occasion || OCCASIONS[0],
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
        maxWidthClass="max-w-md"
        panelClassName="!bg-[#DFDACF] !rounded-t-[1.75rem] sm:!rounded-[2rem] flex flex-col max-h-[92dvh]"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3.5 bg-[#DFDACF] border-b border-[#232521]/10">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A34A28]">
              Усі 30 крісел для вашої компанії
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
          <div className="p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 size={28} />
            </div>
            <div>
              <p className="font-handwritten text-3xl text-[#A34A28]">Дякуємо!</p>
              <h4 className="text-lg font-extrabold text-[#232521] mt-1">
                Передзвонимо протягом години
              </h4>
              <p className="text-sm text-[#5B5650] mt-2 leading-relaxed">
                Узгодимо фільм, час та вартість за номером{' '}
                <strong className="text-[#232521] tabular-nums">{formData.phone}</strong>.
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
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-3.5 custom-scroll"
            >
              <p className="text-xs text-[#232521]/75 leading-relaxed">
                Залиште номер — зателефонуємо й узгодимо фільм та вартість. Або одразу телефонуйте{' '}
                <a
                  href={CONTACTS.cinemaPhoneHref}
                  className="text-[#A34A28] font-bold underline whitespace-nowrap tabular-nums"
                >
                  {CONTACTS.cinemaPhoneDisplay}
                </a>
                .
              </p>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hall-name" className="block text-xs font-semibold text-[#5B5650] mb-1">
                    Ваше ім’я
                  </label>
                  <input
                    id="hall-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Олексій"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                  />
                </div>
                <div>
                  <label htmlFor="hall-phone" className="block text-xs font-semibold text-[#5B5650] mb-1">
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
                    className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border text-base sm:text-sm font-medium tabular-nums ${
                      phoneError ? 'border-red-500' : 'border-[#232521]/15 focus:border-[#A34A28]'
                    }`}
                  />
                  {phoneError && (
                    <p className="mt-1 text-[11px] font-medium text-red-600">{phoneError}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hall-date" className="block text-xs font-semibold text-[#5B5650] mb-1">
                    Дата
                  </label>
                  <input
                    id="hall-date"
                    type="date"
                    required
                    min={toDateInputValue(new Date())}
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
                  />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-[#5B5650] mb-1">Гостей</span>
                  <div className="grid grid-cols-3 gap-1">
                    {GUEST_TIERS.map((tier) => {
                      const active = formData.guests === tier.value;
                      return (
                        <button
                          key={tier.value}
                          type="button"
                          onClick={() => setFormData({ ...formData, guests: tier.value })}
                          className={`tactile min-h-[44px] px-1 rounded-xl text-[11px] font-extrabold border cursor-pointer tabular-nums ${
                            active
                              ? 'bg-[#232521] border-[#232521] text-[#DFDACF]'
                              : 'bg-white border-[#232521]/15 text-[#232521] hover:border-[#A34A28]'
                          }`}
                        >
                          {tier.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDetails((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A34A28] hover:text-[#232521] cursor-pointer py-1 transition-colors"
              >
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-150 ${showDetails ? 'rotate-180' : ''}`}
                />
                {showDetails ? 'Сховати деталі' : 'Додати час, привід або фільм (необов’язково)'}
              </button>

              {showDetails && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="hall-time" className="block text-xs font-semibold text-[#5B5650] mb-1">
                        Бажаний час
                      </label>
                      <input
                        id="hall-time"
                        type="time"
                        value={formData.time}
                        onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="hall-occasion" className="block text-xs font-semibold text-[#5B5650] mb-1">
                        Привід
                      </label>
                      <select
                        id="hall-occasion"
                        value={formData.occasion}
                        onChange={(e) => setFormData({ ...formData, occasion: e.target.value })}
                        className="w-full min-h-[44px] px-2.5 py-2 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-xs font-medium"
                      >
                        {OCCASIONS.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <textarea
                    id="hall-comment"
                    rows={2}
                    maxLength={500}
                    value={formData.comment}
                    onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                    placeholder="Який фільм бажаєте або чи потрібен фуршет з ресторану"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-xs font-medium resize-none"
                  />
                </div>
              )}

              <div className={`rounded-xl p-2 ${agreeError ? 'bg-red-50 border border-red-300' : ''}`}>
                <div className="flex items-center gap-2.5">
                  <input
                    id="privacy-hall"
                    type="checkbox"
                    checked={isAgreed}
                    onChange={(e) => {
                      setIsAgreed(e.target.checked);
                      if (e.target.checked) setAgreeError(false);
                    }}
                    className="w-4.5 h-4.5 accent-[#A34A28] rounded shrink-0 cursor-pointer"
                  />
                  <label htmlFor="privacy-hall" className="text-xs text-[#5B5650] leading-snug">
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
                  <p className="mt-1 pl-7 text-xs font-semibold text-red-700">
                    Поставте галочку для підтвердження згоди
                  </p>
                )}
              </div>
            </form>

            <div className="shrink-0 px-5 pt-3 pb-safe bg-white border-t border-[#232521]/10">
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
                  'Передзвоніть мені'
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
