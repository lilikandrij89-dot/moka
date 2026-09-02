import React, { useState, useEffect } from 'react';
import { Armchair, Clock, CalendarDays, Film, Percent } from 'lucide-react';
import { getFullDateName } from '../shared/helpers';

// Масив цитат для екрану очікування
const MOVIE_QUOTES = [
  { text: "Хай прибуде з тобою Сила.", movie: "Зоряні війни" },
  { text: "Я зроблю йому пропозицію, від якої він не зможе відмовитися.", movie: "Хрещений батько" },
  { text: "Hasta la vista, baby.", movie: "Термінатор 2" },
  { text: "Той, хто рятує одне життя, рятує весь світ.", movie: "Список Шиндлера" },
  { text: "Houston, we have a problem.", movie: "Аполлон 13" },
  { text: "Життя — як коробка цукерок. Ніколи не знаєш, що всередині.", movie: "Форрест Гамп" },
  { text: "Я король світу!", movie: "Титанік" }
];

export default function CustomerScreen() {
  const [screenData, setScreenData] = useState(null);
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    // Завантаження даних
    const loadData = () => {
      const data = localStorage.getItem('customer_screen');
      if (data) setScreenData(JSON.parse(data));
    };

    loadData();

    // Слухаємо оновлення
    const handleStorageChange = (e) => {
      if (e.key === 'customer_screen') {
        if (!e.newValue) {
          setScreenData(null);
        } else {
          setScreenData(JSON.parse(e.newValue));
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Таймер для зміни цитат кожні 5 секунд
  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % MOVIE_QUOTES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // ==========================================
  // ЕКРАН ОЧІКУВАННЯ (ЗАСТАВКА)
  // ==========================================
  if (!screenData || !screenData.movieTitle) {
    return (
      <div 
        className="fixed inset-0 flex flex-col items-center justify-center p-6 bg-[#232521] overflow-hidden"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop')",
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-[#232521]/80 backdrop-blur-sm"></div>

        <div className="relative z-10 flex flex-col items-center text-center max-w-4xl px-8">
          <Film size={80} className="text-[#A34A28] mb-8 animate-pulse" />
          <h1 className="text-7xl font-black text-[#DFDACF] mb-6 tracking-tight drop-shadow-2xl">
            MOKA CINEMA
          </h1>
          <p className="text-2xl text-[#DFDACF]/70 font-medium tracking-widest uppercase mb-16">
            Каса вільна • Оберіть свій сеанс
          </p>

          <div className="h-32 flex flex-col items-center justify-center transition-opacity duration-500">
            <p className="text-3xl font-serif italic text-white mb-4 text-shadow-lg">
              «{MOVIE_QUOTES[quoteIndex].text}»
            </p>
            <p className="text-[#A34A28] font-bold text-xl uppercase tracking-widest">
              — {MOVIE_QUOTES[quoteIndex].movie}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // АКТИВНИЙ ЕКРАН ВИБОРУ МІСЦЬ ТА ЗНИЖКИ
  // ==========================================
  const basePrice = screenData.selectedSeats.length * screenData.currentPrice;
  const discountPercent = screenData.appliedDiscount || 0;
  
  // Рахуємо фінальну ціну
  const totalPrice = discountPercent > 0 
    ? basePrice - Math.round(basePrice * (discountPercent / 100)) 
    : basePrice;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#232521]/95 overflow-hidden select-none">
      <div className="bg-[#DFDACF] w-full max-w-5xl rounded-[2.5rem] shadow-2xl flex flex-col lg:flex-row my-auto overflow-hidden relative min-h-[600px] border-4 border-white/50">
        
        {/* Ліва панель: Екран і місця */}
        <div className="flex-[3] p-10 relative bg-white/60 h-full flex flex-col justify-center">
          <div className="flex-1 flex flex-col justify-center py-0 w-full overflow-hidden">
            
            <div className="text-center mb-8">
              <h3 className="text-[#A34A28] font-handwritten text-4xl mb-3 drop-shadow-sm">Екран</h3>
              <div className="w-full max-w-md mx-auto h-[4px] bg-gradient-to-r from-transparent via-[#232521]/30 to-transparent rounded-full"></div>
            </div>

            <div className="w-full overflow-x-auto pb-4 custom-scroll">
              <div className="flex flex-col gap-5 items-center min-w-max mx-auto">
                {[...Array(6)].map((_, rowIndex) => (
                  <div key={rowIndex} className="flex gap-6 items-center">
                    <span className="text-xs text-[#232521]/60 font-black w-4 text-right">Р{rowIndex + 1}</span>
                    <div className="flex gap-4">
                      {[...Array(5)].map((_, colIndex) => {
                        const seatId = `${rowIndex + 1}-${colIndex + 1}`;
                        const isOccupied = screenData.occupiedSeats.includes(seatId);
                        const isSelected = screenData.selectedSeats.includes(seatId);
                        const isDisabled = isOccupied;

                        return (
                          <div 
                            key={seatId} 
                            className={`w-12 h-12 flex items-center justify-center transition-all duration-200 relative rounded-xl border-2 
                              ${isDisabled 
                                ? 'bg-[#232521]/10 border-transparent opacity-40 shadow-inner' 
                                : isSelected 
                                  ? 'bg-[#A34A28] border-[#A34A28] text-white shadow-md scale-105' 
                                  : 'bg-white border-white text-[#232521]/40 shadow-sm'
                              }`}
                          >
                            <Armchair size={20} strokeWidth={2} />
                          </div>
                        );
                      })}
                    </div>
                    <span className="text-xs text-[#232521]/60 font-black w-4">Р{rowIndex + 1}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center gap-6 text-xs tracking-widest uppercase text-[#232521]/70 font-bold bg-white w-max mx-auto px-5 py-2.5 rounded-full shadow-sm mt-8">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-white border-2 border-gray-200 rounded-sm"></div> Вільно</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-[#A34A28] rounded-sm"></div> Обрано</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-[#232521]/20 rounded-sm"></div> Зайнято</div>
            </div>
          </div>
        </div>

        {/* Права панель: Чек */}
        <div className="flex-[2] bg-white p-10 flex flex-col relative border-l border-gray-100 lg:max-w-[400px] w-full overflow-hidden">
          <div className="mb-10 flex flex-col items-start w-full">
            <div className="bg-[#A34A28] text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest mb-4 shadow-sm">Оформлення квитка</div>
            <h4 className="text-2xl font-black text-[#232521] mb-4 leading-tight break-words w-full">{screenData.movieTitle}</h4>
            <div className="flex flex-col gap-2 text-sm text-[#232521] font-bold w-full">
              <div className="flex items-center gap-3 bg-[#DFDACF]/40 px-4 py-2.5 rounded-xl border border-[#DFDACF]">
                <CalendarDays size={16} className="text-[#A34A28] shrink-0"/> 
                <span className="truncate">{screenData.date ? getFullDateName(new Date(screenData.date)) : ''}</span>
              </div>
              <div className="flex items-center gap-3 bg-[#DFDACF]/40 px-4 py-2.5 rounded-xl border border-[#DFDACF]">
                <Clock size={16} className="text-[#A34A28] shrink-0"/> 
                <span className="font-black text-lg">{screenData.session}</span>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-[150px] w-full">
            <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-100">
              <span className="text-xs uppercase tracking-widest text-[#232521]/50 font-black">Обрані крісла:</span>
              {screenData.currentPrice > 0 && <span className="text-xs font-bold text-[#A34A28] bg-[#A34A28]/10 px-2 py-1 rounded-md">{screenData.currentPrice} ₴ / шт.</span>}
            </div>
            
            {screenData.selectedSeats.length > 0 ? (
              <div className="flex flex-col gap-3 mb-6 overflow-y-auto custom-scroll pr-2 max-h-[250px]">
                {screenData.selectedSeats.map((seat, i) => {
                  const [r, c] = seat.split('-');
                  return (
                    <div key={seat} className="flex justify-between items-center bg-[#232521] text-white px-5 py-3 rounded-2xl text-sm shadow-md animate-fade-in-up" style={{animationDelay: `${i * 50}ms`}}>
                      <span className="font-medium">Ряд {r}, Місце {c}</span>
                      <span className="text-[#DFDACF] font-black shrink-0">{screenData.currentPrice} ₴</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
                <Armchair size={48} className="text-[#232521]/20 mb-3" />
                <div className="text-sm text-[#232521] font-bold">Оберіть місця на схемі<br/>разом із касиром</div>
              </div>
            )}
          </div>

          {/* БЛОК З ЦІНОЮ ТА ЗНИЖКОЮ */}
          <div className="border-t border-gray-100 pt-6 mt-auto w-full">
            <div className="flex flex-col gap-2">
              
              {/* Якщо є знижка, показуємо її */}
              {discountPercent > 0 && (
                <div className="flex justify-between items-center text-sm font-bold">
                  <span className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-1 rounded-md">
                    <Percent size={14} /> Знижка {discountPercent}%
                  </span>
                  <span className="line-through text-gray-400">{basePrice} ₴</span>
                </div>
              )}

              <div className="flex flex-wrap justify-between items-end gap-y-2 gap-x-4 mt-2">
                <span className="text-[#232521]/60 text-xs uppercase tracking-widest font-black pb-1">
                  До сплати:
                </span>
                <div className="flex items-baseline gap-1.5 ml-auto whitespace-nowrap">
                  <span className={`text-5xl font-black leading-none ${discountPercent > 0 ? 'text-green-600' : 'text-[#A34A28]'}`}>
                    {totalPrice}
                  </span>
                  <span className="text-2xl text-[#232521] font-black leading-none">
                    ₴
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}