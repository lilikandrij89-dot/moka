import { Check, Phone, Sparkles, Trash2, Users, X } from 'lucide-react';
import { formatCompactDate } from '../../shared/helpers';

const STATUS_META = {
  new: { label: 'Нова', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed: { label: 'Підтверджено', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Скасовано', className: 'bg-red-50 text-red-700 border-red-200' },
};

export default function HallRentalsTab({ rentals, onUpdateRental, onDeleteRental }) {
  return (
    <div className="space-y-4">
      <div className="bg-white p-5 rounded-2xl border border-[#232521]/8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#232521] flex items-center gap-2">
            <Sparkles size={18} className="text-[#A34A28]" />
            Заявки «Зал для своїх» ({rentals.length})
          </h2>
          <p className="text-xs text-[#5B5650] mt-0.5">
            Запити на приватну оренду всього кінозалу на 30 крісел
          </p>
        </div>
      </div>

      {rentals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#232521]/8 p-12 text-center text-sm font-medium text-[#5B5650]">
          Поки немає заявок на оренду залу
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rentals.map((r) => {
            const meta = STATUS_META[r.status] || STATUS_META.new;
            return (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-[#232521]/8 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#232521] text-base truncate">{r.name}</h3>
                    <a
                      href={`tel:${r.phone}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A34A28] hover:underline tabular-nums mt-0.5"
                    >
                      <Phone size={13} /> {r.phone}
                    </a>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${meta.className}`}>
                    {meta.label}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#232521]">
                  <span className="px-2.5 py-1 rounded-lg bg-[#F6F2EB] tabular-nums">
                    {formatCompactDate(r.date)} · {r.time}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F6F2EB] tabular-nums">
                    <Users size={12} /> {r.guests} гостей
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#F6F2EB]">
                    {r.occasion || 'Оренда залу'}
                  </span>
                </div>

                {r.comment && (
                  <p className="text-xs text-[#5B5650] bg-[#F6F2EB]/60 p-3 rounded-xl leading-relaxed">
                    {r.comment}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#232521]/8">
                  <button
                    type="button"
                    onClick={() => onUpdateRental(r.id, 'confirmed')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Check size={13} /> Підтвердити
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateRental(r.id, 'cancelled')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-600 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <X size={13} /> Скасувати
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRental(r.id)}
                    aria-label="Видалити заявку"
                    className="ml-auto p-1.5 rounded-lg text-red-600 bg-red-50 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
