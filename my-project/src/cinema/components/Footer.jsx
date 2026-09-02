import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Camera, Utensils } from 'lucide-react';
import logo1 from '../../assets/logo1.webp';

export default function Footer() {
  return (
    <footer id="contacts" className="pt-24 mt-auto border-t border-white/50 bg-white/50 rounded-t-[3rem] md:rounded-t-[4rem] relative z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="bg-white p-8 md:p-16 rounded-[2.5rem] md:rounded-[3rem] shadow-xl border border-gray-100 mb-12 flex flex-col items-center text-center">
           <h2 className="text-5xl text-[#232521] font-handwritten mb-8 drop-shadow-sm">Чекаємо на вас</h2>
           
           <address className="not-italic flex flex-col gap-4 sm:gap-6 text-base sm:text-lg text-[#232521] font-medium items-center w-full">
              <div className="flex flex-col items-center gap-1 sm:gap-2 w-full bg-[#DFDACF]/30 p-5 sm:p-6 rounded-2xl sm:rounded-3xl">
                <MapPin size={24} className="text-[#A34A28] mb-1 sm:mb-2" />
                <p>вулиця Центральна, 156, Маршинці</p>
                <p className="text-[10px] sm:text-sm text-[#232521]/60 font-bold uppercase tracking-widest">Чернівецька область</p>
              </div>
              
              <a href="tel:+380955859995" className="hover:text-[#A34A28] transition-colors font-black text-3xl sm:text-4xl my-2 drop-shadow-sm">+380 95 585 9995</a>
              
              <p className="mt-2 flex items-center gap-2 text-xs sm:text-sm uppercase tracking-widest font-black text-[#A34A28] bg-[#A34A28]/10 px-5 sm:px-6 py-2.5 rounded-full"><Clock size={16}/> Графік: 11:00 - 23:00</p>
              
              <div className="mt-4 sm:mt-6 w-full border-t border-gray-100 pt-6 sm:pt-10">
                <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
                  <a href="https://instagram.com/moka.rest" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 bg-[#232521] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-full shadow-md md:hover:bg-[#A34A28] md:hover:-translate-y-1 transition-all font-bold text-xs sm:text-base cursor-pointer">
                    <Camera size={18} /> @moka.rest
                  </a>
                  <a href="https://instagram.com/moka.cinema" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 bg-[#232521] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-full shadow-md md:hover:bg-[#A34A28] md:hover:-translate-y-1 transition-all font-bold text-xs sm:text-base cursor-pointer">
                    <Camera size={18} /> @moka.cinema
                  </a>
                </div>
              </div>

              {/* ПЕРЕХОД НА РЕСТОРАН */}
              <div className="mt-4 w-full max-w-sm">
                <Link to="/restaurant" className="w-full flex items-center justify-center gap-2 border-2 border-[#A34A28] text-[#A34A28] hover:bg-[#A34A28] hover:text-white px-6 py-3 rounded-full shadow-sm transition-all font-bold text-xs sm:text-sm uppercase tracking-widest cursor-pointer">
                  <Utensils size={16} /> Відвідати MOKA Restaurant 🍽
                </Link>
              </div>
              
              {/* ИНТЕГРИРОВАННАЯ КАРТА GOOGLE MAPS */}
              <div className="w-full mt-8 rounded-[2rem] overflow-hidden shadow-inner border border-gray-100 h-64 sm:h-80 relative z-10">
                <iframe 
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2645.62971050196!2d26.303901071441203!3d48.21016115891591!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x473475c5466f7551%3A0xea2e74f2a44439b5!2sMoka!5e1!3m2!1sru!2sua!4v1780062285879!5m2!1sru!2sua" 
                  className="w-full h-full border-0" 
                  allowFullScreen="" 
                  loading="lazy"
                  title="MOKA Complex Google Maps"
                ></iframe>
              </div>
              
              {/* Локальное SEO */}
              <div className="mt-8 text-[10px] sm:text-xs text-[#232521]/60 leading-relaxed max-w-2xl mx-auto font-medium px-4">
                Шукаєте кінотеатр у Маршинцях чи бажаєте замовити квитки в кіно поруч із містом Новоселиця (Чернівецька область)? MOKA Cinema пропонує найкращі прем'єри, комфортні зали та преміальний сервіс. Замовляйте квитки онлайн швидко та зручно!
              </div>
           </address>
        </div>
      </div>

      <div className="bg-[#232521] py-12 sm:py-16 flex flex-col items-center rounded-t-[3rem] md:rounded-t-[4rem]">
         <img src={logo1} alt="MOKA Cinema" className="w-24 h-auto object-contain transition-transform duration-300 group-hover:scale-105 mb-6" />
         <div className="flex flex-col items-center gap-2 text-center">
           <p className="text-[#DFDACF]/40 text-[10px] sm:text-xs uppercase tracking-widest font-bold">&copy; {new Date().getFullYear()} MOKA Cinema. Всі права захищено.</p>
           <p className="text-[#DFDACF]/30 text-[10px] font-medium tracking-wide mt-1">
             Developed by <a href="#" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors underline decoration-[#DFDACF]/20 underline-offset-2">Lilik Andrew</a>
           </p>
         </div>
      </div>
    </footer>
  );
}