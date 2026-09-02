import React from 'react';
import { getWeekday, getMonthShort, isSessionPast } from '../../shared/helpers';

export default function DateSelector({ availableDates, selectedDate, handleDateChange, movie }) {
  return (
    <div className="w-full overflow-x-auto pt-4 pb-6 hide-scrollbar snap-x flex gap-3 px-4 sm:justify-center">
      {availableDates.map(date => {
        const isSelected = selectedDate && selectedDate.getTime() === date.getTime();
        const isAllSessionsPast = movie 
          ? movie.sessions.every(s => isSessionPast(date, s)) 
          : false;

        return (
          <button
            key={date.getTime()}
            disabled={isAllSessionsPast}
            onClick={(e) => { 
              e.stopPropagation(); 
              if (isAllSessionsPast) return;
              handleDateChange(date); 
            }}
            className={`shrink-0 snap-start px-5 py-3 rounded-[1.2rem] flex flex-col items-center justify-center transition-all duration-300 border-2 min-w-[80px]
              ${isAllSessionsPast ? 'opacity-40 grayscale cursor-not-allowed' : 'cursor-pointer'}
              ${isSelected 
                ? 'bg-[#A34A28] border-[#A34A28] text-white shadow-[0_10px_20px_rgba(163,74,40,0.3)] scale-105 z-10' 
                : 'bg-white/50 border-white text-[#232521]/60 hover:bg-white hover:text-[#A34A28]'
              }
            `}
          >
            <span className="text-[10px] uppercase tracking-widest font-black mb-1">{getWeekday(date)}</span>
            <span className="text-xl font-black leading-none">{date.getDate()}</span>
            <span className="text-[10px] font-bold mt-1 opacity-80">{getMonthShort(date)}</span>
          </button>
        );
      })}
    </div>
  );
}