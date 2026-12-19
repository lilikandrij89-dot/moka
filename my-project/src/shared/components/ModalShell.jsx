import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

// Стек открытых модальных окон: Escape закрывает только верхнее окно
const modalStack = [];

export default function ModalShell({
  isOpen,
  onClose,
  title,
  maxWidthClass = 'max-w-lg',
  panelClassName = '',
  children,
}) {
  const modalId = useId();
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    modalStack.push(modalId);
    document.body.style.overflow = 'hidden';

    // Перемещаем фокус внутрь диалога для клавиатурной доступности
    const focusTimer = window.setTimeout(() => {
      if (panelRef.current && !panelRef.current.contains(document.activeElement)) {
        panelRef.current.focus({ preventScroll: true });
      }
    }, 0);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && modalStack[modalStack.length - 1] === modalId) {
        event.stopPropagation();
        onClose();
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
  }, [isOpen, onClose, modalId]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-[#1C1E1A]/80 backdrop-blur-sm overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Діалогове вікно'}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative w-full ${maxWidthClass} my-auto rounded-3xl bg-[#F6F2EB] text-[#1C1E1A] border border-[#232521]/10 shadow-2xl overflow-hidden animate-modal-in focus:outline-none ${panelClassName}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрити вікно"
          className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-[#DFDACF]/85 text-[#232521] hover:bg-[#A34A28] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X size={18} strokeWidth={2} />
        </button>
        {children}
      </div>
    </div>
  );
}
