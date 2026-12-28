import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';

export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, r) {
      if (r) {
        // Акуратна перевірка оновлень раз на 5 хвилин, без агресивного скидання посеред дії
        setInterval(() => r.update(), 5 * 60 * 1000);
      }
    },
  });

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-3 right-3 sm:left-auto sm:right-5 bottom-20 md:bottom-5 z-[120] sm:max-w-sm bg-[#232521] text-[#DFDACF] border border-[#DFDACF]/20 rounded-2xl shadow-2xl px-4 py-3 flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <p className="text-xs font-extrabold text-white leading-tight">
          Доступна нова версія
        </p>
        <p className="text-[11px] text-[#DFDACF]/75 leading-snug mt-0.5">
          Оновіть, щоб побачити свіжі зміни
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="tactile min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={13} /> Оновити
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label="Закрити сповіщення"
          className="p-2 rounded-xl text-[#DFDACF]/70 hover:text-white cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
