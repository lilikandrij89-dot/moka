import { AlertTriangle } from 'lucide-react';
import ModalShell from './ModalShell';

export default function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Підтвердити',
  cancelLabel = 'Назад',
  tone = 'danger',
  isBusy = false,
  onConfirm,
  onCancel,
}) {
  const confirmColors =
    tone === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : 'bg-[#A34A28] hover:bg-[#8A3B1E] text-white';

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      maxWidthClass="max-w-md"
    >
      <div className="p-6 sm:p-7 space-y-5">
        <div className="flex items-start gap-3.5 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} strokeWidth={1.75} />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-[#232521] leading-snug">{title}</h3>
            {description && (
              <p className="mt-1.5 text-sm text-[#5B5650] leading-relaxed">{description}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            className="flex-1 py-3 px-4 rounded-xl bg-[#DFDACF] text-[#232521] text-sm font-bold hover:bg-[#d2ccc0] transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 ${confirmColors}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
