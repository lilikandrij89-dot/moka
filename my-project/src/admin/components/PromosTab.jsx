import { useState } from 'react';
import { Percent, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PromosTab({ promos, onAddPromo, onDeletePromo }) {
  const [code, setCode] = useState('');
  const [discount, setDiscount] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const numericDiscount = parseInt(discount, 10);

    if (!cleanCode || Number.isNaN(numericDiscount) || numericDiscount < 1 || numericDiscount > 100) {
      toast.error('Введіть коректний код та знижку від 1 до 100%');
      return;
    }

    setIsSaving(true);
    const ok = await onAddPromo(cleanCode, numericDiscount);
    setIsSaving(false);
    if (ok) {
      setCode('');
      setDiscount('');
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-[#232521]/8 overflow-hidden flex flex-col md:flex-row min-h-[460px]">
      <div className="w-full md:w-[340px] shrink-0 p-6 border-b md:border-b-0 md:border-r border-[#232521]/8 bg-[#F6F2EB]/60">
        <h2 className="text-lg font-bold text-[#232521] mb-5 flex items-center gap-2">
          <Plus size={18} className="text-[#A34A28]" /> Новий промокод
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
              Код (наприклад, FRIDAY20)
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="MOKA10"
              className="w-full px-3.5 py-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-bold uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5B5650] mb-1.5">
              Знижка (%)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              required
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              placeholder="10"
              className="w-full px-3.5 py-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-bold tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-3.5 rounded-xl bg-[#232521] text-white text-sm font-semibold hover:bg-[#A34A28] transition-colors cursor-pointer disabled:opacity-50"
          >
            Створити промокод
          </button>
        </form>
      </div>

      <div className="flex-1 p-6">
        <h2 className="text-lg font-bold text-[#232521] mb-5 flex items-center gap-2">
          <Percent size={18} className="text-[#A34A28]" /> Активні промокоди ({promos.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {promos.map((promo) => (
            <div
              key={promo.id}
              className="p-4 rounded-2xl bg-[#F6F2EB]/60 border border-[#232521]/8 flex items-center justify-between gap-4"
            >
              <div className="pl-2 border-l-4 border-[#A34A28]">
                <div className="text-lg font-bold text-[#232521] tracking-wide">{promo.id}</div>
                <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                  Знижка −{promo.discount}%
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeletePromo(promo.id)}
                aria-label={`Видалити промокод ${promo.id}`}
                className="p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}

          {promos.length === 0 && (
            <div className="col-span-full text-center text-[#5B5650] py-10 text-sm font-medium">
              Промокоди ще не створені
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
