import React, { useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom'; 
import { Toaster } from 'react-hot-toast'; 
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
    <div className="h-screen w-full flex flex-col md:flex-row font-smooth overflow-hidden relative bg-[#232521]">
      
      {/* Підключаємо стилі анімацій */}
      <style dangerouslySetInnerHTML={{__html: `
        .font-handwritten { font-family: 'Caveat', cursive; }
        .font-smooth { font-family: 'Nunito', sans-serif; }
        .btn-shine { position: relative; overflow: hidden; }
        .btn-shine::after { content: ''; position: absolute; top: 0; left: -100%; width: 50%; height: 100%; background: linear-gradient(to right, rgba(255,255,255,0) 0%, rgba(255,255,255,0.25) 50%, rgba(255,255,255,0) 100%); transform: skewX(-20deg); transition: all 0.5s; }
        .group:hover .btn-shine::after { animation: shine 1.5s infinite; }
        @keyframes shine { 0% { left: -100%; } 20% { left: 100%; } 100% { left: 100%; } }
      `}} />

      {/* ЦЕНТРАЛЬНИЙ ЛОГОТИП (Скляний ефект) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none flex flex-col items-center">
         <div className="bg-white/80 backdrop-blur-md px-8 py-5 md:px-12 md:py-8 rounded-[2rem] md:rounded-[3rem] shadow-2xl border border-white text-center transform hover:scale-105 transition-transform duration-500">
            <span className="text-[9px] md:text-[10px] text-[#232521]/60 font-black uppercase tracking-[0.3em] mb-1 md:mb-2 block">Оберіть відпочинок</span>
            <h1 className="text-4xl md:text-6xl font-black text-[#232521] tracking-[0.2em] leading-none mb-2 md:mb-3">MOKA</h1>
            <div className="h-[2px] md:h-[3px] w-12 md:w-16 bg-[#A34A28] mx-auto rounded-full"></div>
         </div>
      </div>

      {/* РЕСТОРАН (Ліва / Верхня частина) */}
      <Link to="/restaurant" className="relative flex-1 h-[50vh] md:h-full flex items-center justify-center group overflow-hidden cursor-pointer">
        {/* Фон з зумом при наведенні */}
        <div className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-110" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1920&q=80")' }}></div>
        {/* Бежевий оверлей. При наведенні стає прозорішим і прибирає блюр */}
        <div className="absolute inset-0 bg-[#DFDACF]/95 group-hover:bg-[#DFDACF]/70 transition-colors duration-700 backdrop-blur-sm group-hover:backdrop-blur-0"></div>
        
        {/* Контент */}
        <div className="relative z-10 text-center transform md:group-hover:-translate-y-4 transition-transform duration-500 flex flex-col items-center px-4">
          <span className="text-4xl md:text-6xl text-[#A34A28] font-handwritten mb-2 md:mb-4 opacity-0 md:group-hover:opacity-100 transition-opacity duration-500 transform translate-y-4 md:group-hover:translate-y-0">Смакуй</span>
          <h2 className="text-4xl md:text-7xl font-light text-[#232521] tracking-[0.15em] uppercase mb-6 md:mb-8 drop-shadow-sm">Ресторан</h2>
          <span className="btn-shine inline-block border-2 border-[#232521] text-[#232521] bg-transparent group-hover:bg-[#232521] group-hover:text-[#DFDACF] px-8 py-3 md:px-10 md:py-4 rounded-full uppercase tracking-widest text-[10px] md:text-xs font-black transition-all duration-300 shadow-lg group-hover:shadow-xl">Перейти</span>
        </div>
      </Link>

      {/* КІНОТЕАТР (Права / Нижня частина) */}
      <Link to="/cinema" className="relative flex-1 h-[50vh] md:h-full flex items-center justify-center group overflow-hidden cursor-pointer">
        {/* Фон з зумом при наведенні */}
        <div className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-110" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1920&q=80")' }}></div>
        {/* Темний оверлей. При наведенні стає прозорішим і прибирає блюр */}
        <div className="absolute inset-0 bg-[#232521]/95 group-hover:bg-[#232521]/70 transition-colors duration-700 backdrop-blur-sm group-hover:backdrop-blur-0"></div>
        
        {/* Контент */}
        <div className="relative z-10 text-center transform md:group-hover:-translate-y-4 transition-transform duration-500 flex flex-col items-center px-4">
          <span className="text-4xl md:text-6xl text-[#A34A28] font-handwritten mb-2 md:mb-4 opacity-0 md:group-hover:opacity-100 transition-opacity duration-500 transform translate-y-4 md:group-hover:translate-y-0">Дивись</span>
          <h2 className="text-4xl md:text-7xl font-light text-[#DFDACF] tracking-[0.15em] uppercase mb-6 md:mb-8 drop-shadow-sm">Кінотеатр</h2>
          <span className="btn-shine inline-block border-2 border-[#DFDACF] text-[#DFDACF] bg-transparent group-hover:bg-[#DFDACF] group-hover:text-[#232521] px-8 py-3 md:px-10 md:py-4 rounded-full uppercase tracking-widest text-[10px] md:text-xs font-black transition-all duration-300 shadow-lg group-hover:shadow-xl">Перейти</span>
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
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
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