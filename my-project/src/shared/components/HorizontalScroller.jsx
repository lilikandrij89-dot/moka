import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Горизонтальна стрічка з підтримкою:
 * - свайпу пальцем на телефоні
 * - перетягування мишкою (drag-to-scroll)
 * - візуального градієнта-підказки по краях + клікабельних стрілок ‹ / › коли є ще елементи
 */
export default function HorizontalScroller({
  children,
  className = '',
  innerClassName = '',
  fadeBg = '#232521',
  arrowTheme = 'dark',
  role,
  ariaLabel,
}) {
  const scrollerRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    updateEdges();

    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    window.addEventListener('resize', updateEdges, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateEdges);
    };
  }, [updateEdges, children]);

  const scrollByStep = (dir) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(160, el.clientWidth * 0.6), behavior: 'smooth' });
  };

  const handleMouseDown = (e) => {
    const el = scrollerRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    dragState.current = {
      active: true,
      startX: e.pageX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleMouseMove = (e) => {
    const state = dragState.current;
    const el = scrollerRef.current;
    if (!state.active || !el) return;
    const dx = e.pageX - state.startX;
    if (Math.abs(dx) > 6) {
      state.moved = true;
      el.scrollLeft = state.scrollLeft - dx;
    }
  };

  const endDrag = () => {
    dragState.current.active = false;
  };

  const handleClickCapture = (e) => {
    if (dragState.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragState.current.moved = false;
    }
  };

  const arrowBtnClass =
    arrowTheme === 'light'
      ? 'bg-white/95 text-[#232521] border-[#232521]/15 hover:bg-[#A34A28] hover:text-white'
      : 'bg-[#232521]/95 text-[#DFDACF] border-[#DFDACF]/25 hover:bg-[#A34A28] hover:text-white';

  return (
    <div className={`relative group/scroll ${className}`}>
      <div
        ref={scrollerRef}
        role={role}
        aria-label={ariaLabel}
        onScroll={updateEdges}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
        onClickCapture={handleClickCapture}
        className={`overflow-x-auto hide-scrollbar scroll-smooth ${
          canLeft || canRight ? 'cursor-grab active:cursor-grabbing' : ''
        } ${innerClassName}`}
      >
        {children}
      </div>

      {/* Лівий градієнт + стрілка */}
      {canLeft && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-10 flex items-center justify-start z-10"
          style={{
            background: `linear-gradient(to right, ${fadeBg} 28%, transparent)`,
          }}
        >
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            aria-label="Прокрутити ліворуч"
            className={`pointer-events-auto tactile w-8 h-8 rounded-full border shadow-md flex items-center justify-center cursor-pointer transition-colors ${arrowBtnClass}`}
          >
            <ChevronLeft size={16} />
          </button>
        </div>
      )}

      {/* Правий градієнт + стрілка (чіткий візуальний сигнал що стрічку можна листать!) */}
      {canRight && (
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-11 flex items-center justify-end z-10"
          style={{
            background: `linear-gradient(to left, ${fadeBg} 32%, transparent)`,
          }}
        >
          <button
            type="button"
            onClick={() => scrollByStep(1)}
            aria-label="Прокрутити праворуч"
            className={`pointer-events-auto tactile w-8 h-8 rounded-full border shadow-md flex items-center justify-center cursor-pointer transition-colors ${arrowBtnClass}`}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
