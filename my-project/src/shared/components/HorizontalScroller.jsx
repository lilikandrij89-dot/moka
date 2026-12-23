import { useRef } from 'react';

/**
 * Чиста горизонтальна стрічка без зайвих стрілочок:
 * - нативний свайп пальцем на телефоні
 * - плавне перетягування мишкою на десктопі (drag-to-scroll)
 */
export default function HorizontalScroller({
  children,
  className = '',
  innerClassName = '',
  role,
  ariaLabel,
}) {
  const scrollerRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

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

  return (
    <div
      ref={scrollerRef}
      role={role}
      aria-label={ariaLabel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={endDrag}
      onMouseLeave={endDrag}
      onClickCapture={handleClickCapture}
      className={`overflow-x-auto hide-scrollbar scroll-smooth select-none ${className} ${innerClassName}`}
    >
      {children}
    </div>
  );
}
