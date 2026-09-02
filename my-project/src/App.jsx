import React, { useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom'; 
import { Toaster } from 'react-hot-toast'; 
import { ArrowRight } from 'lucide-react'; // ДОДАНО ІКОНКУ

import Restaurant from './restaurant/pages/Restaurant';
import Cinema from './cinema/pages/Cinema';
import Admin from './admin/Admin';
import CustomerScreen from './admin/CustomerScreen';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant'
    });
  }, [pathname]);

  return null;
}

function HomeHub() {
  useEffect(() => {
    if (!document.getElementById('moka-fonts')) {
      const link = document.createElement('link');
      link.id = 'moka-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@400;500;600;700&family=Nunito:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  return (
    // ВИКОРИСТОВУЄМО h-[100dvh] ДЛЯ ІДЕАЛЬНОГО ВІДОБРАЖЕННЯ НА ТЕЛЕФОНАХ (без стрибків панелі браузера)
    <div className="h-[100dvh] w-full flex flex-col md:flex-row font-smooth overflow-hidden relative bg-[#232521]">
      
      {/* Підключаємо стилі преміальних анімацій */}
      <style dangerouslySetInnerHTML={{__html: `
        .font-handwritten { font-family: 'Caveat', cursive; }
        .font-smooth { font-family: 'Nunito', sans-serif; }
        
        /* Кнопка з відблиском */
        .btn-shine { position: relative; overflow: hidden; }
        .btn-shine::after { content: ''; position: absolute; top: 0; left: -100%; width: 50%; height: 100%; background: linear-gradient(to right, rgba(255,255,255,0) 0%, rgba(255,255,255,0.3) 50%, rgba(255,255,255,0) 100%); transform: skewX(-20deg); animation: shine 3s infinite; }
        @keyframes shine { 0% { left: -100%; } 20% { left: 100%; } 100% { left: 100%; } }
        
        /* Повільне "дихання" фону (працює завжди, створює відчуття преміум-відео) */
        @keyframes breathing {
          0% { transform: scale(1); }
          50% { transform: scale(1.08); }
          100% { transform: scale(1); }
        }
        .bg-breathe {
          animation: breathing 25s ease-in-out infinite;
          will-change: transform;
        }
      `}} />

      {/* ЦЕНТРАЛЬНИЙ ЛОГОТИП (Стиль Dynamic Island / Скло) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none flex flex-col items-center">
        {/* Аура світіння за логотипом */}
        <div className="absolute inset-0 bg-[#A34A28] blur-[40px] rounded-full opacity-40 scale-150"></div>
        
        <div className="relative bg-[#232521]/70 md:bg-white/10 backdrop-blur-xl px-6 py-6 md:px-10 md:py-8 rounded-full shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-white/20 flex flex-col items-center justify-center">
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-[0.2em] leading-none mb-1">MOKA</h1>
            <div className="h-[2px] md:h-[3px] w-8 md:w-12 bg-[#A34A28] rounded-full shadow-[0_0_10px_rgba(163,74,40,0.8)]"></div>
        </div>
      </div>

      {/* РЕСТОРАН (Ліва / Верхня частина) */}
      <Link to="/restaurant" className="relative flex-1 h-[50dvh] md:h-full flex items-center justify-center group overflow-hidden cursor-pointer">
        {/* Живий фон */}
        <div className="absolute inset-0 bg-cover bg-center bg-breathe" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=1920&q=80")', transformOrigin: 'center' }}></div>
        
        {/* Градієнтний оверлей (темніє зверху вниз на десктопі, і знизу вгору на телефоні для контрасту) */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#DFDACF]/90 to-[#DFDACF]/70 md:group-hover:bg-[#DFDACF]/60 transition-colors duration-700"></div>
        
        {/* Контент: На телефоні зсуваємо вгору (pb-12), щоб не лізти на логотип */}
        <div className="relative z-10 flex flex-col items-center text-center transform transition-transform duration-500 md:group-hover:scale-105 pb-12 md:pb-0 px-4 w-full">
          <span className="text-3xl md:text-5xl text-[#A34A28] font-handwritten mb-1 md:mb-2 drop-shadow-sm">Смакуй</span>
          <h2 className="text-5xl md:text-7xl font-black text-[#232521] tracking-widest uppercase mb-4 md:mb-6 drop-shadow-lg">Ресторан</h2>
          
          <button className="btn-shine flex items-center gap-2 bg-[#232521] text-[#DFDACF] px-6 py-3.5 md:px-8 md:py-4 rounded-full text-xs md:text-sm uppercase tracking-widest font-black shadow-xl md:group-hover:bg-[#A34A28] md:group-hover:text-white transition-colors">
            Меню та Бронь <ArrowRight size={18} />
          </button>
        </div>
      </Link>

      {/* КІНОТЕАТР (Права / Нижня частина) */}
      <Link to="/cinema" className="relative flex-1 h-[50dvh] md:h-full flex items-center justify-center group overflow-hidden cursor-pointer">
        {/* Живий фон з затримкою, щоб вони рухались в різнобій */}
        <div className="absolute inset-0 bg-cover bg-center bg-breathe" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1920&q=80")', transformOrigin: 'center', animationDelay: '-12s' }}></div>
        
        {/* Градієнтний оверлей */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b18]/95 to-[#232521]/70 md:group-hover:bg-[#232521]/60 transition-colors duration-700"></div>
        
        {/* Контент: На телефоні зсуваємо вниз (pt-12), щоб не лізти на логотип */}
        <div className="relative z-10 flex flex-col items-center text-center transform transition-transform duration-500 md:group-hover:scale-105 pt-12 md:pt-0 px-4 w-full">
          <span className="text-3xl md:text-5xl text-[#A34A28] font-handwritten mb-1 md:mb-2 drop-shadow-sm">Дивись</span>
          <h2 className="text-5xl md:text-7xl font-black text-[#DFDACF] tracking-widest uppercase mb-4 md:mb-6 drop-shadow-2xl">Кінотеатр</h2>
          
          <button className="btn-shine flex items-center gap-2 bg-[#DFDACF] text-[#232521] px-6 py-3.5 md:px-8 md:py-4 rounded-full text-xs md:text-sm uppercase tracking-widest font-black shadow-xl md:group-hover:bg-[#A34A28] md:group-hover:text-white transition-colors border-2 border-transparent">
            Афіша та Квитки <ArrowRight size={18} />
          </button>
        </div>
      </Link>

    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Toaster 
        position="top-center" 
        toastOptions={{ 
          style: { 
            background: '#232521', 
            color: '#fff', 
            borderRadius: '1rem', 
            fontWeight: 'bold', 
            fontSize: '14px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.4)'
          },
          success: { 
            style: { background: '#10b981' } 
          },
          error: { 
            style: { background: '#ef4444' } 
          }
        }} 
      />
      <Routes>
        <Route path="/" element={<HomeHub />} />
        <Route path="/restaurant" element={<Restaurant />} />
        <Route path="/cinema" element={<Cinema />} />
        <Route path="/moka-admin-secret-hub" element={<Admin />} />
        <Route path="/customer-screen" element={<CustomerScreen />} />
      </Routes>
    </>
  );
}