import { HALL_CONFIG } from '../pricing';

export default function SeatMap({
  occupiedSeats = [],
  selectedSeats = [],
  onToggleSeat,
  disabledAll = false,
  readOnly = false,
  compact = false,
}) {
  const seatSizeClass = compact
    ? 'w-10 h-10 sm:w-11 sm:h-11 text-xs'
    : 'w-11 h-11 sm:w-12 sm:h-12 text-xs sm:text-sm';

  return (
    <div className="w-full flex flex-col items-center">
      {/* Екран */}
      <div className="w-full max-w-sm mx-auto mb-6 text-center">
        <span className="block text-xs font-medium text-[#5B5650] mb-2">Екран</span>
        <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-transparent via-[#232521]/45 to-transparent" />
      </div>

      {/* Сітка крісел 6 × 5 */}
      <div className="w-full overflow-x-auto pb-2 custom-scroll">
        <div className="flex flex-col gap-2.5 sm:gap-3.5 items-center min-w-max mx-auto px-1">
          {Array.from({ length: HALL_CONFIG.rows }, (_, rowIndex) => {
            const rowNum = rowIndex + 1;
            return (
              <div key={rowNum} className="flex items-center gap-3 sm:gap-5">
                <span className="w-6 text-right text-xs font-semibold text-[#5B5650] tabular-nums">
                  Р{rowNum}
                </span>
                <div className="flex gap-2 sm:gap-3">
                  {Array.from({ length: HALL_CONFIG.cols }, (_, colIndex) => {
                    const colNum = colIndex + 1;
                    const seatId = `${rowNum}-${colNum}`;
                    const isOccupied = occupiedSeats.includes(seatId);
                    const isSelected = selectedSeats.includes(seatId);
                    const isDisabled = readOnly || disabledAll || isOccupied;

                    const statusText = isOccupied
                      ? 'зайнято'
                      : isSelected
                        ? 'обрано'
                        : 'вільно';

                    const baseClass = `${seatSizeClass} rounded-xl border font-semibold tabular-nums flex items-center justify-center transition-colors duration-150 select-none`;

                    const stateClass = isOccupied
                      ? 'bg-[#232521]/15 border-transparent text-[#232521]/35 cursor-not-allowed'
                      : isSelected
                        ? 'bg-[#A34A28] border-[#A34A28] text-white shadow-sm'
                        : disabledAll
                          ? 'bg-white/60 border-[#232521]/10 text-[#232521]/30 cursor-not-allowed'
                          : readOnly
                            ? 'bg-white border-[#232521]/12 text-[#232521]/75'
                            : 'bg-white border-[#232521]/15 text-[#232521]/80 hover:border-[#A34A28] hover:text-[#A34A28] cursor-pointer active:scale-95';

                    if (readOnly) {
                      return (
                        <div
                          key={seatId}
                          aria-label={`Ряд ${rowNum}, місце ${colNum} — ${statusText}`}
                          className={`${baseClass} ${stateClass}`}
                        >
                          {colNum}
                        </div>
                      );
                    }

                    return (
                      <button
                        key={seatId}
                        type="button"
                        disabled={isDisabled}
                        aria-pressed={isSelected}
                        aria-label={`Ряд ${rowNum}, місце ${colNum} — ${statusText}`}
                        title={`Ряд ${rowNum}, місце ${colNum} (${statusText})`}
                        onClick={() => onToggleSeat && onToggleSeat(seatId)}
                        className={`${baseClass} ${stateClass}`}
                      >
                        {colNum}
                      </button>
                    );
                  })}
                </div>
                <span className="w-6 text-left text-xs font-semibold text-[#5B5650] tabular-nums hidden sm:inline">
                  Р{rowNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Легенда */}
      <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-5 px-4 py-2 rounded-full bg-white/90 border border-[#232521]/10 text-xs font-medium text-[#232521]/80">
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-white border border-[#232521]/25" />
          Вільно
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#A34A28]" />
          Обрано
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-[#232521]/20" />
          Зайнято
        </span>
      </div>
    </div>
  );
}
