import { getMonthShort, getWeekday, isSessionPast } from '../../shared/helpers';

export default function DateSelector({
  availableDates,
  selectedDate,
  handleDateChange,
  movie,
}) {
  return (
    <div className="w-full overflow-x-auto pb-2 custom-scroll snap-x flex gap-2.5 sm:justify-center">
      {availableDates.map((date) => {
        const isSelected = selectedDate && selectedDate.getTime() === date.getTime();
        const isAllSessionsPast =
          movie && Array.isArray(movie.sessions) && movie.sessions.length > 0
            ? movie.sessions.every((s) => isSessionPast(date, s))
            : false;

        return (
          <button
            key={date.getTime()}
            type="button"
            disabled={isAllSessionsPast}
            onClick={(e) => {
              e.stopPropagation();
              if (!isAllSessionsPast) handleDateChange(date);
            }}
            className={`shrink-0 snap-start min-w-[72px] px-3.5 py-2.5 rounded-xl border text-center transition-colors ${
              isAllSessionsPast
                ? 'opacity-40 cursor-not-allowed bg-white/50 border-transparent'
                : isSelected
                  ? 'bg-[#A34A28] border-[#A34A28] text-white cursor-pointer'
                  : 'bg-white border-[#232521]/10 text-[#232521] hover:border-[#A34A28] cursor-pointer'
            }`}
          >
            <span className="block text-[11px] font-medium opacity-80 capitalize">
              {getWeekday(date)}
            </span>
            <span className="block text-lg font-bold tabular-nums leading-tight">
              {date.getDate()}
            </span>
            <span className="block text-[11px] opacity-80">{getMonthShort(date)}</span>
          </button>
        );
      })}
    </div>
  );
}
