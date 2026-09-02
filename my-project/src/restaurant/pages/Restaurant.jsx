import React, { useState, useEffect } from 'react';
import { ArrowRight, Gamepad2, Baby, TabletSmartphone, Puzzle, X, ArrowUp } from 'lucide-react';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../shared/firebase';
import { COLORS, KIDS_ROOM_IMAGES, GUEST_OPTIONS, MENU_ITEMS, AVAILABLE_TIMES } from '../../shared/data';
import { generateDates, isSessionPast } from '../../shared/helpers';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import BookingModal from '../components/BookingModal';

export default function Restaurant() {
  const [user, setUser] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  const [scrollY, setScrollY] = useState(0);
  
  const [scheduleDates] = useState(generateDates(10));
  const [galleryImg, setGalleryImg] = useState(null);

  const [bookingModal, setBookingModal] = useState({ isOpen: false, step: 1 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [isGuestDropdownOpen, setIsGuestDropdownOpen] = useState(false);
  
  const [formData, setFormData] = useState({ 
    name: '', 
    phone: '+380', 
    date: scheduleDates[0],
    time: '19:00', 
    guests: GUEST_OPTIONS[0] 
  });
  useEffect(() => {
    document.title = "Ресторан MOKA — Смачна їжа та затишна атмосфера | Маршинці";
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.name = 'description';
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute(
      'content', 
      "Затишний ресторан MOKA в с. Маршинці (Чернівецька область). Смачне меню, сучасна дитяча кімната з нянею, стильна атмосфера. Бронюйте столик онлайн!"
    );
    const setOgTag = (property, content) => {
      let tag = document.querySelector(`meta[property="${property}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    setOgTag('og:title', 'Ресторан MOKA | Смачна їжа та затишна атмосфера');
    setOgTag('og:description', 'Затишний ресторан MOKA. Смачне меню, дитяча кімната з нянею, стильна атмосфера. Бронюйте столик онлайн!');
    setOgTag('og:type', 'website');
    // Можете замінити посилання нижче на реальне фото вашого ресторану
    setOgTag('og:image', 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1200&q=80'); 
  }, []);
  // ------------------------

  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (error) {
        console.error("Auth Error:", error);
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
          setScrollY(window.scrollY);
          const sections = ['about', 'philosophy', 'menu', 'kids', 'atmosphere', 'contacts'];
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
    let validTimes = AVAILABLE_TIMES.filter(t => !isSessionPast(defaultDate, t));
    
    if (validTimes.length === 0 && scheduleDates.length > 1) {
      defaultDate = scheduleDates[1];
      validTimes = AVAILABLE_TIMES.filter(t => !isSessionPast(defaultDate, t));
    }

    setFormData({ 
      ...formData, 
      date: defaultDate, 
      time: validTimes.length > 0 ? validTimes[0] : AVAILABLE_TIMES[0] 
    });

    setBookingModal({ isOpen: true, step: 1 });
    setBookingError("");
    setPhoneError("");
    setIsGuestDropdownOpen(false);
  };

  const closeBooking = () => {
    setBookingModal({ isOpen: false, step: 1 });
    setFormData({ name: '', phone: '+380', date: scheduleDates[0], time: '19:00', guests: GUEST_OPTIONS[0] });
    setIsGuestDropdownOpen(false);
  };

  const handleDateChange = (newDate) => {
    let newTime = formData.time;
    if (isSessionPast(newDate, newTime)) {
      const validTimes = AVAILABLE_TIMES.filter(t => !isSessionPast(newDate, t));
      newTime = validTimes.length > 0 ? validTimes[0] : AVAILABLE_TIMES[0];
    }
    setFormData({ ...formData, date: newDate, time: newTime });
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

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingError("");
    setPhoneError("");

    if (!formData.name.trim()) return setBookingError("Введіть ваше ім'я");
    if (!/^\+380\d{9}$/.test(formData.phone)) return setPhoneError("Введіть коректний номер");
    
    if (isSessionPast(formData.date, formData.time)) return setBookingError("Цей час вже минув!");

    setIsProcessing(true);

    try {
      const formattedDate = `${formData.date.getFullYear()}-${(formData.date.getMonth()+1).toString().padStart(2, '0')}-${formData.date.getDate().toString().padStart(2, '0')}`;
      
      if (user) {
        const bookingsRef = collection(db, 'restaurant_bookings');
        
        await addDoc(bookingsRef, {
          userId: user.uid,
          name: formData.name,
          phone: formData.phone,
          date: formattedDate,
          time: formData.time,
          guests: formData.guests,
          createdAt: serverTimestamp(),
          status: 'new'
        });
      }

      // ==========================================
      // ВІДПРАВКА ПОВІДОМЛЕННЯ В TELEGRAM (РЕСТОРАН)
      // ==========================================
      try {
        const BOT_TOKEN = "8793266936:AAGPvAzrD1CF5oInj4_U8CKxG2OHDMaXfEc";
        const CHAT_ID = "963573685";  
        
        const textMessage = `🍽 <b>Нова бронь столика (Сайт)!</b>\n\n👤 Ім'я: ${formData.name}\n📞 Телефон: ${formData.phone}\n📅 Дата: ${formattedDate} о ${formData.time}\n👥 Гостей: ${formData.guests}`;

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

      setTimeout(() => {
        setIsProcessing(false);
        setBookingModal({ ...bookingModal, step: 2 });
      }, 800);
    } catch (error) {
      console.error("Booking Error:", error);
      setBookingError("Сталася помилка. Спробуйте ще раз.");
      setIsProcessing(false);
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const GalleryImage = ({ src, alt, className }) => (
    <div 
      className={`relative group cursor-pointer overflow-hidden ${className}`}
      onClick={() => setGalleryImg(src)}
    >
      <div className="absolute inset-0 bg-[#A34A28]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 flex items-center justify-center">
        <span className="text-white font-handwritten text-4xl transform scale-50 group-hover:scale-100 transition-transform duration-300 drop-shadow-lg">Відкрити</span>
      </div>
      <img src={src} alt={alt} loading="lazy" className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700" />
    </div>
  );

  return (
    <div className="min-h-screen font-smooth selection:bg-[#A34A28] selection:text-white flex flex-col relative overflow-x-hidden" style={{ backgroundColor: COLORS.beige, color: COLORS.dark }}>
      
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;500;600;700&family=Nunito:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,300&display=swap');
        html { scroll-behavior: smooth; }
        body { overflow-x: hidden; }
        .font-handwritten { font-family: 'Caveat', cursive; }
        .font-smooth { font-family: 'Nunito', sans-serif; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes zoomIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        @keyframes shine { 0% { left: -100%; } 20% { left: 100%; } 100% { left: 100%; } }
        .animate-fade-in-up { animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-zoom-in { animation: zoomIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-dropdown { animation: fadeInUp 0.2s ease-out forwards; }
        .btn-shine { position: relative; overflow: hidden; }
        .btn-shine::after { content: ''; position: absolute; top: 0; left: -100%; width: 50%; height: 100%; background: linear-gradient(to right, rgba(255,255,255,0) 0%, rgba(255,255,255,0.25) 50%, rgba(255,255,255,0) 100%); transform: skewX(-20deg); animation: shine 4s infinite; }
        .hw-accel { transform: translateZ(0); will-change: transform, opacity; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .custom-scroll::-webkit-scrollbar { width: 6px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: rgba(163, 74, 40, 0.3); border-radius: 10px; }
      `}} />

      <Navbar 
        scrollY={scrollY} 
        activeSection={activeSection} 
        isMenuOpen={isMenuOpen} 
        setIsMenuOpen={setIsMenuOpen} 
        scrollToSection={scrollToSection} 
        openBooking={openBooking} 
        scrollToTop={scrollToTop} 
      />

      {/* Огортаємо контент у <main> для SEO */}
      <main>
        {/* О НАС */}
        <section id="about" className="pt-32 md:pt-40 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto animate-fade-in-up">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-16">
            <GalleryImage src="https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1000&q=80" alt="Смачна італійська паста в ресторані MOKA" className="rounded-[3rem] aspect-[4/5] md:aspect-square" />
            <GalleryImage src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1000&q=80" alt="Свіжоспечена піца з печі в MOKA" className="rounded-[3rem] aspect-[4/5] md:aspect-square" />
          </div>
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-light uppercase tracking-widest leading-tight">
              Ресторан <span style={{ color: COLORS.accent }} className="font-bold">Moka</span> —<br /> Коли їжа має<br />
              <span className="relative inline-block mt-3">
                <span className="relative z-10 font-bold">ЕМОЦІЮ</span>
                <svg className="absolute w-[120%] h-[140%] -top-[20%] -left-[10%] z-0 pointer-events-none" viewBox="0 0 100 40" preserveAspectRatio="none">
                  <ellipse cx="50" cy="20" rx="48" ry="18" fill="none" stroke={COLORS.accent} strokeWidth="1.5" strokeDasharray="4 2" />
                  <path d="M 5,20 Q 50,5 95,20 Q 50,38 5,20" fill="none" stroke={COLORS.accent} strokeWidth="1.5" />
                </svg>
              </span>
            </h1>
            <p className="font-handwritten text-3xl mt-8 text-[#232521]/70 drop-shadow-sm">...відчуй смак справжніх моментів</p>
          </div>
        </section>

        {/* ФИЛОСОФИЯ */}
        <section id="philosophy" style={{ backgroundColor: COLORS.dark }} className="py-24 text-white rounded-[3rem] md:rounded-[4rem] mx-2 md:mx-6 px-4 md:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16 max-w-3xl mx-auto">
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-light uppercase tracking-widest mb-8">
                Ми віримо<br />у <span className="font-bold relative">ПРОСТОТУ</span>
              </h2>
              <p className="text-lg md:text-xl font-light tracking-wide leading-relaxed text-white/80">
                У натуральний смак, у сезонність, у чистоту інгредієнтів. У нас не подають просто страви — у нас подають тепло: у страві, подачі, атмосфері.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-24">
              <GalleryImage src="https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=80" alt="Свіжі інгредієнти та деталі кухні ресторану MOKA" className="rounded-[2.5rem] aspect-[3/4]" />
              <GalleryImage src="https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80" alt="Процес приготування страв шеф-кухарем" className="rounded-[2.5rem] aspect-[3/4] md:translate-y-8" />
              <GalleryImage src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80" alt="Стильна атмосфера та інтер'єр ресторану MOKA" className="rounded-[2.5rem] aspect-[3/4]" />
            </div>
            <div className="text-center max-w-2xl mx-auto">
              <h3 className="text-3xl md:text-4xl font-light uppercase tracking-widest mb-4">Страви <span className="font-bold text-[#A34A28]">MOKA</span></h3>
              <p className="text-3xl font-handwritten tracking-wide text-[#DFDACF]">знайомі, але кожного разу відкриваються по-новому</p>
            </div>
          </div>
        </section>

        {/* МЕНЮ */}
        <section id="menu" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-12">
            {MENU_ITEMS.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center group">
                <div className={`${item.reverse ? 'order-2 md:order-2' : 'order-2 md:order-1'}`}>
                   <GalleryImage src={item.img} alt={`Апетитні ${item.title.toLowerCase().replace('\n', ' ')} в ресторані MOKA`} className="rounded-[3rem] aspect-[4/3] border-4 border-white shadow-sm" />
                </div>
                <div className={`${item.reverse ? 'order-1 md:order-1 md:text-right md:pr-16' : 'order-1 md:order-2 p-8 md:pl-16'}`}>
                  <span className="text-sm font-bold tracking-widest text-[#232521]/40 mb-4 block">{item.id}</span>
                  <h3 className="text-3xl md:text-4xl font-light uppercase tracking-widest mb-4 whitespace-pre-line text-[#232521]">{item.title}</h3>
                  <p className="text-3xl font-handwritten opacity-80 whitespace-pre-line text-[#A34A28]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
         <div className="mt-20 text-center">
  <a
    href="https://expz.menu/a8591929-7fd5-4989-9e62-696c9c9ebc32/menu?menuId=30181"
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center justify-center gap-3 px-10 py-5 rounded-2xl text-sm font-bold uppercase tracking-widest text-white transition-all hover:opacity-90 btn-shine shadow-[0_10px_25px_rgba(163,74,40,0.3)] hover:scale-105 cursor-pointer"
    style={{ backgroundColor: COLORS.accent }}
  >
    ПЕРЕГЛЯНУТИ МЕНЮ <ArrowRight className="w-5 h-5" />
  </a>
</div>
        </section>

        {/* ДЕТСКАЯ КОМНАТА */}
        <section id="kids" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white/40 border-4 border-white rounded-[3rem] p-8 md:p-16 shadow-[0_10px_40px_rgba(0,0,0,0.03)] grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative overflow-hidden">
            <div className="absolute -top-20 -left-20 w-64 h-64 bg-white rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-[#A34A28]/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-light uppercase tracking-widest mb-4 text-[#232521]">Дитяча <span className="font-bold text-[#A34A28]">кімната</span></h2>
              <p className="font-handwritten text-3xl md:text-4xl text-[#A34A28] mb-10 leading-tight">Відпочивайте спокійно, поки ваші малюки в надійних руках!</p>
              <div className="space-y-4">
                <div className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-sm hover:scale-[1.02] transition-transform"><Gamepad2 className="w-8 h-8 text-[#A34A28] shrink-0" /><span className="text-base sm:text-lg font-bold text-[#232521]">PlayStation 5 з найновішими іграми</span></div>
                <div className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-sm hover:scale-[1.02] transition-transform"><TabletSmartphone className="w-8 h-8 text-[#A34A28] shrink-0" /><span className="text-base sm:text-lg font-bold text-[#232521]">Інтерактивний стіл-планшет</span></div>
                <div className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-sm hover:scale-[1.02] transition-transform"><Puzzle className="w-8 h-8 text-[#A34A28] shrink-0" /><span className="text-base sm:text-lg font-bold text-[#232521]">Безліч розвиваючих іграшок</span></div>
                <div className="flex items-center gap-4 bg-white p-5 rounded-3xl shadow-sm hover:scale-[1.02] transition-transform"><Baby className="w-8 h-8 text-[#A34A28] shrink-0" /><span className="text-base sm:text-lg font-bold text-[#232521]">Догляд професійної няні</span></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 relative z-10 mt-8 lg:mt-0">
              {KIDS_ROOM_IMAGES.map((imgUrl, index) => (
                <GalleryImage key={index} src={imgUrl} alt={`Ігрова дитяча кімната ресторану MOKA - Фото ${index + 1}`} className={`rounded-[2.5rem] aspect-square shadow-md border-4 border-white ${index % 2 !== 0 ? 'translate-y-8' : ''}`} />
              ))}
            </div>
          </div>
        </section>

        {/* АТМОСФЕРА */}
        <section id="atmosphere" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-white/50">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-light uppercase tracking-widest mb-4">Атмосфера</h2>
            <p className="text-3xl md:text-4xl font-handwritten text-[#A34A28]">Мінімалізм. Дерево. Світло. Смак.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GalleryImage src="https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?auto=format&fit=crop&w=800&q=80" alt="Сервірований стіл в ресторані MOKA" className="w-full h-[300px] md:h-[400px] rounded-[3rem] border-4 border-white shadow-sm" />
            <GalleryImage src="https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=800&q=80" alt="Естетичні бокали з вином" className="w-full h-[300px] md:h-[400px] rounded-[3rem] border-4 border-white shadow-sm" />
            <div className="col-span-1 md:col-span-2 md:aspect-[21/9] rounded-[3rem] overflow-hidden relative border-4 border-white shadow-sm"><GalleryImage src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=80" alt="Панорамний вигляд інтер'єру ресторану MOKA" className="w-full h-full" /></div>
            <div style={{ backgroundColor: COLORS.dark }} className="col-span-1 md:col-span-2 rounded-[3rem] p-12 md:p-24 flex items-center justify-center text-center text-white shadow-xl">
              <p className="text-2xl md:text-4xl font-light tracking-wide leading-relaxed">Це ресторан, де<br/>приємно снідати v тиші<br/>й вечеряти в колі<br/><span className="font-bold text-[#A34A28] font-handwritten text-4xl md:text-5xl ml-2">близьких.</span></p>
            </div>
            <GalleryImage src="https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80" alt="Стильна барна стійка ресторану" className="w-full h-[300px] md:h-[400px] rounded-[3rem] border-4 border-white shadow-sm" />
            <GalleryImage src="https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80" alt="Сучасний дизайн інтер'єру закладу" className="w-full h-[300px] md:h-[400px] rounded-[3rem] border-4 border-white shadow-sm" />
          </div>
        </section>

        {/* БЫСТРОЕ БРОНИРОВАНИЕ */}
        <section className="relative py-32 mt-12 rounded-t-[3rem] md:rounded-t-[4rem] overflow-hidden">
          <div className="absolute inset-0 w-full h-full">
            <img src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1920&q=80" alt="Апетитна піца на фоні" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-[#232521]/70 backdrop-blur-[2px]"></div>
          </div>
          <div className="relative z-10 max-w-3xl mx-auto px-4">
            <div style={{ backgroundColor: COLORS.beige }} className="rounded-[3rem] p-10 md:p-16 text-center shadow-2xl border-4 border-white/80">
              <h2 className="text-3xl md:text-5xl font-light uppercase tracking-widest mb-4 leading-tight text-[#232521]">Хочеш завітати<br/>в <span className="font-bold text-[#A34A28]">MOKA</span>?<br/>Не чекай — бронюй<br/>просто зараз</h2>
              <p className="font-handwritten text-3xl md:text-4xl text-[#A34A28] mb-8">Ми вже готуємо твій улюблений столик...</p>
              <button onClick={openBooking} className="inline-flex items-center gap-3 px-10 py-5 rounded-full text-sm font-bold uppercase tracking-wider text-white transition-all hover:scale-105 btn-shine shadow-[0_10px_25px_rgba(163,74,40,0.4)] cursor-pointer" style={{ backgroundColor: COLORS.accent }}>Забронювати <ArrowRight className="w-5 h-5" /></button>
            </div>
          </div>
        </section>
      </main>

      <Footer scrollToTop={scrollToTop} />

      {/* МОДАЛКА ГАЛЕРЕИ */}
      {galleryImg && (
        <div className="fixed inset-0 z-[200] bg-[#232521]/95 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setGalleryImg(null)}>
          <button className="absolute top-6 right-6 p-3 rounded-full hover:bg-white/10 transition-colors z-[210] text-white cursor-pointer" aria-label="Закрити галерею" onClick={(e) => { e.stopPropagation(); setGalleryImg(null); }}><X className="w-8 h-8" /></button>
          <div className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center animate-zoom-in" onClick={(e) => e.stopPropagation()}>
            <img src={galleryImg} alt="Збільшене фото з галереї ресторану MOKA" className="max-h-[80vh] w-auto rounded-[2rem] object-contain border-4 border-white shadow-2xl" />
            <p className="text-white text-center mt-6 font-handwritten text-xl tracking-widest opacity-70">Фото закриється через 10 сек</p>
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
        onClick={scrollToTop} 
        className={`fixed bottom-6 right-6 sm:bottom-10 sm:right-10 w-12 h-12 sm:w-14 sm:h-14 bg-[#A34A28] text-white rounded-full flex items-center justify-center shadow-lg hover:bg-[#232521] md:hover:-translate-y-2 transition-all duration-300 z-30 cursor-pointer ${scrollY > 500 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}
      >
        <ArrowUp size={24} />
      </button>

    </div>
  );
}
