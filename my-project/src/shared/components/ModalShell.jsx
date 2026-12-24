import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

// Стек открытых модальных окон: Escape закрывает только верхнее окно
const modalStack = [];

export default function ModalShell({
  isOpen,
  onClose,
  title,
  variant = 'modal', // 'modal' | 'drawer'
  maxWidthClass = 'max-w-lg',
  panelClassName = '',
  hideFloatingClose = false,
  children,
}) {
  const modalId = useId();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    modalStack.push(modalId);
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      if (panelRef.current && !panelRef.current.contains(document.activeElement)) {
        panelRef.current.focus({ preventScroll: true });
      }
    }, 0);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && modalStack[modalStack.length - 1] === modalId) {
        event.stopPropagation();
        onCloseRef.current?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      const idx = modalStack.lastIndexOf(modalId);
      if (idx !== -1) modalStack.splice(idx, 1);
      if (modalStack.length === 0) {
        document.body.style.overflow = 'auto';
      }
      window.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [isOpen, modalId]);

  if (!isOpen) return null;

  const isDrawer = variant === 'drawer';

  return (
    <div
      className={
        isDrawer
          ? 'fixed inset-0 z-[100] flex items-end sm:items-stretch sm:justify-end bg-[#232521]/72 backdrop-blur-sm overscroll-contain'
          : 'fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-[#232521]/80 backdrop-blur-sm overflow-y-auto overscroll-contain'
      }
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Діалогове вікно'}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={
          isDrawer
            ? `relative w-full ${maxWidthClass} max-h-[92dvh] sm:max-h-none sm:h-[100dvh] rounded-t-[1.75rem] sm:rounded-none sm:rounded-l-[2rem] bg-[#DFDACF] text-[#232521] border-t sm:border-t-0 sm:border-l border-[#232521]/15 shadow-2xl overflow-hidden animate-drawer-in focus:outline-none flex flex-col ${panelClassName}`
            : `relative w-full ${maxWidthClass} max-h-[94dvh] sm:max-h-[90dvh] sm:my-auto rounded-t-[1.75rem] sm:rounded-[2rem] bg-[#DFDACF] text-[#232521] border border-[#232521]/15 shadow-2xl overflow-hidden animate-modal-in focus:outline-none flex flex-col ${panelClassName}`
        }
        onClick={(e) => e.stopPropagation()}
      >
        {isDrawer && (
          <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0" aria-hidden="true">
            <span className="w-10 h-1 rounded-full bg-[#232521]/25" />
          </div>
        )}
        {!hideFloatingClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити вікно"
            className="tactile absolute top-3 right-3 sm:top-4 sm:right-4 z-30 w-11 h-11 rounded-full bg-white/95 text-[#232521] hover:bg-[#A34A28] hover:text-white flex items-center justify-center cursor-pointer shadow-sm border border-[#232521]/10"
          >
            <X size={19} strokeWidth={2.2} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
