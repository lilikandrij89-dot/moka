import React from 'react';
import { Menu, X } from 'lucide-react';
import Logo from './Logo';

export default function Navbar({ scrollY, activeSection, isMenuOpen, setIsMenuOpen, scrollToSection, openBookingSelection, scrollToTop }) {
  return (
    <nav className={`fixed w-full z-40 top-0 transition-all duration-500 hw-accel ${scrollY > 50 ? 'bg-[#DFDACF]/95 backdrop-blur-md border-b border-[#232521]/10 py-2 shadow-sm' : 'bg-transparent py-4'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex justify-between items-center">
        <div className="flex items-center gap-12 hover:scale-105 transition-transform cursor-pointer">
          <Logo onClick={scrollToTop} />
        </div>
        
        <div className="hidden md:flex items-center gap-8 lg:gap-12 bg-white/80 px-8 py-3 rounded-full shadow-sm border border-white">

           <button onClick={(e) => scrollToSection(e, 'about')} className={`group cursor-pointer text-sm uppercase tracking-widest font-bold transition-all relative ${activeSection === 'about' ? 'text-[#A34A28]' : 'text-[#232521]/70 hover:text-[#232521]'}`}>
             Головна
             <span className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#A34A28] rounded-full transition-all duration-300 ${activeSection === 'about' ? 'opacity-100 scale-100' : 'opacity-0 scale-0 group-hover:opacity-100 group-hover:scale-100'}`}></span>
           </button>
           <button onClick={(e) => scrollToSection(e, 'afisha')} className={`group cursor-pointer text-sm uppercase tracking-widest font-bold transition-all relative ${activeSection === 'afisha' ? 'text-[#A34A28]' : 'text-[#232521]/70 hover:text-[#232521]'}`}>
             Афіша
             <span className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#A34A28] rounded-full transition-all duration-300 ${activeSection === 'afisha' ? 'opacity-100 scale-100' : 'opacity-0 scale-0 group-hover:opacity-100 group-hover:scale-100'}`}></span>
           </button>
           <button onClick={(e) => scrollToSection(e, 'gallery')} className={`group cursor-pointer text-sm uppercase tracking-widest font-bold transition-all relative ${activeSection === 'gallery' ? 'text-[#A34A28]' : 'text-[#232521]/70 hover:text-[#232521]'}`}>
             Галерея
             <span className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#A34A28] rounded-full transition-all duration-300 ${activeSection === 'gallery' ? 'opacity-100 scale-100' : 'opacity-0 scale-0 group-hover:opacity-100 group-hover:scale-100'}`}></span>
           </button>
           <button onClick={(e) => scrollToSection(e, 'contacts')} className={`group cursor-pointer text-sm uppercase tracking-widest font-bold transition-all relative ${activeSection === 'contacts' ? 'text-[#A34A28]' : 'text-[#232521]/70 hover:text-[#232521]'}`}>
             Контакти
             <span className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#A34A28] rounded-full transition-all duration-300 ${activeSection === 'contacts' ? 'opacity-100 scale-100' : 'opacity-0 scale-0 group-hover:opacity-100 group-hover:scale-100'}`}></span>
           </button>
        </div>
        <div className="hidden md:block w-36 text-right">
           <button onClick={openBookingSelection} className={`transition-all duration-300 cursor-pointer font-bold text-xs uppercase tracking-widest bg-[#A34A28] text-white px-6 py-3 rounded-full hover:bg-[#8f3c2a] shadow-md ${scrollY > 500 ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10 pointer-events-none'}`}>Квитки</button>
        </div>

        <button className="md:hidden cursor-pointer text-[#232521] p-2 bg-white/90 shadow-sm rounded-full border border-white" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {isMenuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-[#DFDACF] border-b border-[#232521]/10 p-6 flex flex-col gap-6 shadow-2xl rounded-b-[2rem] animate-fade-in-up hw-accel">
           <button onClick={(e) => scrollToSection(e, 'about')} className={`text-left cursor-pointer text-sm uppercase tracking-widest font-bold ${activeSection === 'about' ? 'text-[#A34A28]' : 'text-[#232521]'}`}>Головна</button>
           <button onClick={(e) => scrollToSection(e, 'afisha')} className={`text-left cursor-pointer text-sm uppercase tracking-widest font-bold ${activeSection === 'afisha' ? 'text-[#A34A28]' : 'text-[#232521]'}`}>Афіша</button>
           <button onClick={(e) => scrollToSection(e, 'gallery')} className={`text-left cursor-pointer text-sm uppercase tracking-widest font-bold ${activeSection === 'gallery' ? 'text-[#A34A28]' : 'text-[#232521]'}`}>Галерея</button>
           <button onClick={(e) => scrollToSection(e, 'contacts')} className={`text-left cursor-pointer text-sm uppercase tracking-widest font-bold ${activeSection === 'contacts' ? 'text-[#A34A28]' : 'text-[#232521]'}`}>Контакти</button>
           <button onClick={() => { setIsMenuOpen(false); openBookingSelection(); }} className="mt-2 bg-[#A34A28] text-white py-4 rounded-2xl font-bold uppercase tracking-widest text-sm shadow-md cursor-pointer">Купити квитки</button>
        </div>
      )}
    </nav>
  );
}