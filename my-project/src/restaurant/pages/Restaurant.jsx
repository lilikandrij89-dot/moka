import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Baby,
  Gamepad2,
  Puzzle,
  TabletSmartphone,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions, USE_SERVER_BOOKING } from '../../shared/firebase';
import {
  AVAILABLE_TIMES,
  COLORS,
  CONTACTS,
  GUEST_OPTIONS,
  KIDS_ROOM_IMAGES,
  MENU_ITEMS,
  MOKA_PHOTOS,
} from '../../shared/data';
import {
  formatPhoneInput,
  generateDates,
  isSessionPast,
  isValidUkrainianPhone,
  toDateInputValue,
} from '../../shared/helpers';
import { notifyBookingWebhook } from '../../shared/notifications';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import BookingModal from '../components/BookingModal';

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
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [scheduleDates] = useState(() => generateDates(10));
  const [galleryPhoto, setGalleryPhoto] = useState(null);

  const [bookingModal, setBookingModal] = useState({ isOpen: false, step: 1 });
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

  const openBooking = () => {
    let defaultDate = scheduleDates[0];
    let validTimes = AVAILABLE_TIMES.filter((t) => !isSessionPast(defaultDate, t));

    if (validTimes.length === 0 && scheduleDates.length > 1) {
      defaultDate = scheduleDates[1];
      validTimes = AVAILABLE_TIMES.filter((t) => !isSessionPast(defaultDate, t));
    }

    setFormData((prev) => ({
      ...prev,
      date: defaultDate,
      time: validTimes.length > 0 ? validTimes[0] : AVAILABLE_TIMES[0],
    }));

    setBookingModal({ isOpen: true, step: 1 });
    setBookingError('');
    setPhoneError('');
    setIsGuestDropdownOpen(false);
  };

  const closeBooking = () => {
    setBookingModal({ isOpen: false, step: 1 });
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
    let newTime = formData.time;
    if (isSessionPast(newDate, newTime)) {
      const validTimes = AVAILABLE_TIMES.filter((t) => !isSessionPast(newDate, t));
      newTime = validTimes.length > 0 ? validTimes[0] : AVAILABLE_TIMES[0];
    }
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

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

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
        {/* О НАС (оригінальна композиція + реальні фото MOKA) */}
        <section
          id="about"
          className="pt-32 md:pt-40 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto animate-fade-in-up"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-16">
            <GalleryImage
              src={MOKA_PHOTOS.hall}
              alt="Основний зал ресторану MOKA у Маршинцях"
              className="rounded-[3rem] aspect-[4/5] md:aspect-square"
              onOpen={setGalleryPhoto}
              priority
            />
            <GalleryImage
              src={MOKA_PHOTOS.openKitchen}
              alt="Відкрита кухня та піч на дровах у ресторані MOKA"
              className="rounded-[3rem] aspect-[4/5] md:aspect-square"
              onOpen={setGalleryPhoto}
              priority
            />
          </div>

          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-light uppercase tracking-widest leading-tight">
              Ресторан{' '}
              <span style={{ color: COLORS.accent }} className="font-bold">
                Moka
              </span>{' '}
              —<br /> Коли їжа має
              <br />
              <span className="relative inline-block mt-3">
                <span className="relative z-10 font-bold">ЕМОЦІЮ</span>
                <svg
                  className="absolute w-[120%] h-[140%] -top-[20%] -left-[10%] z-0 pointer-events-none"
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <ellipse
                    cx="50"
                    cy="20"
                    rx="48"
                    ry="18"
                    fill="none"
                    stroke={COLORS.accent}
                    strokeWidth="1.5"
                    strokeDasharray="4 2"
                  />
                  <path
                    d="M 5,20 Q 50,5 95,20 Q 50,38 5,20"
                    fill="none"
                    stroke={COLORS.accent}
                    strokeWidth="1.5"
                  />
                </svg>
              </span>
            </h1>
            <p className="font-handwritten text-3xl mt-8 text-[#232521]/70 drop-shadow-sm">
              ...відчуй смак справжніх моментів
            </p>
          </div>
        </section>

        {/* ФІЛОСОФІЯ (оригінальна темна секція + реальні фото MOKA) */}
        <section
          id="philosophy"
          style={{ backgroundColor: COLORS.dark }}
          className="py-24 text-white rounded-[3rem] md:rounded-[4rem] mx-2 md:mx-6 px-4 md:px-8"
        >
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16 max-w-3xl mx-auto">
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-light uppercase tracking-widest mb-8">
                Ми віримо
                <br />у <span className="font-bold relative">ПРОСТОТУ</span>
              </h2>
              <p className="text-lg md:text-xl font-light tracking-wide leading-relaxed text-white/80">
                У натуральний смак, у сезонність, у чистоту інгредієнтів. У нас не подають просто
                страви — у нас подають тепло: у страві, подачі, атмосфері.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-24">
              <GalleryImage
                src={MOKA_PHOTOS.loungeRed}
                alt="Затишна лаунж-зона ресторану MOKA"
                className="rounded-[2.5rem] aspect-[3/4]"
                onOpen={setGalleryPhoto}
              />
              <GalleryImage
                src={MOKA_PHOTOS.hallBirdcage}
                alt="Інтер'єр залу та люстра-клітка MOKA"
                className="rounded-[2.5rem] aspect-[3/4] md:translate-y-8"
                onOpen={setGalleryPhoto}
              />
              <GalleryImage
                src={MOKA_PHOTOS.mirrorMoka}
                alt="Фірмове дзеркало та атмосфера ресторану MOKA"
                className="rounded-[2.5rem] aspect-[3/4]"
                onOpen={setGalleryPhoto}
              />
            </div>
            <div className="text-center max-w-2xl mx-auto">
              <h3 className="text-3xl md:text-4xl font-light uppercase tracking-widest mb-4">
                Страви <span className="font-bold text-[#D97952]">MOKA</span>
              </h3>
              <p className="text-3xl font-handwritten tracking-wide text-[#DFDACF]">
                знайомі, але кожного разу відкриваються по-новому
              </p>
            </div>
          </div>
        </section>

        {/* МЕНЮ (оригінальні рядки 01-04 + реальні фото MOKA) */}
        <section id="menu" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-12">
            {MENU_ITEMS.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center group"
              >
                <div className={item.reverse ? 'order-2 md:order-2' : 'order-2 md:order-1'}>
                  <GalleryImage
                    src={item.img}
                    alt={`${item.title.replace('\n', ' ')} в ресторані MOKA`}
                    className="rounded-[3rem] aspect-[4/3] border-4 border-white shadow-sm"
                    onOpen={setGalleryPhoto}
                  />
                </div>
                <div
                  className={
                    item.reverse
                      ? 'order-1 md:order-1 md:text-right md:pr-16'
                      : 'order-1 md:order-2 p-8 md:pl-16'
                  }
                >
                  <span className="text-sm font-extrabold tracking-widest text-[#232521]/75 mb-4 block">
                    {item.id}
                  </span>
                  <h3 className="text-3xl md:text-4xl font-light uppercase tracking-widest mb-4 whitespace-pre-line text-[#232521]">
                    {item.title}
                  </h3>
                  <p className="text-3xl font-handwritten opacity-80 whitespace-pre-line text-[#A34A28]">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-20 text-center">
            <a
              href={CONTACTS.menuUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-3 px-10 py-5 rounded-2xl text-sm font-bold uppercase tracking-widest text-white transition-all hover:opacity-90 btn-shine shadow-[0_10px_25px_rgba(163,74,40,0.3)] hover:scale-105 cursor-pointer"
              style={{ backgroundColor: COLORS.accent }}
            >
              ПЕРЕГЛЯНУТИ МЕНЮ <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </section>

        {/* ДИТЯЧА КІМНАТА (оригінальна картка + реальні фото дитячої MOKA) */}
        <section id="kids" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white/40 border-4 border-white rounded-[3rem] p-8 md:p-16 shadow-[0_10px_40px_rgba(0,0,0,0.03)] grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative overflow-hidden">
            <div className="absolute -top-20 -left-20 w-64 h-64 bg-white rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-[#A34A28]/5 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-light uppercase tracking-widest mb-4 text-[#232521]">
                Дитяча <span className="font-bold text-[#A34A28]">кімната</span>
              </h2>
              <p className="font-handwritten text-3xl md:text-4xl text-[#A34A28] mb-10 leading-tight">
                Відпочивайте спокійно, поки ваші малюки в надійних руках!
              </p>
              <div className="space-y-4">
                <div className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-sm hover:scale-[1.02] transition-transform">
                  <Gamepad2 className="w-8 h-8 text-[#A34A28] shrink-0" />
                  <span className="text-base sm:text-lg font-bold text-[#232521]">
                    PlayStation 5 з найновішими іграми
                  </span>
                </div>
                <div className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-sm hover:scale-[1.02] transition-transform">
                  <TabletSmartphone className="w-8 h-8 text-[#A34A28] shrink-0" />
                  <span className="text-base sm:text-lg font-bold text-[#232521]">
                    Інтерактивна проєкція та ігровий стіл
                  </span>
                </div>
                <div className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-sm hover:scale-[1.02] transition-transform">
                  <Puzzle className="w-8 h-8 text-[#A34A28] shrink-0" />
                  <span className="text-base sm:text-lg font-bold text-[#232521]">
                    Безліч розвиваючих іграшок
                  </span>
                </div>
                <div className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-sm hover:scale-[1.02] transition-transform">
                  <Baby className="w-8 h-8 text-[#A34A28] shrink-0" />
                  <span className="text-base sm:text-lg font-bold text-[#232521]">
                    Догляд професійної няні
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 relative z-10 mt-8 lg:mt-0">
              {KIDS_ROOM_IMAGES.map((imgUrl, index) => (
                <GalleryImage
                  key={imgUrl}
                  src={imgUrl}
                  alt={`Дитяча кімната ресторану MOKA - Фото ${index + 1}`}
                  className={`rounded-[2.5rem] aspect-square shadow-md border-4 border-white ${
                    index % 2 !== 0 ? 'translate-y-8' : ''
                  }`}
                  onOpen={setGalleryPhoto}
                />
              ))}
            </div>
          </div>
        </section>

        {/* АТМОСФЕРА (оригінальна сітка + реальні фото MOKA + виправлена опечатка «в тиші») */}
        <section
          id="atmosphere"
          className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-white/50"
        >
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-light uppercase tracking-widest mb-4">
              Атмосфера
            </h2>
            <p className="text-3xl md:text-4xl font-handwritten text-[#A34A28]">
              Мінімалізм. Дерево. Світло. Смак.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GalleryImage
              src={MOKA_PHOTOS.birdcage}
              alt="Люстра-клітка в інтер'єрі ресторану MOKA"
              className="w-full h-[300px] md:h-[400px] rounded-[3rem] border-4 border-white shadow-sm"
              onOpen={setGalleryPhoto}
            />
            <GalleryImage
              src={MOKA_PHOTOS.cocktailRed}
              alt="Авторський коктейль у ресторані MOKA"
              className="w-full h-[300px] md:h-[400px] rounded-[3rem] border-4 border-white shadow-sm"
              onOpen={setGalleryPhoto}
            />
            <div className="col-span-1 md:col-span-2 md:aspect-[21/9] rounded-[3rem] overflow-hidden relative border-4 border-white shadow-sm">
              <GalleryImage
                src={MOKA_PHOTOS.hallWide}
                alt="Панорамний вигляд інтер'єру ресторану MOKA"
                className="w-full h-full"
                onOpen={setGalleryPhoto}
              />
            </div>
            <div
              style={{ backgroundColor: COLORS.dark }}
              className="col-span-1 md:col-span-2 rounded-[3rem] p-12 md:p-24 flex items-center justify-center text-center text-white shadow-xl"
            >
              <p className="text-2xl md:text-4xl font-light tracking-wide leading-relaxed">
                Це ресторан, де
                <br />
                приємно снідати в тиші
                <br />й вечеряти в колі
                <br />
                <span className="font-bold text-[#D97952] font-handwritten text-4xl md:text-5xl ml-2">
                  близьких.
                </span>
              </p>
            </div>
            <GalleryImage
              src={MOKA_PHOTOS.gastroEvening}
              alt="Гастровечір у ресторані MOKA"
              className="w-full h-[300px] md:h-[400px] rounded-[3rem] border-4 border-white shadow-sm"
              onOpen={setGalleryPhoto}
            />
            <GalleryImage
              src={MOKA_PHOTOS.eveningLive}
              alt="Жива музика та вечори у ресторані MOKA"
              className="w-full h-[300px] md:h-[400px] rounded-[3rem] border-4 border-white shadow-sm"
              onOpen={setGalleryPhoto}
            />
          </div>
        </section>

        {/* ШВИДКЕ БРОНЮВАННЯ (оригінальна бежева картка поверх фото) */}
        <section className="relative py-32 mt-12 rounded-t-[3rem] md:rounded-t-[4rem] overflow-hidden">
          <div className="absolute inset-0 w-full h-full">
            <img
              src={MOKA_PHOTOS.openKitchen}
              alt="Ресторан MOKA на фоні"
              loading="lazy"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-[#232521]/70 backdrop-blur-[2px]" />
          </div>
          <div className="relative z-10 max-w-3xl mx-auto px-4">
            <div
              style={{ backgroundColor: COLORS.beige }}
              className="rounded-[3rem] p-10 md:p-16 text-center shadow-2xl border-4 border-white/80"
            >
              <h2 className="text-3xl md:text-5xl font-light uppercase tracking-widest mb-4 leading-tight text-[#232521]">
                Хочеш завітати
                <br />в <span className="font-bold text-[#A34A28]">MOKA</span>?
                <br />
                Не чекай — бронюй
                <br />
                просто зараз
              </h2>
              <p className="font-handwritten text-3xl md:text-4xl text-[#A34A28] mb-8">
                Ми вже готуємо твій улюблений столик...
              </p>
              <button
                type="button"
                onClick={openBooking}
                className="inline-flex items-center gap-3 px-10 py-5 rounded-full text-sm font-bold uppercase tracking-wider text-white transition-all hover:scale-105 btn-shine shadow-[0_10px_25px_rgba(163,74,40,0.4)] cursor-pointer"
                style={{ backgroundColor: COLORS.accent }}
              >
                Забронювати <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer scrollToTop={scrollToTop} />

      {/* Оригінальний лайтбокс галереї з плавним zoom-in та закриттям по Esc */}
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
            className="absolute top-6 right-6 p-3 rounded-full hover:bg-white/10 transition-colors z-[210] text-white cursor-pointer"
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
        className={`fixed bottom-6 right-6 sm:bottom-10 sm:right-10 w-12 h-12 sm:w-14 sm:h-14 bg-[#A34A28] text-white rounded-full flex items-center justify-center shadow-lg hover:bg-[#232521] md:hover:-translate-y-2 transition-[opacity,transform,background-color] duration-300 z-30 cursor-pointer ${
          showBackToTop
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-10 pointer-events-none'
        }`}
      >
        <ArrowUp size={24} />
      </button>
    </div>
  );
}
