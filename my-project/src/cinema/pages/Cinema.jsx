import React, { useState, useEffect, createContext } from 'react';
import { ArrowUp, Clock, Ticket, ArrowRight, Loader2 } from 'lucide-react';
import { signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { doc, onSnapshot, collection, getDocs, addDoc, serverTimestamp, runTransaction } from 'firebase/firestore';
import { auth, db } from '../../shared/firebase'; 
import { COLORS, ROW_1, ROW_2, ROW_3 } from '../../shared/data'; 
import { getDatesForMovie, isSessionPast } from '../../shared/helpers';
import Navbar from '../components/Navbar';
import Logo from '../components/Logo';
import Footer from '../components/Footer';
import BookingModal from '../components/BookingModal';

export const BookingContext = createContext(null);

export default function Cinema() {
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  const [scrollY, setScrollY] = useState(0);
  const [isCinemaOpen, setIsCinemaOpen] = useState(true);
  
  const [movies, setMovies] = useState([]); 
  const [isLoadingMovies, setIsLoadingMovies] = useState(true);
  
  const [availableDates, setAvailableDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [galleryImg, setGalleryImg] = useState(null);
  
  const [bookingModal, setBookingModal] = useState({ isOpen: false, movie: null, session: null });
  const [checkoutStep, setCheckoutStep] = useState(-1); 
  
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  
  const [formData, setFormData] = useState({ name: '', phone: '+380' });
  const ticketPrice = 200; 

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'movies'));
        const fetchedMovies = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date(data.startDate),
            endDate: data.endDate?.toDate ? data.endDate.toDate() : new Date(data.endDate),
          };
        });
        setMovies(fetchedMovies);
      } catch (error) {
        console.error("Помилка завантаження фільмів:", error);
      } finally {
        setIsLoadingMovies(false);
      }
    };
    fetchMovies();
  }, []);

  useEffect(() => {
    if (!document.getElementById('moka-fonts')) {
      const link = document.createElement('link');
      link.id = 'moka-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@400;500;600;700&family=Nunito:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300&display=swap';
      document.head.appendChild(link);
    }
  }, []);
  useEffect(() => {
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.name = 'description';
      document.head.appendChild(metaDescription);
    }

    const setOgTag = (property, content) => {
      let tag = document.querySelector(`meta[property="${property}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    if (bookingModal.isOpen && bookingModal.movie) {
      const sessionInfo = bookingModal.session ? ` на ${bookingModal.session}` : '';
      const titleText = `Квитки на фільм «${bookingModal.movie.title}»${sessionInfo} | MOKA Cinema`;
      const descText = `Онлайн-бронювання квитків на сеанс «${bookingModal.movie.title}» в затишному камерному кінотеатрі MOKA Cinema (с. Маршинці). Обирайте найкращі місця!`;
      
      document.title = titleText;
      metaDescription.setAttribute('content', descText);
      
      // Якщо скидають лінк під час вибору фільму - підтягується постер фільму!
      setOgTag('og:title', titleText);
      setOgTag('og:description', descText);
      setOgTag('og:image', bookingModal.movie.image);
      setOgTag('og:type', 'website');
    } else {
      const defaultTitle = "MOKA Cinema — Камерний кінотеатр у Маршинцях | Афіша та квитки";
      const defaultDesc = "Преміальний камерний кінотеатр MOKA Cinema в с. Маршинці (Новоселиця), розташований у ресторанному комплексі MOKA. Актуальна афіша, сучасний звук та онлайн-бронювання.";

      document.title = defaultTitle;
      metaDescription.setAttribute('content', defaultDesc);
      
      setOgTag('og:title', defaultTitle);
      setOgTag('og:description', defaultDesc);
      setOgTag('og:image', 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80');
      setOgTag('og:type', 'website');
    }
  }, [bookingModal.isOpen, bookingModal.movie, bookingModal.session]);
  
  useEffect(() => {
    const checkOpenStatus = () => {
      const hours = new Date().getHours();
      setIsCinemaOpen(hours >= 11 && hours < 23);
    };
    checkOpenStatus();
    const interval = setInterval(checkOpenStatus, 60000); 
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth Error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !bookingModal.isOpen || !bookingModal.movie || !bookingModal.session || checkoutStep < 0 || !selectedDate) return;
    
    const dateStr = `${selectedDate.getFullYear()}${(selectedDate.getMonth() + 1).toString().padStart(2, '0')}${selectedDate.getDate().toString().padStart(2, '0')}`;
    const sessionId = `${bookingModal.movie.id}-${dateStr}-${bookingModal.session.replace(':', '')}`;
    const sessionRef = doc(db, 'sessions', sessionId);

    const unsubscribe = onSnapshot(sessionRef, (docSnap) => {
      if (docSnap.exists()) {
        setOccupiedSeats(docSnap.data().bookedSeats || []);
      } else {
        setOccupiedSeats([]);
      }
      setSelectedSeats(prev => {
        if (!docSnap.exists()) return prev;
        const booked = docSnap.data().bookedSeats || [];
        return prev.filter(seat => !booked.includes(seat));
      });
    }, (error) => console.error("Sync Error:", error));

    return () => unsubscribe();
  }, [user, bookingModal, checkoutStep, selectedDate]);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          const sections = ['about', 'afisha', 'book', 'gallery', 'contacts'];
          const scrollPosition = window.scrollY + 300; 

          for (const section of sections) {
            const element = document.getElementById(section);
            if (element) {
              const offsetTop = element.offsetTop;
              const offsetBottom = offsetTop + element.offsetHeight;
              if (scrollPosition >= offsetTop && scrollPosition < offsetBottom) {
                setActiveSection(section);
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
    if (bookingModal.isOpen || galleryImg) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [bookingModal.isOpen, galleryImg]);

  useEffect(() => {
    if (galleryImg) {
      const t = setTimeout(() => setGalleryImg(null), 10000);
      return () => clearTimeout(t);
    }
  }, [galleryImg]);

  const toggleSeat = (seatId) => {
    if (occupiedSeats.includes(seatId) || isSessionPast(selectedDate, bookingModal.session)) return;
    if (selectedSeats.includes(seatId)) {
      setSelectedSeats(selectedSeats.filter(s => s !== seatId));
    } else {
      setSelectedSeats([...selectedSeats, seatId]);
    }
  };

  const openBookingSelection = () => {
    setBookingModal({ isOpen: true, movie: null, session: null });
    setCheckoutStep(-1);
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    setSelectedSeats([]);
    if (bookingModal.movie && isSessionPast(date, bookingModal.session)) {
      const futureSession = bookingModal.movie.sessions.find(s => !isSessionPast(date, s));
      if (futureSession) {
        setBookingModal(prev => ({...prev, session: futureSession}));
      }
    }
  };

  const handleMovieClick = (movie) => {
    setSelectedSeats([]); 
    const dates = getDatesForMovie(movie);
    setAvailableDates(dates);
    
    let defaultDate = dates[0];
    let defaultSession = movie.sessions[0];

    if (isSessionPast(defaultDate, defaultSession)) {
      const futureSession = movie.sessions.find(s => !isSessionPast(defaultDate, s));
      if (futureSession) {
        defaultSession = futureSession;
      } else if (dates.length > 1) {
        defaultDate = dates[1];
        defaultSession = movie.sessions[0];
      }
    }

    setSelectedDate(defaultDate);
    setBookingModal({ isOpen: true, movie: movie, session: defaultSession });
    setCheckoutStep(0);
  };

  const selectSession = (movie, clickedSession) => {
    setSelectedSeats([]);
    const dates = getDatesForMovie(movie);
    setAvailableDates(dates);
    let defaultDate = dates[0];
    if (isSessionPast(defaultDate, clickedSession) && dates.length > 1) {
      defaultDate = dates[1]; 
    }
    setSelectedDate(defaultDate);
    setBookingModal({ isOpen: true, movie, session: clickedSession });
    setCheckoutStep(0); 
  };

  const changeStep = (newStep) => {
    setCheckoutStep(newStep); 
  };

  const closeModal = () => {
    setBookingModal({ isOpen: false, movie: null, session: null });
    setSelectedSeats([]);
    setCheckoutStep(-1);
    setBookingError("");
    setPhoneError("");
    setFormData({ name: '', phone: '+380' });
  };

  const handlePhoneChange = (e) => {
    let val = e.target.value.replace(/[^\d+]/g, '');
    if (!val.startsWith('+380')) {
      if (val.startsWith('380')) val = '+' + val;
      else if (val.startsWith('+38') || val === '+3' || val === '+') {} 
      else val = '+380'; 
    }
    if (val.length > 13) val = val.slice(0, 13);
    setFormData({ ...formData, phone: val });
    if (phoneError) setPhoneError("");
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setBookingError("");
    setPhoneError("");

    if (!formData.name.trim()) return setBookingError("Введіть ваше ім'я");
    if (!/^\+380\d{9}$/.test(formData.phone)) return setPhoneError("Введіть коректний номер");
    if (selectedSeats.length === 0) return setBookingError("Ви не вибрали жодного місця");

    setIsProcessing(true);

    try {
      const dateStr = `${selectedDate.getFullYear()}${(selectedDate.getMonth() + 1).toString().padStart(2, '0')}${selectedDate.getDate().toString().padStart(2, '0')}`;
      const sessionId = `${bookingModal.movie.id}-${dateStr}-${bookingModal.session.replace(':', '')}`;
      const sessionRef = doc(db, 'sessions', sessionId);
      
      // 1. Бронюємо місця, щоб ніхто не купив їх одночасно
      await runTransaction(db, async (transaction) => {
        const sessionDoc = await transaction.get(sessionRef);
        let currentBooked = [];
        if (sessionDoc.exists()) {
          currentBooked = sessionDoc.data().bookedSeats || [];
        }

        const conflicts = selectedSeats.filter(seat => currentBooked.includes(seat));
        if (conflicts.length > 0) {
          throw new Error("Вибачте, деякі місця щойно викупили. Оберіть інші.");
        }

        transaction.set(sessionRef, { bookedSeats: [...currentBooked, ...selectedSeats] }, { merge: true });
      });

      // Визначаємо фінальну суму (якщо був промокод, беремо суму зі знижкою)
      const amountToSave = formData.discountedPrice || (selectedSeats.length * ticketPrice);

      // 2. Зберігаємо замовлення в базу Firebase
      await addDoc(collection(db, 'orders'), {
        customerName: formData.name,
        customerPhone: formData.phone,
        movieId: bookingModal.movie.id,
        movieTitle: bookingModal.movie.title,
        sessionDate: dateStr,
        sessionTime: bookingModal.session,
        seats: selectedSeats,
        totalPrice: amountToSave,
        promoUsed: formData.promoUsed || null,
        createdAt: serverTimestamp()
      });

      // ==========================================
      // 3. ВІДПРАВКА ПОВІДОМЛЕННЯ В TELEGRAM
      // ==========================================
      try {
        const BOT_TOKEN = "8973066774:AAFH1Eyki_vCZQbrSU55ZV9Xkb99wFJh0bM"; 
        const CHAT_ID = "963573685"; 
        
        const promoText = formData.promoUsed ? `\n🎟 Промокод: <b>${formData.promoUsed}</b>` : "";
        const textMessage = `🎬 <b>Нова бронь квитків (Сайт)!</b>\n\n👤 Ім'я: ${formData.name}\n📞 Телефон: ${formData.phone}\n🍿 Фільм: ${bookingModal.movie.title}\n📅 Дата: ${dateStr} о ${bookingModal.session}\n🪑 Місця: ${selectedSeats.join(', ')}\n💵 Сума: ${amountToSave} ₴${promoText}`;

        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: CHAT_ID,
            text: textMessage,
            parse_mode: 'HTML' 
          })
        });
      } catch (tgError) {
        console.error("Не вдалося відправити повідомлення в ТГ:", tgError);
      }
      // ==========================================

      // 4. Показуємо клієнту вікно "Успішно"
      changeStep(2);
    } catch (error) {
      console.error("Booking Error:", error);
      setBookingError(error.message || "Сталася помилка. Спробуйте ще раз.");
      if (error.message.includes("щойно викупили")) changeStep(0);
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
    movies, bookingModal, setBookingModal, checkoutStep, closeModal, handleMovieClick, 
    selectSession, availableDates, selectedDate, handleDateChange, occupiedSeats, 
    selectedSeats, toggleSeat, changeStep, formData, setFormData, handlePhoneChange,
    phoneError, bookingError, isProcessing, handlePaymentSubmit, ticketPrice
  };

  return (
    <div className="min-h-screen font-smooth selection:bg-[#A34A28] selection:text-white flex flex-col relative overflow-x-hidden" style={{ backgroundColor: COLORS.beige }}>
      
      <style dangerouslySetInnerHTML={{__html: `
        html { scroll-behavior: smooth; }
        body { overflow-x: hidden; }
        .font-handwritten { font-family: 'Caveat', cursive; }
        .font-smooth { font-family: 'Nunito', sans-serif; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shine { 0% { left: -100%; } 20% { left: 100%; } 100% { left: 100%; } }
        @keyframes marquee-left { 0% { transform: translate3d(0, 0, 0); } 100% { transform: translate3d(-50%, 0, 0); } }
        @keyframes marquee-right { 0% { transform: translate3d(-50%, 0, 0); } 100% { transform: translate3d(0, 0, 0); } }
        .track-left { display: flex; width: fit-content; animation: marquee-left 30s linear infinite; will-change: transform; }
        .track-right { display: flex; width: fit-content; animation: marquee-right 40s linear infinite; will-change: transform; }
        .track-left-fast { display: flex; width: fit-content; animation: marquee-left 22s linear infinite; will-change: transform; }
        .track-hover:hover { animation-play-state: paused; }
        .animate-fade-in-up { animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .btn-shine { position: relative; overflow: hidden; }
        .btn-shine::after { content: ''; position: absolute; top: 0; left: -100%; width: 50%; height: 100%; background: linear-gradient(to right, rgba(255,255,255,0) 0%, rgba(255,255,255,0.25) 50%, rgba(255,255,255,0) 100%); transform: skewX(-20deg); animation: shine 4s infinite; }
        .hw-accel { transform: translateZ(0); will-change: transform, opacity; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-thumb { background: rgba(35, 37, 33, 0.2); border-radius: 10px; }
      `}} />

      <Navbar scrollY={scrollY} activeSection={activeSection} isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} scrollToSection={scrollToSection} openBookingSelection={openBookingSelection} scrollToTop={scrollToTop} />

      {/* Головний контент обгорнуто в main для SEO */}
      <main>
        <section id="about" className="relative pt-36 pb-20 md:pt-44 md:pb-24 px-4 flex flex-col items-center text-center overflow-hidden min-h-[90vh] justify-center hw-accel">
          <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-[#A34A28]/5 rounded-full blur-3xl pointer-events-none" style={{ transform: `translateY(${scrollY * 0.2}px)` }} />
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-white/40 rounded-full blur-3xl pointer-events-none" style={{ transform: `translateY(${-scrollY * 0.1}px)` }} />
          <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col items-center mt-10">
            <div className="mb-4 scale-125 animate-fade-in-up"><Logo onClick={scrollToTop} /></div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl text-[#232521] uppercase tracking-[0.05em] font-light leading-tight mb-2 max-w-4xl animate-fade-in-up" style={{animationDelay: '100ms'}}>
              Кінотеатр MOKA Cinema в Маршинцях
            </h1>

            <h2 className="text-3xl md:text-5xl lg:text-6xl text-[#A34A28] font-handwritten mb-8 transform -rotate-2 animate-fade-in-up drop-shadow-sm" style={{animationDelay: '200ms'}}>Кіно поруч зі смаком</h2>
            <p className="text-base md:text-lg text-[#4a4a4a] max-w-2xl mx-auto font-medium leading-relaxed mb-10 animate-fade-in-up" style={{animationDelay: '300ms'}}>Затишна атмосфера, преміальні крісла та великий екран. Обирайте найсвіжіші прем'єри — і насолоджуйтесь кіносвітом.</p>
            <div className="w-full relative rounded-[2rem] md:rounded-[3rem] overflow-hidden shadow-2xl border-[6px] border-white/80 group animate-fade-in-up hw-accel" style={{animationDelay: '400ms'}}>
              <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 bg-white/95 px-4 py-2 rounded-full flex items-center gap-2 shadow-sm border border-white">
                 {isCinemaOpen ? (
                   <><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span><span className="text-[10px] sm:text-xs font-bold text-[#232521] uppercase tracking-widest mt-0.5">Відкрито зараз</span></>
                 ) : (
                   <><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-red-500 rounded-full shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span><span className="text-[10px] sm:text-xs font-bold text-[#232521] uppercase tracking-widest mt-0.5">Зараз зачинено</span></>
                 )}
              </div>
              <img src="https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=2070&auto=format&fit=crop" alt="Сучасний інтер'єр преміального залу кінотеатру MOKA Cinema" className="w-full h-[35vh] md:h-[50vh] object-cover md:group-hover:scale-105 transition-transform duration-1000"/>
              <div className="absolute inset-0 bg-gradient-to-t from-[#232521] via-transparent to-transparent flex flex-col items-center justify-end pb-8 px-4 opacity-80 md:opacity-100">
               <button onClick={(e) => scrollToSection(e, 'afisha')} className="btn-shine bg-white/20 border border-white/40 text-white px-8 py-4 rounded-full font-bold uppercase tracking-widest text-sm hover:bg-[#A34A28] hover:border-transparent transition-all shadow-md md:hover:-translate-y-1 cursor-pointer">Дивитись афішу</button>
              </div>
            </div>
          </div>
        </section>

        <section id="afisha" className="py-20 md:py-24 bg-[#232521] px-4 sm:px-6 rounded-t-[3rem] md:rounded-t-[4rem] shadow-xl relative z-20 hw-accel">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col items-center text-center mb-12 md:mb-16">
              <h2 className="text-4xl md:text-5xl text-[#DFDACF] font-handwritten mb-4">Розклад сеансів</h2>
              <p className="text-[#a0a0a0] font-light max-w-xl leading-relaxed text-sm md:text-base">Натисніть на фільм, щоб обрати дату та місця.</p>
            </div>
            
            {isLoadingMovies ? (
              <div className="flex flex-col items-center justify-center py-20 text-[#DFDACF]">
                <Loader2 size={48} className="animate-spin text-[#A34A28] mb-4" />
                <span className="uppercase font-bold tracking-widest text-sm">Оновлюємо афішу...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                {movies.map(movie => (
                  <article key={movie.id} onClick={() => handleMovieClick(movie)} className="bg-[#1a1b18] rounded-[2rem] md:rounded-[2.5rem] overflow-hidden shadow-lg border border-white/5 md:hover:border-[#A34A28]/50 flex flex-col group cursor-pointer md:hover:-translate-y-2 transition-all duration-300 hw-accel">
                    <div className="aspect-[3/4] relative overflow-hidden rounded-t-[2rem] md:rounded-t-[2.5rem]">
                      <img src={movie.image} alt={`Постер до фільму ${movie.title} в MOKA Cinema`} className="w-full h-full object-cover md:group-hover:scale-105 transition-transform duration-700 opacity-90" />
                      {movie.rating && movie.rating !== "0+" && (
                        <div className="absolute top-4 right-4 bg-white/95 text-[#A34A28] px-3 py-1 rounded-full text-xs font-black tracking-widest shadow-sm border border-[#A34A28]/20">{movie.rating}</div>
                      )}
                      <div className="absolute inset-0 bg-black/50 opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                        <div className="bg-[#A34A28] text-white px-8 py-4 rounded-full font-black uppercase tracking-widest text-sm flex items-center gap-2 transform md:group-hover:scale-110 transition-transform cursor-pointer">
                          <Ticket size={18} /> ЗАБРОНЮВАТИ
                        </div>
                      </div>
                    </div>
                    <div className="p-6 md:p-8 flex-1 flex flex-col bg-gradient-to-b from-[#1f211d] to-[#141512]">
                      <h3 className="text-xl md:text-2xl text-white font-bold mb-1 leading-tight md:group-hover:text-[#DFDACF] transition-colors">{movie.title}</h3>
                      <p className="text-[#888] text-[10px] md:text-xs uppercase tracking-widest mb-6 font-semibold">{movie.genre}</p>
                      <div className="mt-auto flex items-center justify-between">
                        <div className="flex gap-2 flex-wrap">
                          {movie.sessions?.map(session => (
                             <button key={session} onClick={(e) => { e.stopPropagation(); selectSession(movie, session); }} className="bg-white/10 hover:bg-[#A34A28] text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer">
                               <Clock size={14} className="opacity-70"/> {session}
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

        <section id="book" className="relative py-24 md:py-32 bg-[#DFDACF] px-4 flex justify-center items-center rounded-b-[3rem] md:rounded-b-[4rem] z-10 shadow-sm border-b border-black/5 hw-accel">
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/cream-paper.png")' }}></div>
          <div className="relative z-10 bg-white/90 backdrop-blur-md p-8 md:p-16 rounded-[2.5rem] max-w-3xl w-full text-center shadow-xl border border-white">
             <h2 className="text-4xl md:text-6xl text-[#A34A28] font-handwritten mb-4 md:mb-6">Квитки онлайн</h2>
             <p className="text-[#4a4a4a] text-sm md:text-lg font-medium mb-10 max-w-md mx-auto">Придбати квитки легко — просто оберіть фільм у розкладі або натисніть кнопку нижче.</p>
             <button onClick={openBookingSelection} className="btn-shine inline-flex items-center justify-center gap-3 w-full sm:w-auto bg-[#232521] text-[#DFDACF] py-5 px-10 rounded-full text-sm uppercase tracking-widest transition-all font-black shadow-lg md:hover:bg-[#A34A28] md:hover:text-white md:hover:-translate-y-1 cursor-pointer">
               ОБРАТИ СЕАНС <ArrowRight size={20} />
             </button>
          </div>
        </section>

        <section id="gallery" className="py-24 z-0 overflow-hidden" style={{ backgroundColor: COLORS.beige }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 md:mt-10">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-4xl md:text-5xl text-[#232521] font-handwritten mb-4">Галерея кінотеатру</h2>
              <p className="text-[#4a4a4a] font-medium max-w-2xl mx-auto text-sm md:text-base leading-relaxed">Комфортні крісла, великий екран, сучасний звук — усе для вашого задоволення.</p>
            </div>
          </div>
          <div className="relative w-full overflow-hidden flex flex-col gap-4 sm:gap-6 bg-[#DFDACF] py-4 hw-accel">
             <div className="track-left track-hover flex gap-4 sm:gap-6">
               {[...ROW_1, ...ROW_1].map((item, idx) => (
                 <div key={idx} onClick={() => setGalleryImg(item.src)} className={`h-[140px] md:h-[220px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-md border-2 md:border-4 border-white/50 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}>
                   <img src={item.src} alt={`Комфортний зал MOKA Cinema - Фото ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" />
                 </div>
               ))}
             </div>
             <div className="track-right track-hover flex gap-4 sm:gap-6">
               {[...ROW_2, ...ROW_2].map((item, idx) => (
                 <div key={idx} onClick={() => setGalleryImg(item.src)} className={`h-[180px] md:h-[280px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-lg border-2 md:border-4 border-white/50 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}>
                   <img src={item.src} alt={`Екран та зручні крісла в MOKA Cinema - Фото ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" />
                 </div>
               ))}
             </div>
             <div className="track-left-fast track-hover flex gap-4 sm:gap-6">
               {[...ROW_3, ...ROW_3].map((item, idx) => (
                 <div key={idx} onClick={() => setGalleryImg(item.src)} className={`h-[120px] md:h-[180px] ${item.aspect} shrink-0 rounded-2xl md:rounded-[2rem] overflow-hidden shadow-md border-2 md:border-4 border-white/50 hover:border-white bg-white cursor-pointer hover:scale-[1.03] transition-transform`}>
                   <img src={item.src} alt={`Інтер'єр преміального кінотеатру - Фото ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" />
                 </div>
               ))}
             </div>
          </div>
        </section>
      </main>

      <Footer />

      {galleryImg && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md" onClick={() => setGalleryImg(null)}>
          <div className="relative max-w-4xl w-full flex flex-col items-center">
            <img src={galleryImg} className="max-h-[80vh] w-auto rounded-3xl border-4 border-white shadow-2xl" alt="Збільшене фото інтер'єру кінотеатру MOKA" />
            <p className="text-white text-center mt-6 font-handwritten text-xl tracking-widest opacity-70">Фото закриється через 10 сек</p>
          </div>
        </div>
      )}

      {/* Провайдер контексту модалки */}
      <BookingContext.Provider value={bookingContextValue}>
        <BookingModal />
      </BookingContext.Provider>

      <button onClick={scrollToTop} className={`fixed bottom-6 right-6 sm:bottom-10 sm:right-10 w-12 h-12 sm:w-14 sm:h-14 bg-[#A34A28] text-white rounded-full flex items-center justify-center shadow-lg hover:bg-[#232521] md:hover:-translate-y-2 transition-all duration-300 z-30 cursor-pointer ${scrollY > 500 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
        <ArrowUp size={24} />
      </button>
    </div>
  );
}