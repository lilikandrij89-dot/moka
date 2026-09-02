import React, { useContext, useState } from 'react';
import { BookingContext } from '../pages/Cinema';
import { X, Clock, ArrowLeft, CalendarDays, Loader2, Armchair, CheckCircle2, Percent } from 'lucide-react';
import DateSelector from './DateSelector';
import { isSessionPast, getFullDateName } from '../../shared/helpers';
import { collection, getDocs } from 'firebase/firestore'; 
import { db } from '../../shared/firebase';
import toast from 'react-hot-toast';

// Функция для динамического расчета цены билета ОРИЕНТИРУЯСЬ ТОЛЬКО НА СЕАНС
const getTicketPrice = (date, sessionTime) => {
  if (!date || !sessionTime) return 0;
  
  // Создаем объект даты именно для выбранного дня фильма
  const d = new Date(date);
  const day = d.getDay(); // 0 - Воскресенье, 1 - Пн, 2 - Вт, 3 - Ср, 4 - Чт, 5 - Пт, 6 - Сб
  
  // Пятница (5), Суббота (6), Воскресенье (0) — весь день 175 грн
  const isWeekend = day === 0 || day === 5 || day === 6; 
  
  if (isWeekend) {
    return 175; 
  }
  
  const [hours] = sessionTime.split(':').map(Number);
  if (hours < 17) {
    return 120;
  } else {
    return 140;
  }
};

export default function BookingModal() {
  const {
    movies, bookingModal, setBookingModal, checkoutStep, closeModal, handleMovieClick, 
    selectSession, availableDates, selectedDate, handleDateChange, occupiedSeats, 
    selectedSeats, toggleSeat, changeStep, formData, setFormData, handlePhoneChange,
    phoneError, bookingError, isProcessing, handlePaymentSubmit
  } = useContext(BookingContext);

  const [isAgreed, setIsAgreed] = useState(false);
  
  // ДОДАНО: Стейт для промокоду
  const [promoInput, setPromoInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [isPromoChecking, setIsPromoChecking] = useState(false);

  if (!bookingModal.isOpen) return null;

  // РОЗРАХУНОК ЦІНИ
  const currentPrice = getTicketPrice(selectedDate, bookingModal.session);
  const baseAmount = selectedSeats.length * currentPrice;
  const totalAmount = appliedDiscount > 0 ? baseAmount - Math.round(baseAmount * (appliedDiscount / 100)) : baseAmount;

  const handleClose = () => {
    setIsAgreed(false);
    setPromoInput('');
    setAppliedDiscount(0);
    closeModal();
  };

  // ДОДАНО: Функція перевірки промокоду в базі
  const checkPromoCode = async () => {
    if (!promoInput.trim()) return;
    setIsPromoChecking(true);
    try {
      const codeToCheck = promoInput.trim().toUpperCase();
      const promoSnap = await getDocs(collection(db, 'promos'));
      const promos = promoSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const foundPromo = promos.find(p => p.id === codeToCheck);

      if (foundPromo) {
        setAppliedDiscount(foundPromo.discount);
        toast.success(`Знижка -${foundPromo.discount}% застосована!`);
        setFormData({ ...formData, promoUsed: codeToCheck, discountedPrice: totalAmount }); 
      } else {
        setAppliedDiscount(0);
        setFormData({ ...formData, promoUsed: null });
        toast.error("Невірний або неактивний код!");
      }
    } catch (error) {
      toast.error("Помилка перевірки промокоду");
    } finally {
      setIsPromoChecking(false);
    }
  };

    // Спеціальний обробник форми 
  const onFormSubmit = (e) => {
    e.preventDefault();
    if (isAgreed && !isProcessing) {
      handlePaymentSubmit(e);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-6 bg-[#232521]/95 md:backdrop-blur-sm overflow-y-auto" role="dialog">
      
      {/* Кастомный алерт ошибки */}
      {bookingError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-full font-bold text-sm shadow-xl z-[110] animate-fade-in-up">
          {bookingError}
        </div>
      )}

      <div className={`bg-[#DFDACF] w-full max-w-5xl rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl flex flex-col lg:flex-row my-auto overflow-hidden relative min-h-[500px] sm:min-h-[600px] border-4 border-white/50 ${checkoutStep === 2 ? 'max-w-xl' : ''}`}>
        
        {/* Кнопка закрытия модалки */}
        <button onClick={handleClose} className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] text-[#232521]/50 hover:text-white p-2.5 sm:p-3 bg-white hover:bg-[#A34A28] rounded-full transition-all z-20 shadow-sm cursor-pointer">
          <X size={24} />
        </button>

        <div key={checkoutStep} className="w-full flex flex-col lg:flex-row flex-1 animate-fade-in-up">
          {checkoutStep === -1 && (
            <div className="w-full p-6 sm:p-12 flex flex-col items-center bg-white/40">
              <h3 className="text-4xl md:text-5xl font-handwritten text-[#A34A28] mb-2 sm:mb-4 text-center mt-8 sm:mt-0 drop-shadow-sm">Оберіть фільм</h3>
              <p className="text-[#232521]/70 mb-4 text-center max-w-md font-bold text-sm">Натисніть на фільм, щоб обрати дату та місця.</p>
              <div className="w-full max-w-3xl flex flex-col gap-4 overflow-y-auto pr-2 pb-4 mt-2 max-h-[50vh] sm:max-h-[60vh] custom-scroll">
                {movies.map(movie => (
                  <div key={movie.id} onClick={() => handleMovieClick(movie)} className="bg-white p-3 sm:p-5 rounded-[1.5rem] sm:rounded-[2rem] shadow-sm flex flex-row gap-4 items-center border border-white/50 hover:border-[#A34A28]/30 transition-all cursor-pointer group">
                    <img src={movie.image} alt={movie.title} className="w-20 sm:w-24 h-28 sm:h-32 object-cover rounded-xl sm:rounded-2xl" />
                    <div className="flex-1 text-left">
                      <h4 className="text-lg sm:text-xl font-bold text-[#232521] mb-1 leading-tight group-hover:text-[#A34A28] transition-colors">{movie.title}</h4>
                      <p className="text-[10px] sm:text-xs uppercase tracking-widest text-[#232521]/50 font-bold mb-3">{movie.genre}</p>
                      <div className="flex gap-2 flex-wrap">
                        {movie.sessions?.map(session => (
                          <button key={session} onClick={(e) => { e.stopPropagation(); selectSession(movie, session); }} className="px-4 py-1.5 sm:px-5 sm:py-2 bg-[#232521] text-[#DFDACF] rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-[0_5px_15px_rgba(0,0,0,0.2)] hover:bg-[#A34A28] hover:-translate-y-1 transition-all cursor-pointer"><Clock size={14} /> {session}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(checkoutStep === 0 || checkoutStep === 1) && (
            <>
              <div className="flex-[3] p-4 sm:p-10 relative bg-white/60 h-full flex flex-col">
                {checkoutStep === 0 ? (
                  <div className="flex-1 flex flex-col justify-start py-6 sm:py-0 w-full overflow-hidden">
                    <div className="w-full max-w-2xl mx-auto mb-4 mt-8 sm:mt-0">
                      <DateSelector availableDates={availableDates} selectedDate={selectedDate} handleDateChange={handleDateChange} movie={bookingModal.movie} />
                    </div>
                    <div className="flex justify-center gap-2 mb-4 flex-wrap">
                      {bookingModal.movie.sessions?.map(session => {
                        const isPassed = isSessionPast(selectedDate, session);
                        const isSelected = bookingModal.session === session;
                        return (
                          <button key={session} disabled={isPassed} onClick={() => { setBookingModal({...bookingModal, session}); }} className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all shadow-sm border cursor-pointer disabled:cursor-not-allowed ${isPassed ? 'bg-gray-100 text-[#232521]/30 border-gray-200 opacity-60 shadow-none' : isSelected ? 'bg-[#A34A28] border-[#A34A28] text-white shadow-[0_5px_15px_rgba(163,74,40,0.3)]' : 'bg-white text-[#232521]/60 hover:bg-white/80 border-white/50'}`}><Clock size={14} /> {session}</button>
                        );
                      })}
                    </div>
                    {isSessionPast(selectedDate, bookingModal.session) && (
                      <div className="text-center w-full mb-4"><span className="bg-red-100/80 text-red-600 text-[10px] sm:text-xs font-black px-4 py-1.5 rounded-full uppercase tracking-widest border border-red-200 shadow-sm">Сеанс завершено</span></div>
                    )}
                    <div className="text-center mb-6 sm:mb-8">
                      <h3 className="text-[#A34A28] font-handwritten text-4xl mb-3 drop-shadow-sm">Екран</h3>
                      <div className="w-full max-w-[200px] sm:max-w-md mx-auto h-[4px] bg-gradient-to-r from-transparent via-[#232521]/30 to-transparent rounded-full"></div>
                    </div>
                    <div className="w-full overflow-x-auto pb-4 px-2 sm:px-0 custom-scroll">
                      <div className="flex flex-col gap-3 sm:gap-5 items-center min-w-max mx-auto">
                        {[...Array(6)].map((_, rowIndex) => (
                          <div key={rowIndex} className="flex gap-2 sm:gap-6 items-center">
                            <span className="text-xs text-[#232521]/60 font-black w-4 text-right">Р{rowIndex + 1}</span>
                            <div className="flex gap-2 sm:gap-4">
                              {[...Array(5)].map((_, colIndex) => {
                                const seatId = `${rowIndex + 1}-${colIndex + 1}`;
                                const isOccupied = occupiedSeats.includes(seatId);
                                const isSelected = selectedSeats.includes(seatId);
                                const isPassedSession = isSessionPast(selectedDate, bookingModal.session);
                                const isDisabled = isOccupied || isPassedSession;
                                return (
                                  <button key={seatId} disabled={isDisabled} onClick={() => toggleSeat(seatId)} className={`w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center transition-all duration-200 relative group rounded-xl border-2 cursor-pointer disabled:cursor-not-allowed ${isDisabled ? 'bg-[#232521]/10 border-transparent opacity-40 shadow-inner' : isSelected ? 'bg-[#A34A28] border-[#A34A28] text-white shadow-md scale-105' : 'bg-white border-white text-[#232521]/40 shadow-sm md:hover:border-[#A34A28] md:hover:text-[#A34A28]'}`}><Armchair size={20} strokeWidth={2} /></button>
                                );
                              })}
                            </div>
                            <span className="text-xs text-[#232521]/60 font-black w-4 opacity-0 sm:opacity-100">Р{rowIndex + 1}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-center gap-4 sm:gap-6 text-[10px] sm:text-xs tracking-widest uppercase text-[#232521]/70 font-bold bg-white w-max mx-auto px-5 py-2.5 rounded-full shadow-sm mt-4">
                      <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-white border-2 border-gray-200 rounded-sm"></div> Вільно</div>
                      <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-[#A34A28] rounded-sm"></div> Обрано</div>
                      <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-[#232521]/20 rounded-sm"></div> Зайнято</div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col justify-center max-w-md mx-auto py-6 sm:py-8 w-full px-2">
                    <button onClick={() => changeStep(0)} className="flex items-center gap-2 text-[#232521]/60 hover:text-[#A34A28] mb-6 sm:mb-8 transition-colors w-max text-[10px] sm:text-xs uppercase tracking-widest font-bold bg-white px-4 sm:px-5 py-2 sm:py-2.5 rounded-full shadow-sm cursor-pointer"><ArrowLeft size={16} /> Назад до місць</button>
                    <h3 className="text-4xl font-handwritten text-[#A34A28] mb-2 drop-shadow-sm">Оформлення</h3>
                    <p className="text-[#232521]/70 mb-6 sm:mb-8 font-semibold text-xs sm:text-sm">Введіть дані для отримання квитків.</p>
                    
                    <form id="checkout-form" onSubmit={onFormSubmit} className="space-y-4 sm:space-y-6">
                      <div>
                        <label className="block text-[10px] sm:text-xs uppercase tracking-widest text-[#232521]/60 mb-2 font-black ml-2">Ім'я та Прізвище</label>
                        <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-white border-2 border-transparent rounded-2xl px-5 py-3 sm:px-6 sm:py-4 text-[#232521] font-bold focus:border-[#A34A28] outline-none shadow-sm" placeholder="Ваше ім'я" />
                      </div>
                      <div className="relative">
                        <label className="block text-[10px] sm:text-xs uppercase tracking-widest text-[#232521]/60 mb-2 font-black ml-2">Телефон</label>
                        <input type="tel" required value={formData.phone} onChange={handlePhoneChange} className={`w-full bg-white border-2 rounded-2xl px-5 py-3 sm:px-6 sm:py-4 text-[#232521] font-bold outline-none shadow-sm ${phoneError ? 'border-red-400' : 'border-transparent focus:border-[#A34A28]'}`} placeholder="+380" />
                        {phoneError && <p className="absolute -bottom-6 left-2 text-red-500 text-xs font-bold">{phoneError}</p>}
                      </div>
                      
                      <div className="flex items-start gap-3 pt-2 px-1 select-none">
                        <input 
                          type="checkbox" 
                          id="privacy-cinema"
                          checked={isAgreed}
                          onChange={(e) => setIsAgreed(e.target.checked)}
                          className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#A34A28] focus:ring-[#A34A28]/50 cursor-pointer accent-[#A34A28]"
                        />
                        <label htmlFor="privacy-cinema" className="text-[11px] font-medium text-[#232521]/60 leading-normal cursor-pointer">
                          Я погоджуюсь з <span className="underline hover:text-[#A34A28] transition-colors">політикою обробки даних</span>
                        </label>
                      </div>
                    </form>

                  </div>
                )}
              </div>

              <div className="flex-[2] bg-white p-6 sm:p-10 flex flex-col relative border-t lg:border-t-0 lg:border-l border-gray-100 min-w-0 lg:max-w-[400px] w-full overflow-hidden">
                <div className="mb-6 lg:mb-10 flex flex-col items-start w-full">
                  <div className="bg-[#A34A28] text-white px-3 py-1 sm:px-4 sm:py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest mb-3 sm:mb-4 shadow-sm">Замовлення</div>
                  <h4 className="text-xl sm:text-2xl font-black text-[#232521] mb-4 leading-tight break-words w-full">{bookingModal.movie?.title}</h4>
                  <div className="flex flex-col gap-2 text-xs sm:text-sm text-[#232521] font-bold w-full">
                    <div className="flex items-center gap-2 sm:gap-3 bg-[#DFDACF]/40 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-[#DFDACF]"><CalendarDays size={16} className="text-[#A34A28] shrink-0"/> <span className="truncate">{selectedDate ? getFullDateName(selectedDate) : ''}</span></div>
                    <div className="flex items-center gap-2 sm:gap-3 bg-[#DFDACF]/40 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-[#DFDACF]"><Clock size={16} className="text-[#A34A28] shrink-0"/> <span className="font-black text-base sm:text-lg">{bookingModal.session}</span></div>
                  </div>
                </div>

                <div className="flex-1 min-h-[120px] sm:min-h-[150px] w-full">
                  <div className="flex justify-between items-center mb-3 sm:mb-4 pb-3 sm:pb-4 border-b border-gray-100">
                    <span className="text-[10px] sm:text-xs uppercase tracking-widest text-[#232521]/50 font-black">Обрані крісла:</span>
                    {currentPrice > 0 && <span className="text-[10px] sm:text-xs font-bold text-[#A34A28] bg-[#A34A28]/10 px-2 py-1 rounded-md">{currentPrice} ₴ / шт.</span>}
                  </div>
                  
                  {selectedSeats.length > 0 ? (
                    <div className="flex flex-col gap-2 sm:gap-3 mb-4 sm:mb-6 overflow-y-auto custom-scroll pr-2 max-h-[150px] sm:max-h-[250px]">
                      {selectedSeats.map((seat, i) => {
                        const [r, c] = seat.split('-');
                        return (
                          <div key={seat} className="flex justify-between items-center bg-[#232521] text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-xs sm:text-sm shadow-md animate-fade-in-up" style={{animationDelay: `${i * 50}ms`}}>
                            <span className="font-medium">Ряд {r}, Місце {c}</span><span className="text-[#DFDACF] font-black shrink-0">{currentPrice} ₴</span>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="text-xs sm:text-sm text-[#232521]/40 italic font-medium mb-6">Місця не обрані</div>
                  )}
                </div>

                {/* БЛОК ПРОМОКОДУ НА САЙТІ */}
                {checkoutStep === 1 && (
                  <div className="mb-4 mt-2">
                    <label className="text-[10px] sm:text-xs uppercase tracking-widest text-[#232521]/60 mb-2 font-black block">Промокод</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); checkPromoCode(); } }}
                        placeholder="Впишіть промокод... "
                        className="w-full bg-gray-50 border-2 border-transparent rounded-xl px-4 py-2 text-sm font-bold focus:border-[#A34A28] outline-none transition-colors uppercase"
                      />
                      <button
                        type="button"
                        onClick={checkPromoCode}
                        disabled={isPromoChecking || !promoInput.trim()}
                        className="bg-[#232521] text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest disabled:opacity-50 hover:bg-[#A34A28] transition-colors cursor-pointer"
                      >
                        {isPromoChecking ? <Loader2 size={16} className="animate-spin" /> : 'OK'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="border-t border-gray-100 pt-5 sm:pt-8 mt-auto w-full">
                  <div className="flex flex-col gap-1 w-full">
                    {/* ПОКАЗУЄМО ЗНИЖКУ */}
                    {appliedDiscount > 0 && checkoutStep === 1 && (
                      <div className="flex justify-between items-center text-xs font-bold w-full mb-1">
                        <span className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-1 rounded-md">
                          <Percent size={12} /> Знижка {appliedDiscount}%
                        </span>
                        <span className="line-through text-gray-400">{baseAmount} ₴</span>
                      </div>
                    )}
                    
                    <div className="flex flex-wrap justify-between items-end gap-y-2 gap-x-4 mb-5 sm:mb-8 w-full">
                      <span className="text-[#232521]/60 text-[10px] sm:text-xs uppercase tracking-widest font-black pb-1">
                        До сплати:
                      </span>
                      <div className="flex items-baseline gap-1.5 ml-auto whitespace-nowrap">
                        <span className={`text-3xl sm:text-4xl md:text-5xl font-black leading-none ${appliedDiscount > 0 ? 'text-green-600' : 'text-[#A34A28]'}`}>
                          {totalAmount}
                        </span>
                        <span className="text-lg sm:text-2xl text-[#232521] font-black leading-none">
                          ₴
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {checkoutStep === 0 ? (
                    <button onClick={() => changeStep(1)} disabled={selectedSeats.length === 0} className={`w-full py-4 sm:py-5 rounded-full text-xs sm:text-sm font-black uppercase tracking-widest transition-all shadow-md border-2 cursor-pointer disabled:cursor-not-allowed ${selectedSeats.length > 0 ? 'bg-[#A34A28] border-[#A34A28] text-white md:hover:bg-[#8f3c2a] md:hover:-translate-y-1' : 'bg-gray-100 border-gray-100 text-gray-400 shadow-none'}`}>Продовжити</button>
                  ) : (
                    <button 
                      type="submit" 
                      form="checkout-form" 
                      disabled={isProcessing || !isAgreed} 
                      className={`w-full py-4 sm:py-5 rounded-full text-xs sm:text-sm font-black uppercase tracking-widest text-white flex justify-center items-center gap-2 sm:gap-3 transition-all shadow-[0_8px_20px_rgba(163,74,40,0.3)]
                        ${isProcessing || !isAgreed 
                          ? 'opacity-50 cursor-not-allowed pointer-events-none bg-[#A34A28] border-2 border-[#A34A28]' 
                          : 'bg-[#A34A28] border-2 border-[#A34A28] md:hover:bg-[#8f3c2a] md:hover:-translate-y-1 cursor-pointer'
                        }`}
                    >
                      {isProcessing ? <><Loader2 className="animate-spin" size={18} /> Обробляємо...</> : "Оплатити"}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {checkoutStep === 2 && (
            <div className="w-full flex flex-col items-center justify-center text-center p-6 sm:p-16 bg-white/80 h-full min-h-[400px]">
              <div className="w-20 h-20 sm:w-28 sm:h-28 bg-green-500 rounded-full flex items-center justify-center mb-6 sm:mb-8 shadow-md">
                <CheckCircle2 size={48} className="text-white sm:w-[56px] sm:h-[56px]" />
              </div>
              <h3 className="text-5xl sm:text-6xl font-handwritten text-[#232521] mb-4 sm:mb-6">Чудово!</h3>
              <div className="bg-white px-6 py-6 sm:px-8 sm:py-8 rounded-3xl shadow-md border border-gray-100 mb-8 max-w-sm w-full">
                <p className="text-[#232521] font-bold text-base sm:text-lg leading-relaxed">Оплачено.<br/>Місця на <span className="text-[#A34A28]">{bookingModal.movie?.title}</span> збережені за вами.</p>
                <div className="mt-6 pt-6 border-t border-gray-100"><p className="text-sm text-[#232521]/60 font-black uppercase tracking-widest">Чекаємо вас {selectedDate ? getFullDateName(selectedDate) : ''}!</p></div>
              </div>
              <button onClick={handleClose} className="px-10 py-4 sm:px-12 sm:py-5 bg-[#A34A28] text-white rounded-full text-xs sm:text-sm uppercase tracking-widest font-black hover:bg-[#8f3c2a] transition-all shadow-md md:hover:-translate-y-1 cursor-pointer">На головну</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}