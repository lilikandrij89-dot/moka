import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  Baby,
  Clock,
  Film,
  Gamepad2,
  MapPin,
  Phone,
  Puzzle,
  TabletSmartphone,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions, USE_SERVER_BOOKING } from '../../shared/firebase';
import {
  COLORS,
  CONTACTS,
  FEATURED_EVENT,
  getActivePromoEvents,
  GUEST_OPTIONS,
  HOLIDAY_HOURS,
  isFeaturedEventActive,
  isHolidayHoursActive,
  KIDS_ROOM_IMAGES,
  MENU_TABS,
  MOKA_PHOTOS,
  PAST_EVENTS,
} from '../../shared/data';
import {
  formatPhoneInput,
  generateDates,
  getAvailableTimesForDate,
  isMovieActiveOnDate,
  isSessionPast,
  isValidUkrainianPhone,
  parseLocalDate,
  toDateInputValue,
  toSessionDateKey,
} from '../../shared/helpers';
import { notifyBookingWebhook } from '../../shared/notifications';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import BookingModal from '../components/BookingModal';
import MokaWordmark from '../../shared/components/MokaWordmark';
import HorizontalScroller from '../../shared/components/HorizontalScroller';

function GalleryImage({ src, alt, className, onOpen, priority = false }) {
  return (
    <button
      type="button"
      className={`relative group cursor-pointer overflow-hidden block w-full text-left ${className}`}
      onClick={() => onOpen({ src, alt })}
      aria-label={`Відкрити фото: ${alt}`}
    >
      <div className="absolute inset-0 bg-[#A34A28]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 flex items-center justify-center">
        <span className="text-white font-handwritten text-4xl transform scale-75 group-hover:scale-100 transition-transform duration-300 drop-shadow-lg">
          Відкрити
        </span>
      </div>
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
      />
    </button>
  );
}

export default function Restaurant() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [scheduleDates] = useState(() => generateDates(10));
  const [galleryPhoto, setGalleryPhoto] = useState(null);
  const [activeMenuTab, setActiveMenuTab] = useState(MENU_TABS[0].id);
  const [showAllPastEvents, setShowAllPastEvents] = useState(false);
  const [todaySessions, setTodaySessions] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [bookingModal, setBookingModal] = useState({ isOpen: false, step: 1, eventTitle: '' });
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isGuestDropdownOpen, setIsGuestDropdownOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '+380',
    date: scheduleDates[0],
    time: '19:00',
    guests: GUEST_OPTIONS[0],
  });

  useEffect(() => {
    document.title = 'Ресторан MOKA — Смачна їжа та затишна атмосфера | Маршинці';
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute(
        'content',
        'Затишний ресторан MOKA в с. Маршинці (Чернівецька область). Смачне меню, сучасна дитяча кімната з нянею, стильна атмосфера. Бронюйте столик онлайн!'
      );
    }
    if (window.location.hash) {
      const id = window.location.hash.slice(1);
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error('Auth Error:', error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // Автоматичне приховування акцій та подій, щойно минає їхній expiresAt (навіть без перезавантаження вкладки)
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Живий віджет «Сьогодні в кіно» на сторінці ресторану (лінивий запит до Firestore)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { getDocs } = await import('firebase/firestore');
        const snap = await getDocs(collection(db, 'movies'));
        if (!active) return;
        const today = new Date();
        const dateKey = toSessionDateKey(today);
        const list = [];
        for (const docSnap of snap.docs) {
          const m = { id: docSnap.id, ...docSnap.data() };
          if (m.isHidden || !isMovieActiveOnDate(m, today)) continue;
          for (const time of Array.isArray(m.sessions) ? m.sessions : []) {
            list.push({
              movieId: m.id,
              title: m.title,
              time,
              dateKey,
              isPast: isSessionPast(today, time),
            });
          }
        }
        list.sort((a, b) => a.time.localeCompare(b.time));
        const upcoming = list.filter((s) => !s.isPast);
        setTodaySessions(upcoming.length > 0 ? upcoming : list);
      } catch {
        // Безпечно пропускаємо, якщо мережа недоступна
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          setIsScrolled((prev) => (prev !== (y > 50) ? y > 50 : prev));
          setShowBackToTop((prev) => (prev !== (y > 500) ? y > 500 : prev));

          const sections = ['about', 'philosophy', 'menu', 'kids', 'atmosphere', 'contacts'];
          const scrollPosition = y + 300;

          for (const section of sections) {
            const element = document.getElementById(section);
            if (element) {
              const offsetTop = element.offsetTop;
              const offsetBottom = offsetTop + element.offsetHeight;
              if (scrollPosition >= offsetTop && scrollPosition < offsetBottom) {
                setActiveSection((prev) => (prev !== section ? section : prev));
                break;
              }
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!galleryPhoto) return undefined;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => setGalleryPhoto(null), 10000);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setGalleryPhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [galleryPhoto]);

  const scrollToSection = (e, sectionId) => {
    e.preventDefault();
    const element = document.getElementById(sectionId);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
    setIsMenuOpen(false);
  };

  const openBooking = (preset = null) => {
    const hasPreset = preset && typeof preset.date === 'string';
    let defaultDate = scheduleDates[0];
    let targetTime = null;
    let eventTitle = '';

    if (hasPreset) {
      const parsed = parseLocalDate(preset.date);
      if (parsed) {
        const matched = scheduleDates.find(
          (d) => toDateInputValue(d) === toDateInputValue(parsed)
        );
        defaultDate = matched || parsed;
      }
      if (preset.time) {
        targetTime = preset.time;
      }
      if (preset.eventTitle) {
        eventTitle = preset.eventTitle;
      }
    }

    let dateSlots = getAvailableTimesForDate(defaultDate);
    let validTimes = dateSlots.filter((t) => !isSessionPast(defaultDate, t));
    if (!hasPreset && validTimes.length === 0 && scheduleDates.length > 1) {
      defaultDate = scheduleDates[1];
      dateSlots = getAvailableTimesForDate(defaultDate);
      validTimes = dateSlots.filter((t) => !isSessionPast(defaultDate, t));
    }

    const chosenTime =
      targetTime && validTimes.includes(targetTime)
        ? targetTime
        : validTimes.length > 0
          ? validTimes[0]
          : dateSlots[0];

    setFormData((prev) => ({
      ...prev,
      date: defaultDate,
      time: chosenTime,
    }));

    setBookingModal({ isOpen: true, step: 1, eventTitle });
    setBookingError('');
    setPhoneError('');
    setIsGuestDropdownOpen(false);
  };

  // Авто-відкриття форми броні столика при переході з /cinema («Спершу вечеря?» -> ?book=1)
  useEffect(() => {
    if (searchParams.get('book') !== '1') return undefined;
    const timer = setTimeout(() => {
      openBooking();
      setSearchParams({}, { replace: true });
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const closeBooking = () => {
    setBookingModal({ isOpen: false, step: 1, eventTitle: '' });
    setFormData({
      name: '',
      phone: '+380',
      date: scheduleDates[0],
      time: '19:00',
      guests: GUEST_OPTIONS[0],
    });
    setIsGuestDropdownOpen(false);
    setBookingError('');
    setPhoneError('');
  };

  const handleDateChange = (newDate) => {
    const dateSlots = getAvailableTimesForDate(newDate);
    const validTimes = dateSlots.filter((t) => !isSessionPast(newDate, t));
    const newTime = validTimes.includes(formData.time)
      ? formData.time
      : validTimes.length > 0
        ? validTimes[0]
        : dateSlots[0];
    setFormData({ ...formData, date: newDate, time: newTime });
  };

  const handlePhoneChange = (e) => {
    setFormData({ ...formData, phone: formatPhoneInput(e.target.value) });
    if (phoneError) setPhoneError('');
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setPhoneError('');

    if (!formData.name.trim()) return setBookingError("Введіть ваше ім'я");
    if (!isValidUkrainianPhone(formData.phone)) {
      return setPhoneError('Введіть коректний номер (+380XXXXXXXXX)');
    }
    if (isSessionPast(formData.date, formData.time)) {
      return setBookingError('Цей час вже минув!');
    }
    if (!getAvailableTimesForDate(formData.date).includes(formData.time)) {
      return setBookingError('На цей час бронювання недоступне за графіком роботи.');
    }

    setIsProcessing(true);

    try {
      let currentUser = user || auth.currentUser;
      if (!currentUser) {
        const cred = await signInAnonymously(auth);
        currentUser = cred.user;
      }

      const formattedDate = toDateInputValue(formData.date);

      if (USE_SERVER_BOOKING) {
        const createRestoBooking = httpsCallable(functions, 'createRestaurantBooking');
        await createRestoBooking({
          name: formData.name.trim(),
          phone: formData.phone,
          date: formattedDate,
          time: formData.time,
          guests: formData.guests,
        });
      } else {
        await addDoc(collection(db, 'restaurant_bookings'), {
          userId: currentUser.uid,
          name: formData.name.trim(),
          phone: formData.phone,
          date: formattedDate,
          time: formData.time,
          guests: formData.guests,
          createdAt: serverTimestamp(),
          status: 'new',
        });

        await notifyBookingWebhook('restaurant_booking', {
          name: formData.name.trim(),
          phone: formData.phone,
          date: formattedDate,
          time: formData.time,
          guests: formData.guests,
        });
      }

      setBookingModal({ isOpen: true, step: 2 });
    } catch (error) {
      console.error('Booking Error:', error);
      setBookingError(
        error?.message || 'Сталася помилка. Спробуйте ще раз або зателефонуйте нам.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const showFeaturedEvent = isFeaturedEventActive(nowMs);
  const showHolidayHours = isHolidayHoursActive(nowMs);
  const activePromoEvents = getActivePromoEvents(nowMs);
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const currentMenuTab = MENU_TABS.find((tab) => tab.id === activeMenuTab) || MENU_TABS[0];

  return (
    <div
      className="min-h-screen font-smooth selection:bg-[#A34A28] selection:text-white flex flex-col relative overflow-x-hidden"
      style={{ backgroundColor: COLORS.beige, color: COLORS.dark }}
    >
      <Navbar
        isScrolled={isScrolled}
        showCta={showBackToTop}
        activeSection={activeSection}
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
        scrollToSection={scrollToSection}
        openBooking={openBooking}
        scrollToTop={scrollToTop}
      />

      <main>
        {/* 3-СЕКУНДНИЙ HERO: на мобільному — фото залу на фоні тексту + 1 головна кнопка; на десктопі — 2 колонки */}
        <section
          id="about"
          className="lg:min-h-[100svh] flex items-center pt-18 pb-8 md:pt-24 md:pb-14 lg:pt-32 lg:pb-20 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto animate-fade-in-up"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
            <div className="lg:col-span-6 relative rounded-[2rem] lg:rounded-none overflow-hidden lg:overflow-visible shadow-2xl lg:shadow-none border-4 border-white/85 lg:border-0 min-h-[465px] sm:min-h-[520px] lg:min-h-0 flex flex-col justify-end lg:block p-5 sm:p-8 lg:p-0 text-left">
              {/* Фонове фото інтер'єру на мобільному та планшеті (< lg) */}
              <div className="lg:hidden absolute inset-0 z-0">
                <img
                  src={MOKA_PHOTOS.hall}
                  alt="Основний зал ресторану MOKA у Маршинцях"
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#232521]/95 via-[#232521]/58 to-[#232521]/20" />
                <div className="absolute top-3.5 left-3.5 sm:top-5 sm:left-5 inline-flex items-center gap-2 bg-[#232521]/82 backdrop-blur-md border border-[#DFDACF]/20 rounded-full px-3.5 py-1.5 text-[11px] font-bold text-[#DFDACF] tabular-nums">
                  <Clock size={13} className="text-[#D97952] shrink-0" />
                  <span>Щодня {CONTACTS.hours} · ТРЦ «Mary-Gio»</span>
                </div>
              </div>

              <div className="relative z-10">
                {showFeaturedEvent && (
                  <button
                    type="button"
                    onClick={(e) => scrollToSection(e, 'events')}
                    className="tactile mb-3.5 max-w-full inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#A34A28] lg:bg-[#232521] hover:bg-[#8A3B1E] text-white text-[11px] sm:text-xs font-extrabold shadow-sm cursor-pointer transition-colors"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#DFDACF] shrink-0" aria-hidden="true" />
                    <span className="tabular-nums whitespace-nowrap shrink-0">
                      {FEATURED_EVENT.shortDate}
                    </span>
                    <span className="truncate">«{FEATURED_EVENT.title}»</span>
                    <ArrowRight size={13} className="shrink-0" />
                  </button>
                )}

                <h1 className="text-[clamp(1.75rem,7vw,3.45rem)] font-extrabold tracking-[-0.03em] leading-[1.12] text-white lg:text-[#232521] text-balance">
                  Ресторан <MokaWordmark className="text-[#D97952] lg:text-[#A34A28]" /> —<br />
                  коли їжа має{' '}
                  <span className="relative inline-block mt-1 px-3.5 py-0.5 whitespace-nowrap">
                    <span className="relative z-10">ЕМОЦІЮ</span>
                    <svg
                      className="absolute -inset-x-2 -inset-y-1.5 w-[calc(100%+16px)] h-[calc(100%+12px)] z-0 pointer-events-none text-[#D97952] lg:text-[#A34A28]"
                      viewBox="0 0 240 82"
                      preserveAspectRatio="none"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M14 48C10 18 74 5 144 8C202 11 232 28 224 52C216 74 134 78 68 73C24 70 6 56 16 34"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>

                <p className="font-handwritten text-2xl sm:text-4xl text-[#D97952] lg:text-[#A34A28] mt-2.5 sm:mt-4 mb-3 lg:mb-4 leading-tight">
                  ...відчуй смак справжніх моментів
                </p>

                <p className="text-xs sm:text-base lg:text-lg text-[#DFDACF]/90 lg:text-[#232521]/80 max-w-[48ch] leading-relaxed mb-5 lg:mb-6">
                  Відкрита кухня з піччю на дровах, авторський бар і простора дитяча кімната з нянею —
                  усе, щоб ваш обід або вечір у Маршинцях був теплим та спокійним.
                </p>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 lg:mb-8">
                  <button
                    type="button"
                    onClick={openBooking}
                    className="tactile btn-shine min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-sm font-extrabold tracking-wide shadow-[0_10px_25px_rgba(163,74,40,0.35)] cursor-pointer"
                  >
                    Забронювати столик <ArrowRight size={17} />
                  </button>
                  <a
                    href={CONTACTS.menuUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden lg:inline-flex tactile min-h-[48px] items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#232521] hover:text-[#DFDACF] text-[#232521] border border-[#232521]/15 text-sm font-extrabold tracking-wide"
                  >
                    Переглянути меню <ArrowRight size={15} />
                  </a>
                </div>

                <div className="hidden lg:flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 border-t border-[#232521]/15 text-sm font-bold text-[#232521]/75 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={15} className="text-[#A34A28]" /> Щодня {CONTACTS.hours}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} className="text-[#A34A28]" /> ТРЦ «Mary-Gio»
                  </span>
                  <a
                    href={CONTACTS.restaurantPhoneHref}
                    className="min-h-[44px] inline-flex items-center gap-1.5 hover:text-[#A34A28] transition-colors"
                  >
                    <Phone size={15} className="text-[#A34A28]" /> {CONTACTS.restaurantPhoneDisplay}
                  </a>
                </div>
              </div>
            </div>

            <div className="hidden lg:grid lg:col-span-6 grid-cols-12 gap-5 items-start">
              <div className="col-span-7">
                <GalleryImage
                  src={MOKA_PHOTOS.hall}
                  alt="Основний зал ресторану MOKA у Маршинцях"
                  className="rounded-[2.25rem] aspect-[4/5] border-4 border-white shadow-lg"
                  onOpen={setGalleryPhoto}
                  priority
                />
              </div>
              <div className="col-span-5 pt-12">
                <GalleryImage
                  src={MOKA_PHOTOS.openKitchen}
                  alt="Відкрита кухня та піч на дровах у ресторані MOKA"
                  className="rounded-[2.25rem] aspect-[3/4] border-4 border-white shadow-lg"
                  onOpen={setGalleryPhoto}
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* ПОДІЇ ТА АКЦІЇ «СКОРО» (кожна автоматично приховується після своєї дати) */}
        {(showFeaturedEvent || showHolidayHours || activePromoEvents.length > 0) && (
          <section
            id="events"
            className="scroll-mt-24 px-3 sm:px-6 lg:px-8 pb-10 md:pb-14 max-w-7xl mx-auto space-y-5"
          >
            {showHolidayHours && (
              <div className="bg-white rounded-2xl sm:rounded-full px-4 sm:px-6 py-3 border border-[#232521]/10 shadow-sm flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm text-[#232521]">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-[#A34A28]">
                  <Clock size={15} /> Святковий графік:
                </span>
                <span className="font-bold tabular-nums">
                  31.12 · <strong>{HOLIDAY_HOURS['2026-12-31'].label}</strong>{' '}
                  <span className="text-[#232521]/65 font-medium">(безкоштовна доставка)</span>
                </span>
                <span className="hidden sm:inline text-[#232521]/25" aria-hidden="true">|</span>
                <span className="font-bold tabular-nums">
                  01.01 · <strong>{HOLIDAY_HOURS['2027-01-01'].label}</strong>
                </span>
              </div>
            )}
            {showFeaturedEvent && (
              <div className="bg-[#232521] text-[#DFDACF] rounded-[2rem] md:rounded-[2.75rem] p-4 sm:p-7 md:p-9 shadow-xl border border-[#232521]/10 grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 items-center">
                <div className="md:col-span-4">
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryPhoto({
                        src: FEATURED_EVENT.image,
                        alt: `${FEATURED_EVENT.title} — ${FEATURED_EVENT.shortDate}`,
                      })
                    }
                    aria-label={`Збільшити афішу: ${FEATURED_EVENT.title}`}
                    className="block w-full max-w-[260px] md:max-w-none mx-auto rounded-2xl overflow-hidden border-2 border-[#DFDACF]/20 shadow-lg cursor-pointer group"
                  >
                    <img
                      src={FEATURED_EVENT.image}
                      alt={`Афіша події «${FEATURED_EVENT.title}» ${FEATURED_EVENT.shortDate}`}
                      loading="eager"
                      className="w-full h-auto object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </button>
                </div>

                <div className="md:col-span-8 text-left space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#A34A28] text-white text-xs font-extrabold tabular-nums">
                      {FEATURED_EVENT.shortDate}
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#DFDACF]/12 border border-[#DFDACF]/20 text-[#DFDACF] text-xs font-bold">
                      {FEATURED_EVENT.badge}
                    </span>
                  </div>

                  <div>
                    <p className="font-handwritten text-2xl sm:text-3xl text-[#D97952] leading-none mb-1">
                      {FEATURED_EVENT.subtitle}
                    </p>
                    <h2 className="text-2xl sm:text-4xl font-extrabold tracking-[-0.03em] text-white">
                      {FEATURED_EVENT.title}
                    </h2>
                  </div>

                  <p className="text-sm sm:text-base text-[#DFDACF]/85 leading-relaxed max-w-[54ch]">
                    {FEATURED_EVENT.description}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {FEATURED_EVENT.highlights.map((item) => (
                      <span
                        key={item}
                        className="px-3 py-1.5 rounded-xl bg-[#DFDACF]/10 border border-[#DFDACF]/15 text-xs font-semibold text-white"
                      >
                        {item}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        openBooking({
                          date: FEATURED_EVENT.bookingDate,
                          time: FEATURED_EVENT.bookingTime,
                          eventTitle: FEATURED_EVENT.title,
                        })
                      }
                      className="tactile btn-shine min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-sm font-extrabold cursor-pointer shadow-lg"
                    >
                      Забронювати столик <ArrowRight size={16} />
                    </button>
                    <a
                      href={FEATURED_EVENT.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tactile min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-transparent border border-[#DFDACF]/30 hover:border-white text-[#DFDACF] hover:text-white text-xs sm:text-sm font-bold"
                    >
                      Детальніше в Instagram →
                    </a>
                  </div>
                </div>
              </div>
            )}

            {activePromoEvents.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
                {activePromoEvents.map((ev) => (
                  <article
                    key={ev.id}
                    className="bg-white rounded-[2rem] p-4 sm:p-5 border border-[#232521]/10 shadow-sm flex flex-col sm:flex-row gap-4 sm:gap-5 items-stretch"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryPhoto({ src: ev.image, alt: `${ev.title} — ${ev.shortDate}` })
                      }
                      aria-label={`Збільшити афішу: ${ev.title}`}
                      className="w-full sm:w-36 md:w-40 aspect-[3/4] rounded-2xl overflow-hidden shrink-0 bg-[#232521] cursor-pointer group mx-auto sm:mx-0 max-w-[240px] sm:max-w-none"
                    >
                      <img
                        src={ev.image}
                        alt={ev.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                      />
                    </button>

                    <div className="flex-1 flex flex-col justify-between text-left gap-3">
                      <div className="space-y-1.5">
                        <p className="font-handwritten text-2xl text-[#A34A28] leading-none">
                          {ev.shortDate}
                        </p>
                        <h3 className="text-lg sm:text-xl font-extrabold text-[#232521] leading-snug">
                          {ev.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#232521]/78 leading-relaxed">
                          {ev.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {ev.actionType === 'call' ? (
                          <a
                            href={CONTACTS.restaurantPhoneHref}
                            className="tactile min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#232521] hover:bg-[#A34A28] text-[#DFDACF] hover:text-white text-xs font-extrabold transition-colors tabular-nums"
                          >
                            <Phone size={14} /> {CONTACTS.restaurantPhoneDisplay}
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              openBooking({
                                date: ev.bookingDate,
                                time: ev.bookingTime,
                                eventTitle: ev.title,
                              })
                            }
                            className="tactile min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#232521] hover:bg-[#A34A28] text-[#DFDACF] hover:text-white text-xs font-extrabold transition-colors cursor-pointer"
                          >
                            Забронювати столик <ArrowRight size={14} />
                          </button>
                        )}
                        <a
                          href={ev.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] inline-flex items-center px-2.5 text-xs font-bold text-[#A34A28] hover:underline"
                        >
                          Детальніше
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Архів минулих подій «Як це було» — соціальний доказ живого закладу */}
            {PAST_EVENTS.length > 0 && (
              <div className="pt-5 md:pt-7">
                <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                  <div>
                    <span className="font-handwritten text-2xl sm:text-3xl text-[#A34A28] block leading-none mb-0.5">
                      Як це було
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#232521]">
                      Минулі вечори та події
                    </h3>
                  </div>

                  {PAST_EVENTS.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setShowAllPastEvents((v) => !v)}
                      className="tactile min-h-[42px] px-4 py-2 rounded-full bg-white hover:bg-[#232521] text-[#232521] hover:text-[#DFDACF] border border-[#232521]/15 text-xs font-extrabold transition-colors cursor-pointer"
                    >
                      {showAllPastEvents
                        ? 'Згорнути архів'
                        : `Показати всі (${PAST_EVENTS.length})`}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {(showAllPastEvents ? PAST_EVENTS : PAST_EVENTS.slice(0, 4)).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() =>
                        setGalleryPhoto({
                          src: ev.image,
                          alt: `${ev.title} — ${ev.dateLabel}`,
                        })
                      }
                      aria-label={`Відкрити афішу: ${ev.title}`}
                      className="group relative aspect-[3/4] rounded-2xl md:rounded-[1.75rem] overflow-hidden bg-[#232521] shadow-md border border-[#232521]/10 text-left cursor-pointer"
                    >
                      <img
                        src={ev.image}
                        alt={`${ev.title} у ресторані MOKA`}
                        loading="lazy"
                        className="w-full h-full object-cover object-top group-hover:scale-[1.04] transition-transform duration-500"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#232521]/95 via-[#232521]/65 to-transparent p-3 sm:p-4 pt-12">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-[#A34A28] text-white text-[10px] font-extrabold mb-1.5">
                          {ev.dateLabel}
                        </span>
                        <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug line-clamp-1">
                          {ev.title}
                        </h4>
                        <p className="text-[11px] text-[#DFDACF]/80 line-clamp-1 mt-0.5 hidden sm:block">
                          {ev.subtitle}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ФІЛОСОФІЯ (мобільна Bento-сітка 2 зверху + 1 широке фото знизу; на md+ — 3 колонки) */}
        <section
          id="philosophy"
          style={{ backgroundColor: COLORS.dark }}
          className="py-12 md:py-24 text-[#DFDACF] rounded-[2rem] md:rounded-[3.5rem] mx-2 md:mx-6 px-4 sm:px-6 md:px-10"
        >
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end mb-8 md:mb-14">
              <div className="lg:col-span-6">
                <span className="font-handwritten text-3xl text-[#D97952] block leading-none mb-2">
                  Філософія MOKA
                </span>
                <h2 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-tight text-[#DFDACF]">
                  Ми віримо у <span className="text-white">ПРОСТОТУ</span>
                </h2>
              </div>
              <p className="lg:col-span-6 text-sm sm:text-lg leading-relaxed text-[#DFDACF]/82">
                У натуральний смак, у сезонність, у чистоту інгредієнтів. У нас не подають просто
                страви — у нас подають тепло: у страві, подачі, атмосфері.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5 mb-10 md:mb-16">
              <GalleryImage
                src={MOKA_PHOTOS.hallBirdcage}
                alt="Інтер'єр залу та люстра-клітка MOKA"
                className="rounded-2xl md:rounded-[2rem] aspect-[4/5] md:aspect-[3/4]"
                onOpen={setGalleryPhoto}
              />
              <GalleryImage
                src={MOKA_PHOTOS.mirrorMoka}
                alt="Фірмове дзеркало та атмосфера ресторану MOKA"
                className="rounded-2xl md:rounded-[2rem] aspect-[4/5] md:aspect-[3/4] md:translate-y-6"
                onOpen={setGalleryPhoto}
              />
              <GalleryImage
                src={MOKA_PHOTOS.loungeRed}
                alt="Затишна лаунж-зона ресторану MOKA"
                className="col-span-2 md:col-span-1 rounded-2xl md:rounded-[2rem] aspect-[16/10] md:aspect-[3/4]"
                onOpen={setGalleryPhoto}
              />
            </div>

            <div className="text-center max-w-2xl mx-auto pt-2 md:pt-4">
              <h3 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-2 text-white">
                Страви <span className="text-[#D97952]">MOKA</span>
              </h3>
              <p className="text-2xl sm:text-3xl font-handwritten text-[#DFDACF]">
                знайомі, але кожного разу відкриваються по-новому
              </p>
            </div>
          </div>
        </section>

        {/* ІНТЕРАКТИВНА ВІТРИНА МЕНЮ ПО ВКЛАДКАХ (чистий свайп пальцем + drag мишкою, без стрілочок) */}
        <section id="menu" className="py-12 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 md:gap-6 mb-7 md:mb-10">
            <div className="lg:shrink-0">
              <span className="font-handwritten text-3xl text-[#A34A28] block leading-none mb-1">
                Кухня та бар
              </span>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-[#232521] lg:whitespace-nowrap">
                Акценти нашого меню
              </h2>
            </div>

            <HorizontalScroller
              role="tablist"
              ariaLabel="Розділи меню ресторану MOKA"
              className="lg:shrink-0"
              innerClassName="flex lg:flex-nowrap lg:justify-end gap-2 pb-1 snap-x"
            >
              {MENU_TABS.map((tab) => {
                const isSelected = tab.id === currentMenuTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveMenuTab(tab.id)}
                    className={`tactile snap-start shrink-0 whitespace-nowrap min-h-[44px] px-4 py-2.5 rounded-full text-xs sm:text-sm font-extrabold border cursor-pointer ${
                      isSelected
                        ? 'bg-[#232521] border-[#232521] text-[#DFDACF] shadow-sm'
                        : 'bg-white border-[#232521]/15 text-[#232521] hover:border-[#A34A28]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </HorizontalScroller>
          </div>

          <div
            key={currentMenuTab.id}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch animate-fade-in-up"
          >
            <div className="lg:col-span-5">
              <button
                type="button"
                onClick={() =>
                  setGalleryPhoto({ src: currentMenuTab.img, alt: currentMenuTab.alt })
                }
                aria-label={`Відкрити фото: ${currentMenuTab.alt}`}
                className={`relative group w-full h-full min-h-[250px] sm:min-h-[320px] rounded-[2rem] bg-white shadow-sm overflow-hidden flex items-center justify-center cursor-pointer ${
                  currentMenuTab.imgFit === 'contain' ? '' : 'border-4 border-white shadow-md'
                }`}
              >
                <img
                  src={currentMenuTab.img}
                  alt={currentMenuTab.alt}
                  loading="lazy"
                  className={`w-full h-full max-h-[420px] transition-transform duration-500 ${
                    currentMenuTab.imgFit === 'contain'
                      ? 'object-contain p-2 sm:p-3 mix-blend-multiply group-hover:scale-[1.06]'
                      : 'object-cover group-hover:scale-[1.04]'
                  }`}
                />
                <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#232521]/88 text-[#DFDACF] text-[11px] font-extrabold tracking-wide shadow-sm">
                  {currentMenuTab.label}
                </span>
              </button>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-3.5">
              <div className="grid grid-cols-1 gap-3">
                {currentMenuTab.dishes.map((dish) => (
                  <div
                    key={dish.name}
                    className="bg-white rounded-3xl p-3.5 sm:p-4 border border-[#232521]/10 shadow-sm flex items-center gap-3.5 sm:gap-5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryPhoto({ src: dish.img, alt: dish.name })
                      }
                      aria-label={`Збільшити фото: ${dish.name}`}
                      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 cursor-pointer group flex items-center justify-center ${
                        dish.imgFit === 'contain'
                          ? 'bg-white'
                          : 'bg-[#F6F2EB]/60 border border-[#232521]/8'
                      }`}
                    >
                      <img
                        src={dish.img}
                        alt={dish.name}
                        loading="lazy"
                        className={`w-full h-full transition-transform duration-300 group-hover:scale-105 ${
                          dish.imgFit === 'contain'
                            ? 'object-contain mix-blend-multiply'
                            : 'object-cover'
                        }`}
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 mb-1">
                        <h3 className="text-sm sm:text-base font-extrabold text-[#232521] leading-snug">
                          {dish.name}
                        </h3>
                        {dish.price && (
                          <span className="text-sm sm:text-base font-extrabold text-[#A34A28] tabular-nums shrink-0">
                            {dish.price}
                          </span>
                        )}
                      </div>
                      <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#232521]/55 mb-1">
                        {dish.tag}
                      </span>
                      <p className="text-xs sm:text-sm text-[#232521]/75 leading-snug line-clamp-2">
                        {dish.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <p className="text-sm text-[#232521]/75 font-medium">
                  Повний перелік страв, грамаж та актуальні ціни — в інтерактивному меню.
                </p>
                <a
                  href={CONTACTS.menuUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile btn-shine inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full text-sm font-extrabold text-white bg-[#A34A28] hover:bg-[#8A3B1E] shadow-[0_10px_25px_rgba(163,74,40,0.28)]"
                >
                  Відкрити повне меню <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ДИТЯЧА КІМНАТА + КРОС-БЛОК «ВЕЧЕРЯ + КІНО» */}
        <section id="kids" className="py-12 md:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="bg-white/60 border-4 border-white rounded-[2.5rem] md:rounded-[3rem] p-6 sm:p-10 md:p-14 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] mb-3 text-[#232521]">
                Дитяча <span className="text-[#A34A28]">кімната</span>
              </h2>
              <p className="font-handwritten text-3xl sm:text-4xl text-[#A34A28] mb-8 leading-tight">
                Відпочивайте спокійно, поки ваші малюки в надійних руках!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex items-center gap-3.5 bg-white p-4 rounded-2xl border border-[#232521]/8 shadow-xs">
                  <Gamepad2 className="w-7 h-7 text-[#A34A28] shrink-0" />
                  <span className="text-sm font-bold text-[#232521]">
                    PlayStation 5 з найновішими іграми
                  </span>
                </div>
                <div className="flex items-center gap-3.5 bg-white p-4 rounded-2xl border border-[#232521]/8 shadow-xs">
                  <TabletSmartphone className="w-7 h-7 text-[#A34A28] shrink-0" />
                  <span className="text-sm font-bold text-[#232521]">
                    Інтерактивна проєкція та ігровий стіл
                  </span>
                </div>
                <div className="flex items-center gap-3.5 bg-white p-4 rounded-2xl border border-[#232521]/8 shadow-xs">
                  <Puzzle className="w-7 h-7 text-[#A34A28] shrink-0" />
                  <span className="text-sm font-bold text-[#232521]">
                    Безліч розвиваючих іграшок
                  </span>
                </div>
                <div className="flex items-center gap-3.5 bg-white p-4 rounded-2xl border border-[#232521]/8 shadow-xs">
                  <Baby className="w-7 h-7 text-[#A34A28] shrink-0" />
                  <span className="text-sm font-bold text-[#232521]">
                    Догляд професійної няні
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {KIDS_ROOM_IMAGES.map((imgUrl, index) => (
                <GalleryImage
                  key={imgUrl}
                  src={imgUrl}
                  alt={`Дитяча кімната ресторану MOKA - Фото ${index + 1}`}
                  className={`rounded-[1.5rem] sm:rounded-[2rem] aspect-square shadow-md border-4 border-white ${
                    index % 2 !== 0 ? 'sm:translate-y-6' : ''
                  }`}
                  onOpen={setGalleryPhoto}
                />
              ))}
            </div>
          </div>

          {/* Крос-міст у MOKA Cinema (натхненно Electric Cinema / RE'LUX) */}
          <div className="bg-[#232521] text-[#DFDACF] rounded-[2.5rem] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-center border border-[#232521]/10 shadow-lg">
            <div className="md:col-span-5 h-56 md:h-full">
              <img
                src={MOKA_PHOTOS.cinemaScreening}
                alt="Камерний зал MOKA Cinema поруч із рестораном"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 p-7 sm:p-10 flex flex-col items-start gap-4">
              <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#D97952]">
                <Film size={15} /> Комплекс MOKA · Вечеря + Кіно
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Ідеальний вечір: вечеря з печі та кіно поруч
              </h3>
              <p className="text-sm sm:text-base text-[#DFDACF]/80 max-w-xl leading-relaxed">
                Наш камерний кінозал на 30 преміальних крісел знаходиться в тому ж комплексі.
                Забронюйте столик за годину до сеансу — і не поспішайте на прем’єру.
              </p>

              {todaySessions.length > 0 && (
                <div className="w-full space-y-2 pt-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#DFDACF]/65">
                    Сьогодні в кіно — натисніть на час:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {todaySessions.map((s) => (
                      <Link
                        key={`${s.movieId}-${s.time}`}
                        to={`/cinema?movie=${encodeURIComponent(s.movieId)}&date=${s.dateKey}&session=${encodeURIComponent(s.time)}`}
                        className="group tactile min-h-[42px] px-3.5 py-2 rounded-xl bg-[#DFDACF]/12 hover:bg-[#A34A28] border border-[#DFDACF]/20 hover:border-[#A34A28] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
                      >
                        <span className="tabular-nums font-extrabold text-[#D97952] group-hover:text-white transition-colors">
                          {s.time}
                        </span>
                        <span className="truncate max-w-[160px]">{s.title}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to="/cinema"
                  className="tactile h-[46px] inline-flex items-center gap-2 px-6 rounded-full bg-[#DFDACF] hover:bg-[#A34A28] border border-transparent text-[#232521] hover:text-white text-xs sm:text-sm font-extrabold tracking-wide"
                >
                  Переглянути афішу MOKA Cinema <ArrowRight size={16} />
                </Link>
                <Link
                  to="/cinema?hall=1"
                  className="tactile h-[46px] inline-flex items-center gap-2 px-5 rounded-full bg-transparent border border-[#DFDACF]/35 hover:border-white text-[#DFDACF] hover:text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  Зал для своїх
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* АТМОСФЕРА (асиметричний колаж «в розкид» по кілька фото в ряд на мобільному) */}
        <section
          id="atmosphere"
          className="py-14 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-[#232521]/10"
        >
          <div className="text-center mb-8 md:mb-14">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] mb-2 md:mb-3 text-[#232521]">
              Атмосфера
            </h2>
            <p className="text-3xl md:text-4xl font-handwritten text-[#A34A28]">
              Мінімалізм. Дерево. Світло. Смак.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <GalleryImage
              src={MOKA_PHOTOS.birdcage}
              alt="Люстра-клітка в інтер'єрі ресторану MOKA"
              className="row-span-2 h-full min-h-[260px] md:row-span-1 md:h-[380px] rounded-[1.5rem] md:rounded-[2.5rem] border-3 md:border-4 border-white shadow-sm"
              onOpen={setGalleryPhoto}
            />
            <GalleryImage
              src={MOKA_PHOTOS.tableSetting}
              alt="Сервірування столу в ресторані MOKA"
              className="w-full h-[126px] sm:h-[165px] md:h-[380px] rounded-[1.5rem] md:rounded-[2.5rem] border-3 md:border-4 border-white shadow-sm"
              onOpen={setGalleryPhoto}
            />
            <div className="h-[126px] sm:h-[165px] md:h-auto md:col-span-2 md:aspect-[21/9] rounded-[1.5rem] md:rounded-[2.5rem] overflow-hidden relative border-3 md:border-4 border-white shadow-sm">
              <GalleryImage
                src={MOKA_PHOTOS.hallWide}
                alt="Панорамний вигляд інтер'єру ресторану MOKA"
                className="w-full h-full"
                onOpen={setGalleryPhoto}
              />
            </div>
            <div
              style={{ backgroundColor: COLORS.dark }}
              className="col-span-2 rounded-[1.75rem] md:rounded-[2.5rem] p-6 sm:p-10 md:p-20 flex items-center justify-center text-center text-[#DFDACF] shadow-xl my-1 md:my-0"
            >
              <p className="text-xl sm:text-2xl md:text-4xl font-medium tracking-tight leading-relaxed">
                Це ресторан, де приємно снідати в тиші
                <br />й вечеряти в колі
                <span className="font-bold text-[#D97952] font-handwritten text-3xl sm:text-4xl md:text-5xl ml-2">
                  близьких.
                </span>
              </p>
            </div>
            <GalleryImage
              src={MOKA_PHOTOS.gastroEvening}
              alt="Гастровечір у ресторані MOKA"
              className="w-full aspect-[4/5] md:aspect-auto md:h-[380px] rounded-[1.5rem] md:rounded-[2.5rem] border-3 md:border-4 border-white shadow-sm"
              onOpen={setGalleryPhoto}
            />
            <GalleryImage
              src={MOKA_PHOTOS.eveningLive}
              alt="Жива музика та вечори у ресторані MOKA"
              className="w-full aspect-[4/5] md:aspect-auto md:h-[380px] mt-3 md:mt-0 rounded-[1.5rem] md:rounded-[2.5rem] border-3 md:border-4 border-white shadow-sm"
              onOpen={setGalleryPhoto}
            />
          </div>
        </section>

        {/* ШВИДКЕ БРОНЮВАННЯ */}
        <section className="relative py-16 md:py-28 mt-4 md:mt-8 rounded-t-[2.25rem] md:rounded-t-[3.5rem] overflow-hidden">
          <div className="absolute inset-0 w-full h-full">
            <img
              src={MOKA_PHOTOS.openKitchen}
              alt="Ресторан MOKA на фоні"
              loading="lazy"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-[#232521]/72 backdrop-blur-[2px]" />
          </div>
          <div className="relative z-10 max-w-3xl mx-auto px-4">
            <div
              style={{ backgroundColor: COLORS.beige }}
              className="rounded-[2rem] md:rounded-[2.5rem] p-6 sm:p-12 md:p-14 text-center shadow-2xl border-4 border-white/85"
            >
              <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold tracking-[-0.03em] mb-2.5 leading-tight text-[#232521]">
                Хочеш завітати в <span className="text-[#A34A28]">MOKA</span>?
                <br />
                Бронюй просто зараз
              </h2>
              <p className="font-handwritten text-2xl sm:text-3xl md:text-4xl text-[#A34A28] mb-6 md:mb-8">
                Ми вже готуємо твій улюблений столик...
              </p>
              <button
                type="button"
                onClick={openBooking}
                className="tactile min-h-[48px] inline-flex items-center justify-center gap-3 w-full sm:w-auto px-8 sm:px-10 py-3.5 sm:py-4 rounded-full text-sm font-extrabold uppercase tracking-wider text-white bg-[#A34A28] hover:bg-[#8A3B1E] btn-shine shadow-[0_10px_25px_rgba(163,74,40,0.4)] cursor-pointer"
              >
                Забронювати столик <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <div className="pb-16 md:pb-0">
        <Footer scrollToTop={scrollToTop} />
      </div>

      {/* Липка нижня панель на мобільному (>=44px кнопка + Safe Area) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#232521]/96 backdrop-blur-md border-t border-[#DFDACF]/15 px-4 pt-2.5 pb-safe flex items-center justify-between gap-3 text-[#DFDACF]">
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-white truncate">Столик на сьогодні</p>
          <p className="text-[11px] text-[#DFDACF]/75 tabular-nums">Щодня {CONTACTS.hours}</p>
        </div>
        <button
          type="button"
          onClick={openBooking}
          className="tactile shrink-0 min-h-[44px] px-5 py-2.5 rounded-full bg-[#A34A28] text-white text-xs font-extrabold tracking-wide shadow-md cursor-pointer"
        >
          Забронювати
        </button>
      </div>

      {/* Фірмовий лайтбокс галереї з автозакриттям 10 сек */}
      {galleryPhoto && (
        <div
          className="fixed inset-0 z-[200] bg-[#232521]/95 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={galleryPhoto.alt}
          onClick={() => setGalleryPhoto(null)}
        >
          <button
            type="button"
            className="tactile absolute top-6 right-6 p-3 rounded-full hover:bg-white/10 transition-colors z-[210] text-white cursor-pointer"
            aria-label="Закрити галерею"
            onClick={(e) => {
              e.stopPropagation();
              setGalleryPhoto(null);
            }}
          >
            <X className="w-8 h-8" />
          </button>
          <div
            className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center animate-zoom-in"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={galleryPhoto.src}
              alt={galleryPhoto.alt}
              className="max-h-[80vh] w-auto rounded-[2rem] object-contain border-4 border-white shadow-2xl"
            />
            <p className="text-white text-center mt-6 font-handwritten text-xl tracking-widest opacity-70">
              Фото закриється через 10 сек
            </p>
          </div>
        </div>
      )}

      <BookingModal
        bookingModal={bookingModal}
        closeBooking={closeBooking}
        handleBookingSubmit={handleBookingSubmit}
        scheduleDates={scheduleDates}
        formData={formData}
        setFormData={setFormData}
        handleDateChange={handleDateChange}
        isGuestDropdownOpen={isGuestDropdownOpen}
        setIsGuestDropdownOpen={setIsGuestDropdownOpen}
        handlePhoneChange={handlePhoneChange}
        phoneError={phoneError}
        bookingError={bookingError}
        isProcessing={isProcessing}
      />

      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Повернутися вгору"
        className={`tactile fixed bottom-20 right-3 md:bottom-5 md:right-5 w-10 h-10 md:w-12 md:h-12 bg-[#232521]/85 hover:bg-[#A34A28] backdrop-blur-sm border border-[#DFDACF]/20 text-white rounded-full flex items-center justify-center shadow-lg transition-[opacity,transform,background-color] duration-300 z-30 cursor-pointer ${
          showBackToTop
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-10 pointer-events-none'
        }`}
      >
        <ArrowUp size={19} />
      </button>
    </div>
  );
}
