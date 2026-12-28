import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUp, Clock, Loader2, Play, Sparkles, Ticket, Utensils, X } from 'lucide-react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import toast from 'react-hot-toast';
import { auth, db, functions, USE_SERVER_BOOKING } from '../../shared/firebase';
import { COLORS, CONTACTS, enrichMovieMeta, MOKA_PHOTOS, ROW_1, ROW_2, ROW_3 } from '../../shared/data';
import {
  buildMovieSeo,
  extractYouTubeId,
  formatPhoneInput,
  generateBookingCode,
  generateDates,
  getDatesForMovie,
  getMonthShort,
  getWeekday,
  isComplexOpenNow,
  isMovieActiveOnDate,
  isSessionPast,
  isValidUkrainianPhone,
  parseLocalDate,
  saveMyTicket,
  toDateInputValue,
  toSessionDateKey,
} from '../../shared/helpers';
import { calculateOrderTotals, getTicketPrice, HALL_CONFIG } from '../../shared/pricing';
import { notifyBookingWebhook } from '../../shared/notifications';
import Navbar from '../components/Navbar';
import Logo from '../components/Logo';
import Footer from '../components/Footer';
import BookingModal from '../components/BookingModal';
import PrivateHallModal from '../components/PrivateHallModal';
import MyTicketsModal from '../components/MyTicketsModal';
import { BookingContext } from '../BookingContext';
import HorizontalScroller from '../../shared/components/HorizontalScroller';
import ModalShell from '../../shared/components/ModalShell';

export default function Cinema() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [isCinemaOpen, setIsCinemaOpen] = useState(() => isComplexOpenNow());
  const [isHallModalOpen, setIsHallModalOpen] = useState(false);
  const [isMyTicketsOpen, setIsMyTicketsOpen] = useState(false);

  const [movies, setMovies] = useState([]);
  const [isLoadingMovies, setIsLoadingMovies] = useState(true);
  const [afishaDates] = useState(() => generateDates(7));
  const [afishaDate, setAfishaDate] = useState(() => generateDates(1)[0]);
  const [afishaFilter, setAfishaFilter] = useState('all');
  const [sessionFreeMap, setSessionFreeMap] = useState({});

  const [availableDates, setAvailableDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [galleryImg, setGalleryImg] = useState(null);
  const [activeTrailer, setActiveTrailer] = useState(null);

  const [bookingModal, setBookingModal] = useState({
    isOpen: false,
    movie: null,
    session: null,
  });
  const [checkoutStep, setCheckoutStep] = useState(-1);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [formData, setFormData] = useState({ name: '', phone: '+380' });

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'movies'));
        const fetchedMovies = querySnapshot.docs
          .map((d) => {
            const data = d.data();
            return enrichMovieMeta({
              id: d.id,
              ...data,
              startDate: parseLocalDate(data.startDate) || new Date(),
              endDate: parseLocalDate(data.endDate) || new Date(),
              sessions: Array.isArray(data.sessions) ? data.sessions : [],
            });
          })
          .filter((m) => !m.isHidden)
          .sort((a, b) => (a.sessions?.[0] || '').localeCompare(b.sessions?.[0] || ''));
        setMovies(fetchedMovies);
      } catch (error) {
        console.error('Помилка завантаження фільмів:', error);
      } finally {
        setIsLoadingMovies(false);
      }
    };
    fetchMovies();
  }, []);

  // Підтягуємо реальну кількість вільних місць (з 30) для обраної дати в афіші
  useEffect(() => {
    if (!movies.length || !afishaDate) return undefined;
    let cancelled = false;
    const dateKey = toSessionDateKey(afishaDate);

    (async () => {
      const pairs = [];
      for (const m of movies) {
        for (const s of m.sessions || []) {
          pairs.push(`${m.id}-${dateKey}-${String(s).replace(':', '')}`);
        }
      }
      try {
        const snaps = await Promise.all(pairs.map((id) => getDoc(doc(db, 'sessions', id))));
        if (cancelled) return;
        const nextMap = {};
        snaps.forEach((snap, idx) => {
          const booked = snap.exists() && Array.isArray(snap.data()?.bookedSeats)
            ? snap.data().bookedSeats.length
            : 0;
          nextMap[pairs[idx]] = Math.max(0, HALL_CONFIG.totalSeats - booked);
        });
        setSessionFreeMap(nextMap);
      } catch {
        // Безпечно ігноруємо, якщо тимчасово немає мережі
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [movies, afishaDate]);

  useEffect(() => {
    if (bookingModal.isOpen && bookingModal.movie) {
      const sessionInfo = bookingModal.session ? ` на ${bookingModal.session}` : '';
      document.title = `Квитки на фільм «${bookingModal.movie.title}»${sessionInfo} | MOKA Cinema`;
    } else {
      document.title = 'MOKA Cinema — Камерний кінотеатр у Маршинцях | Афіша та квитки';
    }
  }, [bookingModal.isOpen, bookingModal.movie, bookingModal.session]);

  useEffect(() => {
    const checkOpenStatus = () => setIsCinemaOpen(isComplexOpenNow());
    checkOpenStatus();
    const interval = setInterval(checkOpenStatus, 60000);
    return () => clearInterval(interval);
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
    if (
      !bookingModal.isOpen ||
      !bookingModal.movie ||
      !bookingModal.session ||
      checkoutStep < 0 ||
      checkoutStep >= 2 ||
      !selectedDate
    ) {
      return undefined;
    }

    const dateStr = toSessionDateKey(selectedDate);
    const sessionId = `${bookingModal.movie.id}-${dateStr}-${bookingModal.session.replace(':', '')}`;
    const sessionRef = doc(db, 'sessions', sessionId);

    const unsubscribe = onSnapshot(
      sessionRef,
      (docSnap) => {
        const booked = docSnap.exists() ? docSnap.data().bookedSeats || [] : [];
        setOccupiedSeats(booked);
        setSelectedSeats((prev) => prev.filter((seat) => !booked.includes(seat)));
      },
      (error) => console.error('Sync Error:', error)
    );

    return () => unsubscribe();
  }, [bookingModal.isOpen, bookingModal.movie, bookingModal.session, checkoutStep, selectedDate]);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          setIsScrolled((prev) => (prev !== (y > 50) ? y > 50 : prev));
          setShowBackToTop((prev) => (prev !== (y > 500) ? y > 500 : prev));

          const sections = ['about', 'afisha', 'book', 'gallery', 'contacts'];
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
    if (!galleryImg) return undefined;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => setGalleryImg(null), 10000);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setGalleryImg(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [galleryImg]);

  const toggleSeat = (seatId) => {
    if (occupiedSeats.includes(seatId) || isSessionPast(selectedDate, bookingModal.session)) return;
    if (selectedSeats.includes(seatId)) {
      setSelectedSeats((prev) => prev.filter((s) => s !== seatId));
      return;
    }
    if (selectedSeats.length >= HALL_CONFIG.maxOnlineSeats) {
      toast.error(
        `Онлайн можна забронювати до ${HALL_CONFIG.maxOnlineSeats} місць за раз. Для більшої компанії телефонуйте ${CONTACTS.cinemaPhoneDisplay}`,
        { id: 'max-seats-limit' }
      );
      return;
    }
    setSelectedSeats((prev) => [...prev, seatId]);
  };

  const openBookingSelection = () => {
    setBookingModal({ isOpen: true, movie: null, session: null });
    setCheckoutStep(-1);
    setBookingError('');
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    setSelectedSeats([]);
    if (bookingModal.movie && isSessionPast(date, bookingModal.session)) {
      const futureSession = (bookingModal.movie.sessions || []).find(
        (s) => !isSessionPast(date, s)
      );
      if (futureSession) {
        setBookingModal((prev) => ({ ...prev, session: futureSession }));
      }
    }
  };

  const isMovie3D = (movie) =>
    Boolean(
      movie?.is3D ||
        String(movie?.format || '').toUpperCase().includes('3D') ||
        String(movie?.genre || '').toUpperCase().includes('3D') ||
        String(movie?.description || '').toUpperCase().includes('3D')
    );

  const handleMovieClick = (movie, preferredDate = null) => {
    setSelectedSeats([]);
    setAppliedPromo(null);
    const dates = getDatesForMovie(movie);
    setAvailableDates(dates);

    const prefKey = preferredDate ? toSessionDateKey(preferredDate) : null;
    const matchedDate = prefKey
      ? dates.find((d) => toSessionDateKey(d) === prefKey)
      : null;

    let defaultDate = matchedDate || dates[0] || new Date();
    let defaultSession = (movie.sessions || [])[0] || '';

    if (defaultSession && isSessionPast(defaultDate, defaultSession)) {
      const futureSession = (movie.sessions || []).find((s) => !isSessionPast(defaultDate, s));
      if (futureSession) {
        defaultSession = futureSession;
      } else if (dates.length > 1) {
        defaultDate = dates[1];
        defaultSession = (movie.sessions || [])[0] || '';
      }
    }

    setSelectedDate(defaultDate);
    setBookingModal({ isOpen: true, movie, session: defaultSession });
    setCheckoutStep(0);
    setBookingError('');
  };

  const selectSession = (movie, clickedSession, preferredDate = null) => {
    setSelectedSeats([]);
    setAppliedPromo(null);
    const dates = getDatesForMovie(movie);
    setAvailableDates(dates);

    const prefKey = preferredDate ? toSessionDateKey(preferredDate) : null;
    const matchedDate = prefKey
      ? dates.find((d) => toSessionDateKey(d) === prefKey)
      : null;

    let defaultDate = matchedDate || dates[0] || new Date();
    if (isSessionPast(defaultDate, clickedSession) && dates.length > 1) {
      defaultDate = dates[1];
    }
    setSelectedDate(defaultDate);
    setBookingModal({ isOpen: true, movie, session: clickedSession });
    setCheckoutStep(0);
    setBookingError('');
  };

  // Авто-відкриття модалок за прямими посиланнями:
  // /cinema?hall=1 («Зал для своїх»), /cinema?tickets=1 («Мій квиток»),
  // /cinema?movie=<id>&date=<YYYYMMDD>&session=<HH:MM> (схема конкретного сеансу)
  useEffect(() => {
    const hallParam = searchParams.get('hall');
    const ticketsParam = searchParams.get('tickets');
    if (hallParam === '1' || ticketsParam === '1') {
      const timer = setTimeout(() => {
        if (hallParam === '1') setIsHallModalOpen(true);
        if (ticketsParam === '1') setIsMyTicketsOpen(true);
        setSearchParams({}, { replace: true });
      }, 0);
      return () => clearTimeout(timer);
    }

    if (!movies.length) return undefined;
    const movieParam = searchParams.get('movie');
    if (!movieParam) return undefined;
    const matched = movies.find(
      (m) => m.id === movieParam || m.slug === movieParam || buildMovieSeo(m).slug === movieParam
    );
    if (!matched) return undefined;
    const dateParam = searchParams.get('date');
    const sessionParam = searchParams.get('session');
    const prefDate = dateParam ? parseLocalDate(dateParam) : null;
    const timer = setTimeout(() => {
      if (sessionParam && matched.sessions?.includes(sessionParam)) {
        selectSession(matched, sessionParam, prefDate);
      } else {
        handleMovieClick(matched, prefDate);
      }
      setSearchParams({}, { replace: true });
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movies, searchParams]);

  const changeStep = (newStep) => {
    setBookingError('');
    setCheckoutStep(newStep);
  };

  const closeModal = () => {
    setBookingModal({ isOpen: false, movie: null, session: null });
    setSelectedSeats([]);
    setAppliedPromo(null);
    setCheckoutStep(-1);
    setBookingError('');
    setPhoneError('');
    setBookingCode('');
    setConfirmedBooking(null);
    setFormData({ name: '', phone: '+380' });
  };

  const handlePhoneChange = (e) => {
    setFormData({ ...formData, phone: formatPhoneInput(e.target.value) });
    if (phoneError) setPhoneError('');
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setPhoneError('');

    if (!formData.name.trim()) return setBookingError("Введіть ваше ім'я");
    if (!isValidUkrainianPhone(formData.phone)) {
      return setPhoneError('Введіть коректний номер (+380XXXXXXXXX)');
    }
    if (selectedSeats.length === 0) return setBookingError('Ви не вибрали жодного місця');
    if (selectedSeats.length > HALL_CONFIG.maxOnlineSeats) {
      return setBookingError(
        `Максимум ${HALL_CONFIG.maxOnlineSeats} місць в одній онлайн-броні. Для груп — ${CONTACTS.cinemaPhoneDisplay}`
      );
    }
    if (!selectedDate || !bookingModal.movie || !bookingModal.session) {
      return setBookingError('Не обрано сеанс');
    }

    setIsProcessing(true);

    try {
      let currentUser = user || auth.currentUser;
      if (!currentUser) {
        const cred = await signInAnonymously(auth);
        currentUser = cred.user;
      }

      const dateStr = toSessionDateKey(selectedDate);
      let issuedCode = generateBookingCode();
      const seatsSnapshot = [...selectedSeats];
      const localTotals = calculateOrderTotals({
        date: selectedDate,
        sessionTime: bookingModal.session,
        seatCount: seatsSnapshot.length,
        discountPercent: appliedPromo?.discount || 0,
      });
      let finalTotalAmount = localTotals.totalAmount;

      if (USE_SERVER_BOOKING) {
        const createBooking = httpsCallable(functions, 'createCinemaBooking');
        const { data } = await createBooking({
          customerName: formData.name.trim(),
          customerPhone: formData.phone,
          movieId: bookingModal.movie.id,
          sessionDate: dateStr,
          sessionTime: bookingModal.session,
          seats: seatsSnapshot,
          promoCode: appliedPromo ? appliedPromo.code : null,
        });
        if (data?.bookingCode) issuedCode = data.bookingCode;
        if (typeof data?.totalPrice === 'number') finalTotalAmount = data.totalPrice;
      } else {
        const sessionId = `${bookingModal.movie.id}-${dateStr}-${bookingModal.session.replace(':', '')}`;
        const sessionRef = doc(db, 'sessions', sessionId);

        const { unitPrice, totalAmount } = localTotals;
        finalTotalAmount = totalAmount;

        await runTransaction(db, async (transaction) => {
          const sessionDoc = await transaction.get(sessionRef);
          const currentBooked = sessionDoc.exists() ? sessionDoc.data().bookedSeats || [] : [];
          const conflicts = seatsSnapshot.filter((seat) => currentBooked.includes(seat));
          if (conflicts.length > 0) {
            throw new Error('Вибачте, деякі місця щойно викупили. Оберіть інші.');
          }

          transaction.set(
            sessionRef,
            { bookedSeats: [...currentBooked, ...seatsSnapshot] },
            { merge: true }
          );
        });

        const orderPayload = {
          userId: currentUser.uid,
          bookingCode: issuedCode,
          customerName: formData.name.trim(),
          customerPhone: formData.phone,
          movieId: bookingModal.movie.id,
          movieTitle: bookingModal.movie.title,
          sessionDate: dateStr,
          sessionTime: bookingModal.session,
          seats: seatsSnapshot,
          unitPrice,
          totalPrice: totalAmount,
          promoUsed: appliedPromo ? appliedPromo.code : null,
          source: 'online_booking',
          createdAt: serverTimestamp(),
        };

        await addDoc(collection(db, 'orders'), orderPayload);

        await notifyBookingWebhook('cinema_order', {
          bookingCode: issuedCode,
          customerName: orderPayload.customerName,
          customerPhone: orderPayload.customerPhone,
          movieTitle: orderPayload.movieTitle,
          sessionDate: dateStr,
          sessionTime: bookingModal.session,
          seats: orderPayload.seats,
          totalPrice: totalAmount,
          promoUsed: orderPayload.promoUsed,
        });
      }

      setBookingCode(issuedCode);
      setConfirmedBooking({
        bookingCode: issuedCode,
        movieTitle: bookingModal.movie.title,
        sessionDate: selectedDate,
        sessionTime: bookingModal.session,
        seats: seatsSnapshot,
        totalAmount: finalTotalAmount,
      });
      saveMyTicket({
        bookingCode: issuedCode,
        movieTitle: bookingModal.movie.title,
        sessionDate: toDateInputValue(selectedDate),
        sessionTime: bookingModal.session,
        seats: seatsSnapshot,
        totalAmount: finalTotalAmount,
      });
      changeStep(2);
    } catch (error) {
      console.error('Booking Error:', error);
      const msg = error?.message || 'Сталася помилка. Спробуйте ще раз.';
      setBookingError(msg);
      if (msg.includes('щойно викупили') || msg.includes('щойно забронювали')) changeStep(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const scrollToSection = (e, sectionId) => {
    e.preventDefault();
    const element = document.getElementById(sectionId);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
    setIsMenuOpen(false);
  };

  const bookingContextValue = {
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
  };

  const moviesOnSelectedDate = useMemo(
    () => movies.filter((m) => isMovieActiveOnDate(m, afishaDate)),
    [movies, afishaDate]
  );

  const upcomingMovies = useMemo(() => {
    const today = parseLocalDate(new Date());
    if (!today) return [];
    return movies
      .filter((m) => {
        const start = parseLocalDate(m.startDate);
        return start && start > today;
      })
      .sort((a, b) => (parseLocalDate(a.startDate) || 0) - (parseLocalDate(b.startDate) || 0));
  }, [movies]);

  const filteredMovies = useMemo(() => {
    return moviesOnSelectedDate.filter((m) => {
      if (afishaFilter === '3d') return isMovie3D(m);
      if (afishaFilter === 'family') return m.rating === '0+' || m.rating === '6+';
      if (afishaFilter === 'evening') return m.rating === '12+' || m.rating === '16+' || m.rating === '18+';
      return true;
    });
  }, [moviesOnSelectedDate, afishaFilter]);

  const heroQuickSessions = useMemo(() => {
    const today = new Date();
    const list = [];
    for (const movie of movies) {
      if (!isMovieActiveOnDate(movie, today)) continue;
      for (const s of movie.sessions || []) {
        list.push({
          movie,
          time: s,
          is3d: isMovie3D(movie),
          isPast: isSessionPast(today, s),
        });
      }
    }
    return list.sort((a, b) => a.time.localeCompare(b.time)).slice(0, 6);
  }, [movies]);

  const afishaDateKey = toSessionDateKey(afishaDate);

  return (
    <div
      className="min-h-screen font-smooth selection:bg-[#A34A28] selection:text-white flex flex-col relative overflow-x-hidden"
      style={{ backgroundColor: COLORS.beige }}
    >
      <Navbar
        isScrolled={isScrolled}
        showCta={showBackToTop}
        activeSection={activeSection}
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
        scrollToSection={scrollToSection}
        openBookingSelection={openBookingSelection}
        scrollToTop={scrollToTop}
      />

      <main>
        {/* HERO В РІДНОМУ СТИЛІ MOKA CINEMA (#DFDACF + лого по центру + велике фото залу + швидка стрічка сеансів по нижньому краю) */}
        <section
          id="about"
          className="relative pt-20 pb-10 md:pt-32 md:pb-20 px-4 flex flex-col items-center text-center overflow-hidden lg:min-h-[100svh] justify-center hw-accel"
        >
          <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col items-center mt-2 md:mt-4">
            <div className="hidden md:block mb-3 scale-110 sm:scale-125 animate-fade-in-up">
              <Logo onClick={scrollToTop} />
            </div>

            <h1 className="text-[clamp(1.95rem,8.4vw,3.75rem)] font-extrabold tracking-[-0.03em] text-[#232521] leading-[1.08] mb-2.5">
              Кіно{' '}
              <span className="font-handwritten text-[#A34A28] font-bold text-[1.16em]">
                поруч зі смаком
              </span>
            </h1>

            <p className="text-sm sm:text-base md:text-lg text-[#232521]/78 max-w-2xl mx-auto font-medium leading-relaxed mb-5 md:mb-8">
              Затишна атмосфера, камерний зал на 30 преміальних крісел та великий екран у Маршинцях.
              Обирайте прем’єри онлайн — оплата на касі перед сеансом.
            </p>

            <div className="w-full relative rounded-[1.75rem] md:rounded-[2.75rem] overflow-hidden shadow-2xl border-4 border-white/85 group hw-accel bg-[#232521]">
              <div className="relative overflow-hidden">
                <div className="absolute top-3 left-3 sm:top-6 sm:left-6 z-20 bg-[#232521]/90 backdrop-blur-md px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full flex items-center gap-2 shadow-sm border border-[#DFDACF]/20">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isCinemaOpen
                        ? 'bg-[#D97952] shadow-[0_0_0_3px_rgba(217,121,82,0.28)]'
                        : 'bg-[#DFDACF]/45'
                    }`}
                  />
                  <span className="text-[11px] sm:text-xs font-bold text-[#DFDACF] tracking-wide tabular-nums">
                    {isCinemaOpen ? `Відкрито до 23:00 · 30 крісел` : `Зачинено · ${CONTACTS.hours}`}
                  </span>
                </div>

                <img
                  src={MOKA_PHOTOS.cinemaScreening}
                  alt="Сучасний інтер'єр преміального залу кінотеатру MOKA Cinema"
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-[34vh] min-h-[220px] sm:h-[44vh] md:h-[52vh] object-cover transition-transform duration-700 md:group-hover:scale-[1.03]"
                />
              </div>

              {/* На мобільному стрічка стоїть під фото (100% фото відкрите); на md+ — по нижньому краю фото */}
              <div className="relative md:absolute md:inset-x-5 md:bottom-5 z-20 bg-[#232521] md:bg-[#232521]/92 md:backdrop-blur-md md:border md:border-[#DFDACF]/20 md:rounded-2xl px-4 py-3.5 sm:px-5 sm:py-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 md:gap-3 text-left">
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-white tabular-nums">
                    Сеанси сьогодні · від 120 ₴
                  </p>
                  <p className="text-[11px] text-[#DFDACF]/75">
                    Натисни на час, щоб одразу обрати крісла
                  </p>
                </div>

                {heroQuickSessions.length > 0 ? (
                  <div className="relative min-w-0 md:max-w-[60%]">
                    <HorizontalScroller
                      className="min-w-0"
                      innerClassName="flex flex-nowrap md:flex-wrap gap-2 pr-6 md:pr-0"
                    >
                      {heroQuickSessions.map(({ movie, time, is3d }) => (
                        <button
                          key={`${movie.id}-${time}`}
                          type="button"
                          onClick={() => selectSession(movie, time, new Date())}
                          title={movie.title}
                          className="tactile shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#DFDACF]/12 hover:bg-[#A34A28] border border-[#DFDACF]/22 hover:border-[#A34A28] text-white text-xs font-extrabold tabular-nums inline-flex items-center justify-center cursor-pointer"
                        >
                          {time}
                          {is3d ? ' · 3D' : ''}
                        </button>
                      ))}
                    </HorizontalScroller>
                    <div
                      aria-hidden="true"
                      className="md:hidden pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#232521] to-transparent"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => scrollToSection(e, 'afisha')}
                    className="tactile min-h-[44px] px-5 py-2 rounded-full bg-[#A34A28] text-white text-xs font-extrabold inline-flex items-center justify-center cursor-pointer"
                  >
                    Дивитись афішу →
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* АФІША (фірмова темна #232521 секція з повними вертикальними постерами 2:3 + дати, фільтри та живі вільні місця) */}
        <section
          id="afisha"
          className="py-12 md:py-24 bg-[#232521] px-4 sm:px-6 rounded-[2rem] md:rounded-[3.5rem] mx-2 md:mx-6 shadow-xl relative z-20 hw-accel"
        >
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 lg:gap-6 mb-5 md:mb-8">
              <div>
                <span className="font-handwritten text-3xl text-[#D97952] block leading-none mb-1">
                  Афіша MOKA
                </span>
                <h2 className="text-3xl sm:text-5xl text-[#DFDACF] font-extrabold tracking-[-0.03em]">
                  Розклад сеансів
                </h2>
              </div>

              {/* Фільтри формату та віку (свайп пальцем + drag мишкою, без стрілочок) */}
              <HorizontalScroller
                className="min-w-0"
                innerClassName="flex flex-nowrap sm:flex-wrap gap-2 pb-1 sm:pb-0"
              >
                {[
                  { id: 'all', label: isLoadingMovies ? 'Усі' : `Усі (${moviesOnSelectedDate.length})` },
                  { id: '3d', label: '3D' },
                  { id: 'family', label: 'Сімейні 0+' },
                  { id: 'evening', label: 'Вечірні 16+' },
                ].map((f) => {
                  const active = afishaFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setAfishaFilter(f.id)}
                      className={`tactile shrink-0 min-h-[44px] px-4 py-2 rounded-full text-xs font-extrabold border inline-flex items-center justify-center cursor-pointer ${
                        active
                          ? 'bg-[#A34A28] border-[#A34A28] text-white'
                          : 'bg-transparent border-[#DFDACF]/20 text-[#DFDACF]/80 hover:border-[#DFDACF]/50 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </HorizontalScroller>
            </div>

            {/* 7-денна стрічка дат прямо в афіші (свайп пальцем + drag мишкою) */}
            <HorizontalScroller
              className="mb-6 md:mb-8"
              innerClassName="flex gap-2 pb-2"
            >
              {afishaDates.map((d, idx) => {
                const isSelected = toSessionDateKey(d) === afishaDateKey;
                const dayLabel = idx === 0 ? 'Сьогодні' : idx === 1 ? 'Завтра' : getWeekday(d);
                return (
                  <button
                    key={d.getTime()}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setAfishaDate(d)}
                    className={`tactile shrink-0 min-w-[84px] min-h-[54px] px-3.5 py-2.5 rounded-2xl border text-center cursor-pointer ${
                      isSelected
                        ? 'bg-[#DFDACF] border-[#DFDACF] text-[#232521] shadow-sm'
                        : 'bg-[#DFDACF]/6 border-[#DFDACF]/18 text-[#DFDACF] hover:border-[#D97952]'
                    }`}
                  >
                    <span className="block text-[11px] font-semibold opacity-80 capitalize">
                      {dayLabel}
                    </span>
                    <span className="block text-sm font-extrabold tabular-nums">
                      {d.getDate()} {getMonthShort(d)}
                    </span>
                  </button>
                );
              })}
            </HorizontalScroller>

            {isLoadingMovies ? (
              <div className="flex flex-col items-center justify-center py-20 text-[#DFDACF]">
                <Loader2 size={44} className="animate-spin text-[#D97952] mb-4" />
                <span className="uppercase font-bold tracking-widest text-xs">
                  Оновлюємо афішу...
                </span>
              </div>
            ) : filteredMovies.length === 0 ? (
              <div className="text-center py-16 text-[#DFDACF]/80">
                <p className="text-base font-semibold mb-4">
                  {moviesOnSelectedDate.length === 0
                    ? 'На обрану дату розклад ще формується.'
                    : 'За обраним фільтром сеансів немає.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (moviesOnSelectedDate.length === 0) {
                      setAfishaDate(afishaDates[0]);
                      setAfishaFilter('all');
                    } else {
                      setAfishaFilter('all');
                    }
                  }}
                  className="tactile min-h-[44px] px-6 py-2.5 rounded-full bg-[#DFDACF] text-[#232521] text-xs font-extrabold cursor-pointer"
                >
                  {moviesOnSelectedDate.length === 0
                    ? 'Сеанси на сьогодні'
                    : 'Показати всі фільми'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-5 md:gap-6">
                {filteredMovies.map((movie) => {
                  const firstSession = movie.sessions?.[0] || '';
                  const firstSessionId = firstSession
                    ? `${movie.id}-${afishaDateKey}-${String(firstSession).replace(':', '')}`
                    : '';
                  const freeCount =
                    firstSessionId && typeof sessionFreeMap[firstSessionId] === 'number'
                      ? sessionFreeMap[firstSessionId]
                      : HALL_CONFIG.totalSeats;
                  const movie3D = isMovie3D(movie);
                  const trailerId = extractYouTubeId(movie.trailerUrl);

                  return (
                    <article
                      key={movie.id}
                      className="bg-[#DFDACF]/[0.06] rounded-2xl sm:rounded-[1.75rem] overflow-hidden shadow-lg border border-[#DFDACF]/15 md:hover:border-[#D97952]/70 flex flex-col group md:hover:-translate-y-1.5 transition-[transform,border-color] duration-200 hw-accel"
                    >
                      {/* Повний вертикальний постер 2:3 — без вкладених інтерактивних елементів */}
                      <div className="aspect-[2/3] relative overflow-hidden bg-[#232521]">
                        <button
                          type="button"
                          onClick={() => handleMovieClick(movie, afishaDate)}
                          aria-label={`Обрати сеанс фільму ${movie.title}`}
                          className="block w-full h-full p-0 m-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#D97952]"
                        >
                          <img
                            src={movie.image}
                            alt={`Постер до фільму ${movie.title} в MOKA Cinema`}
                            loading="lazy"
                            className="w-full h-full object-cover md:group-hover:scale-[1.04] transition-transform duration-500"
                          />
                        </button>
                        <div className="pointer-events-none absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 flex gap-1">
                          {movie.rating && (
                            <span className="bg-[#232521]/90 backdrop-blur-sm text-[#DFDACF] px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-md text-[10px] font-extrabold border border-[#DFDACF]/20">
                              {movie.rating}
                            </span>
                          )}
                          {movie3D && (
                            <span className="bg-[#A34A28] text-white px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-md text-[10px] font-extrabold">
                              3D
                            </span>
                          )}
                        </div>
                        {trailerId && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveTrailer({ title: movie.title, videoId: trailerId })
                            }
                            aria-label={`Дивитись трейлер ${movie.title}`}
                            className="tactile absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#232521]/90 hover:bg-[#A34A28] text-white border border-[#DFDACF]/25 text-[11px] font-extrabold shadow-md cursor-pointer transition-colors"
                          >
                            <Play size={11} fill="currentColor" /> Трейлер
                          </button>
                        )}
                      </div>

                      <div className="p-3 sm:p-4 flex-1 flex flex-col">
                        <Link
                          to={`/cinema/film/${buildMovieSeo(movie).slug}`}
                          className="text-sm sm:text-base font-extrabold text-white hover:text-[#D97952] mb-1 leading-snug line-clamp-2 transition-colors"
                        >
                          {movie.title}
                        </Link>
                        <p className="text-[#DFDACF]/65 text-[11px] mb-2 font-medium line-clamp-1">
                          {movie.genre}
                        </p>

                        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#DFDACF]/75 mb-2.5 sm:mb-3 tabular-nums">
                          <span>
                            Вільно{' '}
                            <strong className="text-[#D97952] font-extrabold">
                              {freeCount}/{HALL_CONFIG.totalSeats}
                            </strong>
                          </span>
                          <Link
                            to={`/cinema/film/${buildMovieSeo(movie).slug}`}
                            className="font-bold text-[#DFDACF] hover:text-[#D97952] underline underline-offset-2 whitespace-nowrap py-1"
                          >
                            Детальніше
                          </Link>
                        </div>

                        <div className="mt-auto flex flex-col gap-1.5">
                          {movie.sessions?.map((session) => {
                            const ticketPrice = getTicketPrice(afishaDate, session);
                            return (
                              <button
                                key={session}
                                type="button"
                                onClick={() => selectSession(movie, session, afishaDate)}
                                className="group/btn tactile w-full min-h-[44px] bg-[#DFDACF] hover:bg-[#A34A28] text-[#232521] hover:text-white px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-between cursor-pointer tabular-nums"
                              >
                                <span className="inline-flex items-center gap-1 sm:gap-1.5">
                                  <Clock size={12} className="shrink-0" /> {session}
                                </span>
                                <span className="text-[#A34A28] group-hover/btn:text-white shrink-0">
                                  {ticketPrice} ₴ →
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Скоро у прокаті (показується лише якщо в базі є майбутні прем'єри) */}
            {upcomingMovies.length > 0 && (
              <div className="mt-12 md:mt-14 pt-8 md:pt-10 border-t border-[#DFDACF]/12">
                <div className="mb-5">
                  <span className="font-handwritten text-2xl text-[#D97952] block leading-none mb-1">
                    Анонси
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-[#DFDACF] tracking-tight">
                    Скоро у прокаті
                  </h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-5">
                  {upcomingMovies.map((movie) => {
                    const start = parseLocalDate(movie.startDate);
                    const trailerId = extractYouTubeId(movie.trailerUrl);
                    return (
                      <div
                        key={movie.id}
                        className="bg-[#DFDACF]/[0.05] rounded-2xl overflow-hidden border border-[#DFDACF]/15 flex flex-col"
                      >
                        <div className="aspect-[2/3] relative overflow-hidden bg-[#232521]">
                          <img
                            src={movie.image}
                            alt={`Постер ${movie.title}`}
                            loading="lazy"
                            className="w-full h-full object-cover opacity-90"
                          />
                          <span className="absolute top-2 left-2 bg-[#A34A28] text-white px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold">
                            {start ? `З ${start.getDate()} ${getMonthShort(start)}` : 'Скоро'}
                          </span>
                          {trailerId && (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTrailer({ title: movie.title, videoId: trailerId })
                              }
                              aria-label={`Дивитись трейлер ${movie.title}`}
                              className="tactile absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#232521]/92 hover:bg-[#A34A28] text-white border border-[#DFDACF]/25 text-[11px] font-extrabold cursor-pointer transition-colors"
                            >
                              <Play size={11} fill="currentColor" /> Трейлер
                            </button>
                          )}
                        </div>
                        <div className="p-3 flex flex-col gap-1">
                          <Link
                            to={`/cinema/film/${buildMovieSeo(movie).slug}`}
                            className="text-sm font-extrabold text-white hover:text-[#D97952] line-clamp-2 transition-colors"
                          >
                            {movie.title}
                          </Link>
                          <p className="text-[11px] text-[#DFDACF]/65 line-clamp-1">
                            {movie.genre}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* БРОНЮВАННЯ + КРОС-МІСТ «ВЕЧЕРЯ В MOKA RESTAURANT» */}
        <section
          id="book"
          className="py-12 md:py-24 bg-[#DFDACF] px-4 sm:px-6 max-w-7xl mx-auto"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-stretch">
            <div className="lg:col-span-7 bg-white p-6 sm:p-8 md:p-12 rounded-[2rem] md:rounded-[2.5rem] shadow-sm border border-[#232521]/10 flex flex-col justify-between text-left">
              <div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl text-[#A34A28] font-handwritten mb-3">
                  Бронювання квитків
                </h2>
                <p className="text-[#232521]/80 text-sm md:text-base font-medium mb-6 md:mb-8 max-w-lg leading-relaxed">
                  Забронюйте до 6 місць онлайн за 30 секунд — без передоплати, оплата на касі перед початком сеансу.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={openBookingSelection}
                  className="tactile btn-shine inline-flex items-center justify-center gap-2.5 w-full sm:w-auto min-h-[48px] bg-[#232521] text-[#DFDACF] py-3.5 px-7 rounded-full text-sm font-extrabold tracking-wide shadow-lg hover:bg-[#A34A28] hover:text-white cursor-pointer"
                >
                  <Ticket size={18} /> Забронювати квитки <ArrowRight size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsHallModalOpen(true)}
                  className="tactile inline-flex items-center justify-center gap-2 flex-1 sm:flex-none min-h-[48px] bg-[#F6F2EB] text-[#232521] border border-[#232521]/15 py-3 px-5 rounded-full text-xs sm:text-sm font-extrabold hover:border-[#A34A28] hover:text-[#A34A28] cursor-pointer"
                >
                  <Sparkles size={16} /> Зал для своїх
                </button>
                <button
                  type="button"
                  onClick={() => setIsMyTicketsOpen(true)}
                  className="tactile inline-flex items-center justify-center gap-2 flex-1 sm:flex-none min-h-[48px] bg-[#F6F2EB] text-[#232521] border border-[#232521]/15 py-3 px-5 rounded-full text-xs sm:text-sm font-extrabold hover:border-[#A34A28] hover:text-[#A34A28] cursor-pointer"
                >
                  <Ticket size={16} /> Мій квиток
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#232521] text-[#DFDACF] p-6 sm:p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] shadow-lg flex flex-col justify-between gap-5">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#D97952] mb-2">
                  <Utensils size={14} /> Вечеря до або після сеансу
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-3">
                  MOKA Restaurant поруч
                </h3>
                <p className="text-sm text-[#DFDACF]/80 leading-relaxed">
                  Піч на дровах, авторський бар і дитяча кімната з нянею в тому ж комплексі ТРЦ «Mary-Gio».
                  Завітайте на вечерю перед фільмом!
                </p>
              </div>
              <Link
                to="/restaurant"
                className="tactile inline-flex items-center justify-center gap-2 w-full sm:w-auto sm:self-start min-h-[44px] px-6 py-3 rounded-full bg-[#DFDACF] hover:bg-[#A34A28] text-[#232521] hover:text-white text-xs sm:text-sm font-extrabold"
              >
                Перейти в Ресторан <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        {/* ГАЛЕРЕЯ (фірмові 3 біжучі стрічки з реальних фото MOKA — збережені 1:1!) */}
        <section
          id="gallery"
          className="py-12 md:py-24 z-0 overflow-hidden border-t border-[#232521]/10"
          style={{ backgroundColor: COLORS.beige }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-10 md:mb-14">
              <h2 className="text-4xl md:text-5xl text-[#232521] font-handwritten mb-3">
                Атмосфера комплексу MOKA
              </h2>
              <p className="text-[#232521]/75 font-medium max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
                Камерний кінозал на 30 крісел і ресторан із піччю на дровах та авторським баром — усе під одним дахом у ТРЦ «Mary-Gio».
              </p>
            </div>
          </div>

          <div className="relative w-full overflow-hidden flex flex-col gap-4 sm:gap-6 bg-[#DFDACF] py-4 hw-accel">
            <div className="track-left track-hover flex gap-4 sm:gap-6">
              {[...ROW_1, ...ROW_1].map((item, idx) => (
                <button
                  key={`r1-${idx}`}
                  type="button"
                  onClick={() => setGalleryImg(item.src)}
                  aria-label={`Відкрити фото залу MOKA Cinema ${idx + 1}`}
                  className={`h-[140px] md:h-[220px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-md border-2 md:border-4 border-white/60 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}
                >
                  <img
                    src={item.src}
                    alt={`Комфортний зал MOKA Cinema - Фото ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>

            <div className="track-right track-hover flex gap-4 sm:gap-6">
              {[...ROW_2, ...ROW_2].map((item, idx) => (
                <button
                  key={`r2-${idx}`}
                  type="button"
                  onClick={() => setGalleryImg(item.src)}
                  aria-label={`Відкрити фото інтер'єру MOKA Cinema ${idx + 1}`}
                  className={`h-[180px] md:h-[280px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-lg border-2 md:border-4 border-white/60 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}
                >
                  <img
                    src={item.src}
                    alt={`Екран та зручні крісла в MOKA Cinema - Фото ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>

            <div className="track-left-fast track-hover flex gap-4 sm:gap-6">
              {[...ROW_3, ...ROW_3].map((item, idx) => (
                <button
                  key={`r3-${idx}`}
                  type="button"
                  onClick={() => setGalleryImg(item.src)}
                  aria-label={`Відкрити фото комплексу MOKA ${idx + 1}`}
                  className={`h-[120px] md:h-[180px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-md border-2 md:border-4 border-white/60 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}
                >
                  <img
                    src={item.src}
                    alt={`Інтер'єр комплексу MOKA - Фото ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      <div className="pb-16 md:pb-0">
        <Footer scrollToTop={scrollToTop} />
      </div>

      {/* Липка нижня панель на мобільному (Everyman / Mobile-Native з Safe Area) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#232521]/95 backdrop-blur-md border-t border-[#DFDACF]/15 px-4 pt-2.5 pb-safe flex items-center justify-between gap-3 text-[#DFDACF]">
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-white truncate">Сеанси сьогодні</p>
          <p className="text-[11px] text-[#DFDACF]/75 tabular-nums">Зал 30 крісел · від 120 ₴</p>
        </div>
        <button
          type="button"
          onClick={openBookingSelection}
          className="tactile shrink-0 min-h-[44px] px-5 py-2.5 rounded-full bg-[#A34A28] text-white text-xs font-extrabold tracking-wide shadow-md inline-flex items-center justify-center cursor-pointer"
        >
          Обрати квитки
        </button>
      </div>

      {/* Фірмовий лайтбокс галереї з zoom-in та закриттям по Esc */}
      {galleryImg && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#232521]/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Збільшене фото MOKA Cinema"
          onClick={() => setGalleryImg(null)}
        >
          <button
            type="button"
            className="tactile absolute top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors z-[210] text-white cursor-pointer"
            aria-label="Закрити галерею"
            onClick={(e) => {
              e.stopPropagation();
              setGalleryImg(null);
            }}
          >
            <X className="w-6 h-6" />
          </button>
          <div
            className="relative max-w-5xl w-full flex flex-col items-center animate-zoom-in"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={galleryImg}
              className="max-h-[80vh] w-auto rounded-3xl border-4 border-white shadow-2xl object-contain"
              alt="Збільшене фото інтер'єру кінотеатру MOKA"
            />
            <p className="text-white text-center mt-6 font-handwritten text-xl tracking-widest opacity-70">
              Фото закриється через 10 сек
            </p>
          </div>
        </div>
      )}

      <BookingContext.Provider value={bookingContextValue}>
        <BookingModal />
      </BookingContext.Provider>

      <PrivateHallModal isOpen={isHallModalOpen} onClose={() => setIsHallModalOpen(false)} />
      <MyTicketsModal isOpen={isMyTicketsOpen} onClose={() => setIsMyTicketsOpen(false)} />

      {/* Модальне вікно YouTube-трейлера */}
      <ModalShell
        isOpen={Boolean(activeTrailer)}
        onClose={() => setActiveTrailer(null)}
        title={activeTrailer ? `Трейлер: ${activeTrailer.title}` : 'Трейлер'}
        maxWidthClass="max-w-3xl"
        panelClassName="!bg-[#232521] !border-[#DFDACF]/20"
      >
        {activeTrailer && (
          <div className="p-3 sm:p-5 space-y-3">
            <h3 className="text-base sm:text-lg font-extrabold text-[#DFDACF] pr-12 truncate">
              {activeTrailer.title}
            </h3>
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeTrailer.videoId}?autoplay=1&rel=0`}
                title={`Трейлер ${activeTrailer.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </div>
        )}
      </ModalShell>

      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Повернутися вгору"
        className={`tactile fixed bottom-22 right-3 md:bottom-5 md:right-5 w-11 h-11 md:w-12 md:h-12 bg-[#232521]/85 hover:bg-[#A34A28] backdrop-blur-sm border border-[#DFDACF]/20 text-white rounded-full flex items-center justify-center shadow-lg transition-[opacity,transform,background-color] duration-300 z-30 cursor-pointer ${
          showBackToTop
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-10 pointer-events-none'
        }`}
      >
        <ArrowUp size={20} />
      </button>
    </div>
  );
}
