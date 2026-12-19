import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUp, Clock, Loader2, Ticket, X } from 'lucide-react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import toast from 'react-hot-toast';
import { auth, db, functions, USE_SERVER_BOOKING } from '../../shared/firebase';
import { COLORS, CONTACTS, MOKA_PHOTOS, ROW_1, ROW_2, ROW_3 } from '../../shared/data';
import {
  formatPhoneInput,
  getDatesForMovie,
  isComplexOpenNow,
  isSessionPast,
  isValidUkrainianPhone,
  parseLocalDate,
  toSessionDateKey,
} from '../../shared/helpers';
import { calculateOrderTotals, HALL_CONFIG } from '../../shared/pricing';
import { notifyBookingWebhook } from '../../shared/notifications';
import Navbar from '../components/Navbar';
import Logo from '../components/Logo';
import Footer from '../components/Footer';
import BookingModal from '../components/BookingModal';
import { BookingContext } from '../BookingContext';

export default function Cinema() {
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [isCinemaOpen, setIsCinemaOpen] = useState(() => isComplexOpenNow());

  const [movies, setMovies] = useState([]);
  const [isLoadingMovies, setIsLoadingMovies] = useState(true);

  const [availableDates, setAvailableDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [galleryImg, setGalleryImg] = useState(null);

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
  const [formData, setFormData] = useState({ name: '', phone: '+380' });

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'movies'));
        const fetchedMovies = querySnapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...data,
              startDate: parseLocalDate(data.startDate) || new Date(),
              endDate: parseLocalDate(data.endDate) || new Date(),
              sessions: Array.isArray(data.sessions) ? data.sessions : [],
            };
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

  const handleMovieClick = (movie) => {
    setSelectedSeats([]);
    setAppliedPromo(null);
    const dates = getDatesForMovie(movie);
    setAvailableDates(dates);

    let defaultDate = dates[0] || new Date();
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

  const selectSession = (movie, clickedSession) => {
    setSelectedSeats([]);
    setAppliedPromo(null);
    const dates = getDatesForMovie(movie);
    setAvailableDates(dates);
    let defaultDate = dates[0] || new Date();
    if (isSessionPast(defaultDate, clickedSession) && dates.length > 1) {
      defaultDate = dates[1];
    }
    setSelectedDate(defaultDate);
    setBookingModal({ isOpen: true, movie, session: clickedSession });
    setCheckoutStep(0);
    setBookingError('');
  };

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

      if (USE_SERVER_BOOKING) {
        const createBooking = httpsCallable(functions, 'createCinemaBooking');
        await createBooking({
          customerName: formData.name.trim(),
          customerPhone: formData.phone,
          movieId: bookingModal.movie.id,
          sessionDate: dateStr,
          sessionTime: bookingModal.session,
          seats: [...selectedSeats],
          promoCode: appliedPromo ? appliedPromo.code : null,
        });
      } else {
        const sessionId = `${bookingModal.movie.id}-${dateStr}-${bookingModal.session.replace(':', '')}`;
        const sessionRef = doc(db, 'sessions', sessionId);

        const { unitPrice, totalAmount } = calculateOrderTotals({
          date: selectedDate,
          sessionTime: bookingModal.session,
          seatCount: selectedSeats.length,
          discountPercent: appliedPromo?.discount || 0,
        });

        await runTransaction(db, async (transaction) => {
          const sessionDoc = await transaction.get(sessionRef);
          const currentBooked = sessionDoc.exists() ? sessionDoc.data().bookedSeats || [] : [];
          const conflicts = selectedSeats.filter((seat) => currentBooked.includes(seat));
          if (conflicts.length > 0) {
            throw new Error('Вибачте, деякі місця щойно викупили. Оберіть інші.');
          }

          transaction.set(
            sessionRef,
            { bookedSeats: [...currentBooked, ...selectedSeats] },
            { merge: true }
          );
        });

        const orderPayload = {
          userId: currentUser.uid,
          customerName: formData.name.trim(),
          customerPhone: formData.phone,
          movieId: bookingModal.movie.id,
          movieTitle: bookingModal.movie.title,
          sessionDate: dateStr,
          sessionTime: bookingModal.session,
          seats: [...selectedSeats],
          unitPrice,
          totalPrice: totalAmount,
          promoUsed: appliedPromo ? appliedPromo.code : null,
          source: 'online_booking',
          createdAt: serverTimestamp(),
        };

        await addDoc(collection(db, 'orders'), orderPayload);

        await notifyBookingWebhook('cinema_order', {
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
  };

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
        {/* HERO (оригінальна центрована композиція + реальне фото кінозалу MOKA) */}
        <section
          id="about"
          className="relative pt-36 pb-20 md:pt-44 md:pb-24 px-4 flex flex-col items-center text-center overflow-hidden min-h-[90vh] justify-center hw-accel"
        >
          <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-[#A34A28]/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-white/40 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col items-center mt-10">
            <div className="mb-4 scale-125 animate-fade-in-up">
              <Logo onClick={scrollToTop} />
            </div>

            <h1
              className="text-4xl md:text-5xl lg:text-6xl text-[#232521] uppercase tracking-[0.05em] font-light leading-tight mb-2 max-w-4xl animate-fade-in-up"
              style={{ animationDelay: '100ms' }}
            >
              Кінотеатр MOKA Cinema в Маршинцях
            </h1>

            <h2
              className="text-3xl md:text-5xl lg:text-6xl text-[#A34A28] font-handwritten mb-8 transform -rotate-2 animate-fade-in-up drop-shadow-sm"
              style={{ animationDelay: '200ms' }}
            >
              Кіно поруч зі смаком
            </h2>

            <p
              className="text-base md:text-lg text-[#4a4a4a] max-w-2xl mx-auto font-medium leading-relaxed mb-10 animate-fade-in-up"
              style={{ animationDelay: '300ms' }}
            >
              Затишна атмосфера, преміальні крісла та великий екран. Обирайте найсвіжіші
              прем&apos;єри — і насолоджуйтесь кіносвітом.
            </p>

            <div
              className="w-full relative rounded-[2rem] md:rounded-[3rem] overflow-hidden shadow-2xl border-[6px] border-white/80 group animate-fade-in-up hw-accel"
              style={{ animationDelay: '400ms' }}
            >
              <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 bg-white/95 px-4 py-2 rounded-full flex items-center gap-2 shadow-sm border border-white">
                {isCinemaOpen ? (
                  <>
                    <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
                    <span className="text-[10px] sm:text-xs font-bold text-[#232521] uppercase tracking-widest mt-0.5">
                      Відкрито зараз
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-red-500 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
                    <span className="text-[10px] sm:text-xs font-bold text-[#232521] uppercase tracking-widest mt-0.5">
                      Зараз зачинено
                    </span>
                  </>
                )}
              </div>

              <img
                src={MOKA_PHOTOS.cinemaScreening}
                alt="Сучасний інтер'єр преміального залу кінотеатру MOKA Cinema"
                loading="eager"
                fetchPriority="high"
                className="w-full h-[35vh] md:h-[52vh] object-cover md:group-hover:scale-105 transition-transform duration-1000"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#232521] via-transparent to-transparent flex flex-col items-center justify-end pb-8 px-4 opacity-85 md:opacity-100">
                <button
                  type="button"
                  onClick={(e) => scrollToSection(e, 'afisha')}
                  className="btn-shine bg-white/20 border border-white/40 text-white px-8 py-4 rounded-full font-bold uppercase tracking-widest text-sm hover:bg-[#A34A28] hover:border-transparent transition-all shadow-md md:hover:-translate-y-1 cursor-pointer"
                >
                  Дивитись афішу
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* АФІША (оригінальна темна секція з круглим верхом + актуальні 5 фільмів) */}
        <section
          id="afisha"
          className="py-20 md:py-24 bg-[#232521] px-4 sm:px-6 rounded-t-[3rem] md:rounded-t-[4rem] shadow-xl relative z-20 hw-accel"
        >
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col items-center text-center mb-12 md:mb-16">
              <h2 className="text-4xl md:text-5xl text-[#DFDACF] font-handwritten mb-4">
                Розклад сеансів
              </h2>
              <p className="text-[#DFDACF]/80 font-light max-w-xl leading-relaxed text-sm md:text-base">
                Зал на 30 крісел · Натисніть на фільм, щоб обрати дату та місця.
              </p>
            </div>

            {isLoadingMovies ? (
              <div className="flex flex-col items-center justify-center py-20 text-[#DFDACF]">
                <Loader2 size={48} className="animate-spin text-[#A34A28] mb-4" />
                <span className="uppercase font-bold tracking-widest text-sm">
                  Оновлюємо афішу...
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                {movies.map((movie) => (
                  <article
                    key={movie.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Обрати сеанс фільму ${movie.title}`}
                    onClick={() => handleMovieClick(movie)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleMovieClick(movie);
                      }
                    }}
                    className="bg-[#1a1b18] rounded-[2rem] md:rounded-[2.5rem] overflow-hidden shadow-lg border border-white/5 md:hover:border-[#D97952]/60 focus-visible:outline-2 focus-visible:outline-[#D97952] flex flex-col group cursor-pointer md:hover:-translate-y-2 transition-[transform,border-color] duration-300 hw-accel"
                  >
                    <div className="aspect-[3/4] relative overflow-hidden rounded-t-[2rem] md:rounded-t-[2.5rem]">
                      <img
                        src={movie.image}
                        alt={`Постер до фільму ${movie.title} в MOKA Cinema`}
                        loading="lazy"
                        className="w-full h-full object-cover md:group-hover:scale-105 transition-transform duration-700 opacity-95"
                      />
                      {movie.rating && movie.rating !== '0+' && (
                        <div className="absolute top-4 right-4 bg-white/95 text-[#A34A28] px-3 py-1 rounded-full text-xs font-black tracking-widest shadow-sm border border-[#A34A28]/20">
                          {movie.rating}
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/50 opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                        <div className="bg-[#A34A28] text-white px-8 py-4 rounded-full font-black uppercase tracking-widest text-sm flex items-center gap-2 transform md:group-hover:scale-110 transition-transform cursor-pointer">
                          <Ticket size={18} /> ЗАБРОНЮВАТИ
                        </div>
                      </div>
                    </div>

                    <div className="p-6 md:p-8 flex-1 flex flex-col bg-gradient-to-b from-[#1f211d] to-[#141512]">
                      <h3 className="text-xl md:text-2xl text-white font-bold mb-1 leading-tight md:group-hover:text-[#DFDACF] transition-colors">
                        {movie.title}
                      </h3>
                      <p className="text-[#888] text-[10px] md:text-xs uppercase tracking-widest mb-6 font-semibold">
                        {movie.genre}
                      </p>
                      <div className="mt-auto flex items-center justify-between">
                        <div className="flex gap-2 flex-wrap">
                          {movie.sessions?.map((session) => (
                            <button
                              key={session}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectSession(movie, session);
                              }}
                              className="bg-white/10 hover:bg-[#A34A28] text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
                            >
                              <Clock size={14} className="opacity-70" /> {session}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* КВИТКИ ОНЛАЙН (оригінальна бежева секція з білою карткою) */}
        <section
          id="book"
          className="relative py-24 md:py-32 bg-[#DFDACF] px-4 flex justify-center items-center rounded-b-[3rem] md:rounded-b-[4rem] z-10 shadow-sm border-b border-black/5 hw-accel"
        >
          <div className="relative z-10 bg-white/90 backdrop-blur-md p-8 md:p-16 rounded-[2.5rem] max-w-3xl w-full text-center shadow-xl border border-white">
            <h2 className="text-4xl md:text-6xl text-[#A34A28] font-handwritten mb-4 md:mb-6">
              Бронювання квитків
            </h2>
            <p className="text-[#4a4a4a] text-sm md:text-lg font-medium mb-10 max-w-md mx-auto">
              Забронюйте місця онлайн за кілька кліків — оплата відбувається на касі перед початком сеансу.
            </p>
            <button
              type="button"
              onClick={openBookingSelection}
              className="btn-shine inline-flex items-center justify-center gap-3 w-full sm:w-auto bg-[#232521] text-[#DFDACF] py-5 px-10 rounded-full text-sm uppercase tracking-widest transition-[background-color,color,transform] font-black shadow-lg md:hover:bg-[#A34A28] md:hover:text-white md:hover:-translate-y-1 active:scale-[0.96] cursor-pointer"
            >
              ЗАБРОНЮВАТИ КВИТКИ <ArrowRight size={20} />
            </button>
          </div>
        </section>

        {/* ГАЛЕРЕЯ (оригінальні 3 біжучі стрічки, але з реальних фото MOKA!) */}
        <section
          id="gallery"
          className="py-24 z-0 overflow-hidden"
          style={{ backgroundColor: COLORS.beige }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 md:mt-10">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-4xl md:text-5xl text-[#232521] font-handwritten mb-4">
                Галерея кінотеатру
              </h2>
              <p className="text-[#4a4a4a] font-medium max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
                Комфортні крісла, великий екран, сучасний звук — усе для вашого задоволення.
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
                  className={`h-[140px] md:h-[220px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-md border-2 md:border-4 border-white/50 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}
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
                  className={`h-[180px] md:h-[280px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-lg border-2 md:border-4 border-white/50 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}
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
                  className={`h-[120px] md:h-[180px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-md border-2 md:border-4 border-white/50 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}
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

      <Footer scrollToTop={scrollToTop} />

      {/* Оригінальний лайтбокс галереї з zoom-in та закриттям по Esc */}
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
            className="absolute top-6 right-6 p-3 rounded-full hover:bg-white/10 transition-colors z-[210] text-white cursor-pointer"
            aria-label="Закрити галерею"
            onClick={(e) => {
              e.stopPropagation();
              setGalleryImg(null);
            }}
          >
            <X className="w-8 h-8" />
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
