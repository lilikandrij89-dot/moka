import React, { useState } from 'react';
import { X, ChevronDown, Loader2, CheckCircle2 } from 'lucide-react';
import { COLORS, GUEST_OPTIONS, AVAILABLE_TIMES } from '../../shared/data';
import { getWeekday, getMonthShort, isSessionPast } from '../../shared/helpers';

export default function BookingModal({ 
  bookingModal, closeBooking, handleBookingSubmit, scheduleDates, formData, setFormData, 
  handleDateChange, 
  isGuestDropdownOpen, setIsGuestDropdownOpen, handlePhoneChange, phoneError, bookingError, isProcessing 
}) {
  const [isAgreed, setIsAgreed] = useState(false);

  if (!bookingModal.isOpen) return null;
  const handleClose = () => {
    setIsAgreed(false);
    closeBooking();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#232521]/60 backdrop-blur-sm">
      {isGuestDropdownOpen && (
        <div className="absolute inset-0 z-[110]" onClick={() => setIsGuestDropdownOpen(false)}></div>
      )}

      <div 
        style={{ backgroundColor: COLORS.beige }} 
        className="w-full max-w-[400px] rounded-[3rem] shadow-2xl relative animate-zoom-in flex flex-col z-[120] border-4 border-white/50 max-h-[95vh] overflow-hidden"
      >
        <button 
          onClick={handleClose} 
          className="absolute top-5 right-5 p-2 rounded-full bg-transparent hover:bg-white/50 transition-colors z-[130] text-[#232521] cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>

        {bookingModal.step === 1 ? (
          <div className="overflow-y-auto custom-scroll px-6 py-8 w-full flex flex-col">
            
            <h3 className="text-3xl font-handwritten text-[#A34A28] text-center mb-6 drop-shadow-sm mt-2">
              Бронювання столика
            </h3>

            <form onSubmit={handleBookingSubmit} className="space-y-6 w-full">
              
              <div className="w-full">
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#232521]/50 mb-2 pl-2">Коли?</label>
                <div className="w-full overflow-x-auto pb-3 custom-scroll snap-x flex gap-3 px-1 pt-1">
                  {scheduleDates.map(date => {
                    const isSelected = formData.date.getTime() === date.getTime();
                    const isAllTimesPast = AVAILABLE_TIMES.every(t => isSessionPast(date, t));

                    return (
                      <button
                        type="button"
                        key={date.getTime()}
                        disabled={isAllTimesPast}
                        onClick={() => handleDateChange ? handleDateChange(date) : setFormData({...formData, date})}
                        className={`shrink-0 snap-start px-4 py-3 rounded-[1.2rem] flex flex-col items-center justify-center transition-all duration-300 min-w-[75px] border-2
                          ${isAllTimesPast 
                            ? 'opacity-40 grayscale cursor-not-allowed border-transparent bg-white/50' 
                            : 'cursor-pointer'
                          }
                          ${!isAllTimesPast && isSelected 
                            ? 'bg-[#A34A28] border-[#A34A28] text-white shadow-[0_8px_15px_rgba(163,74,40,0.3)] scale-105' 
                            : !isAllTimesPast ? 'bg-white border-white text-[#232521]/70 hover:text-[#A34A28]' : ''
                          }
                        `}
                      >
                        <span className="text-[10px] uppercase tracking-widest font-black mb-1">{getWeekday(date)}</span>
                        <span className="text-xl font-black leading-none">{date.getDate()}</span>
                        <span className="text-[10px] font-bold mt-1 opacity-80">{getMonthShort(date)}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="w-full">
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#232521]/50 mb-2 pl-2">О котрій?</label>
                <div className="w-full overflow-x-auto pb-3 custom-scroll snap-x flex gap-2 px-1 pt-1">
              
                  {AVAILABLE_TIMES.filter(time => !isSessionPast(formData.date, time)).map(time => {
                    const isSelected = formData.time === time;
                    return (
                      <button
                        type="button"
                        key={time}
                        onClick={() => setFormData({...formData, time})}
                        className={`shrink-0 snap-start px-5 py-3 rounded-2xl font-bold text-sm transition-all duration-300 border-2 cursor-pointer
                          ${isSelected 
                            ? 'bg-[#A34A28] border-[#A34A28] text-white shadow-[0_8px_15px_rgba(163,74,40,0.3)] scale-105' 
                            : 'bg-white border-white text-[#232521]/80 hover:text-[#A34A28]'
                          }
                        `}
                      >
                        {time}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* КІЛЬКІСТЬ ГОСТЕЙ */}
              <div className="relative z-50 w-full">
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#232521]/50 mb-2 pl-2">Кількість гостей</label>
                <div className="relative">
                  <button type="button" onClick={() => setIsGuestDropdownOpen(!isGuestDropdownOpen)} className={`w-full bg-white rounded-2xl px-5 py-4 text-sm font-bold text-[#232521] focus:outline-none transition-all flex justify-between items-center shadow-sm cursor-pointer ${isGuestDropdownOpen ? 'ring-2 ring-[#A34A28]/50' : ''}`}>
                    <span>{formData.guests}</span>
                    <ChevronDown className={`w-5 h-5 text-[#A34A28] transition-transform duration-300 ${isGuestDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isGuestDropdownOpen && (
                    <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-2xl shadow-xl overflow-hidden animate-dropdown">
                      {GUEST_OPTIONS.map((option) => (
                        <button key={option} type="button" onClick={() => { setFormData({...formData, guests: option}); setIsGuestDropdownOpen(false); }} className={`w-full text-left px-5 py-4 text-sm font-bold transition-colors border-b border-[#DFDACF]/50 last:border-0 cursor-pointer hover:bg-[#DFDACF]/30 ${formData.guests === option ? 'text-[#A34A28] bg-[#DFDACF]/20' : 'text-[#232521]'}`}>
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ВАШІ ДАНІ */}
              <div className="relative z-10 w-full space-y-3 pt-2">
                <label className="block text-[10px] font-black uppercase tracking-widest text-[#232521]/50 mb-1 pl-2">Ваші дані</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-white rounded-2xl px-5 py-4 text-sm font-bold text-[#232521] focus:ring-2 focus:ring-[#A34A28]/50 outline-none transition-all placeholder:font-normal placeholder:text-[#232521]/30 shadow-sm" placeholder="Ваше ім'я" />
                <div className="relative">
                  <input type="tel" value={formData.phone} onChange={handlePhoneChange} className={`w-full bg-white ${phoneError ? 'ring-2 ring-red-400' : ''} rounded-2xl px-5 py-4 text-sm font-bold text-[#232521] focus:ring-2 focus:ring-[#A34A28]/50 outline-none transition-all shadow-sm`} placeholder="+380..." />
                  {phoneError && <p className="absolute -bottom-5 left-4 text-red-500 text-[10px] font-bold">{phoneError}</p>}
                </div>
              </div>

              {/*ЧЕКБОКС ЗГОДИ */}
              <div className="flex items-start gap-3 pt-2 px-1 select-none">
                <input 
                  type="checkbox" 
                  id="privacy-resto"
                  checked={isAgreed}
                  onChange={(e) => setIsAgreed(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#A34A28] focus:ring-[#A34A28]/50 cursor-pointer accent-[#A34A28]"
                />
                <label htmlFor="privacy-resto" className="text-[11px] font-medium text-[#232521]/60 leading-normal cursor-pointer">
                  Я погоджуюсь з <span className="underline hover:text-[#A34A28] transition-colors">політикою обробки даних</span>
                </label>
              </div>

              {bookingError && <div className="text-red-500 text-sm font-bold text-center pt-2">{bookingError}</div>}

              {/* КНОПКА ПІДТВЕРДИТИ (заблокована без галочки) */}
              <div className="pt-2 relative z-10 w-full">
                <button 
                  type="submit" 
                  disabled={isProcessing || !isAgreed} 
                  className={`w-full py-4 rounded-2xl text-sm font-bold uppercase tracking-widest text-white transition-all shadow-[0_8px_20px_rgba(163,74,40,0.3)] flex justify-center items-center h-[56px] btn-shine
                    ${isProcessing || !isAgreed 
                      ? 'opacity-50 cursor-not-allowed pointer-events-none' 
                      : 'cursor-pointer md:hover:scale-[1.02]'
                    }`} 
                  style={{ backgroundColor: COLORS.accent }}
                >
                  {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : 'ПІДТВЕРДИТИ'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="p-8 text-center flex flex-col justify-center h-full">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border-2 border-green-500/20"><CheckCircle2 className="w-10 h-10 text-green-500" /></div>
            <h3 className="text-5xl font-handwritten mb-4 text-[#A34A28] drop-shadow-sm">Чудово!</h3>
            <p className="text-sm font-bold leading-relaxed mb-6 text-[#232521]/70">Ваша заявка прийнята.<br/>Менеджер зв'яжеться з вами.</p>
            <div className="bg-white p-5 rounded-2xl mb-8 text-sm font-bold text-[#232521] shadow-sm">
              <span className="block text-[10px] uppercase opacity-50 mb-2">Чекаємо на вас:</span>
              <span className="text-lg text-[#A34A28]">{formData.date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' })} о {formData.time}</span><br/>
              <span className="opacity-70 mt-1 block">Гостей: {formData.guests}</span>
            </div>
            <button onClick={handleClose} className="w-full py-4 rounded-2xl text-sm font-bold uppercase tracking-widest transition-all bg-[#A34A28] text-white shadow-[0_8px_20px_rgba(163,74,40,0.3)] btn-shine cursor-pointer">НА ГОЛОВНУ</button>
          </div>
        )}
      </div>
    </div>
  );
}