import { HALL_CONFIG } from '../pricing';

export default function SeatMap({
  occupiedSeats = [],
  selectedSeats = [],
  onToggleSeat,
  disabledAll = false,
  readOnly = false,
  compact = false,
}) {
  const seatHeightClass = compact
    ? 'h-10 sm:h-11 text-xs'
    : 'h-11 sm:h-12 text-xs sm:text-sm';

  return (
    <div className="w-full flex flex-col items-center">
      {/* Екран */}
      <div className="w-full max-w-[320px] sm:max-w-sm mx-auto mb-5 text-center">
        <span className="block text-xs font-bold text-[#232521]/70 mb-2">Екран</span>
        <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-transparent via-[#232521]/50 to-transparent" />
      </div>

      {/* Сітка крісел 6 × 5 — флюїдна на 360px (нульовий горизонтальний скрол і >=44px висота) */}
      <div className="w-full max-w-[324px] sm:max-w-[380px] mx-auto px-0.5">
        <div className="flex flex-col gap-2 sm:gap-3">
          {Array.from({ length: HALL_CONFIG.rows }, (_, rowIndex) => {
            const rowNum = rowIndex + 1;
            return (
              <div
                key={rowNum}
                className="grid grid-cols-[22px_repeat(5,minmax(0,1fr))] sm:grid-cols-[26px_repeat(5,48px)_26px] items-center gap-1.5 sm:gap-2.5 sm:justify-center"
              >
                <span className="text-right text-[11px] sm:text-xs font-extrabold text-[#232521]/70 tabular-nums">
                  Р{rowNum}
                </span>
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

                  const baseClass = `${seatHeightClass} w-full min-w-0 rounded-xl border font-extrabold tabular-nums flex items-center justify-center transition-[transform,background-color,border-color,color] duration-150 select-none`;

                  const stateClass = isOccupied
                    ? 'bg-[#232521]/14 border-transparent text-[#232521]/35 cursor-not-allowed'
                    : isSelected
                      ? 'bg-[#A34A28] border-[#A34A28] text-white shadow-sm'
                      : disabledAll
                        ? 'bg-white/60 border-[#232521]/10 text-[#232521]/30 cursor-not-allowed'
                        : readOnly
                          ? 'bg-white border-[#232521]/15 text-[#232521]/80'
                          : 'bg-white border-[#232521]/15 text-[#232521] hover:border-[#A34A28] hover:text-[#A34A28] cursor-pointer active:scale-[0.94]';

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
                <span
                  aria-hidden="true"
                  className="hidden sm:block text-left text-xs font-extrabold text-[#232521]/70 tabular-nums"
                >
                  Р{rowNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Легенда */}
      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-5 text-xs font-bold text-[#232521]/75">
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-md bg-white border border-[#232521]/20" />
          <span>Вільно</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-md bg-[#A34A28]" />
          <span>Обрано</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-md bg-[#232521]/18" />
          <span>Зайнято</span>
        </div>
      </div>
    </div>
  );
}
