import { useMemo, useState } from 'react';
import { Archive, Download, Search, Trash2, Users } from 'lucide-react';
import {
  escapeCsvCell,
  formatCompactDate,
  isSessionPast,
} from '../../shared/helpers';

const STATUS_OPTIONS = [
  { value: 'new', label: 'Нова', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  { value: 'confirmed', label: 'Підтверджено', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { value: 'seated', label: 'Гості в залі', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
  { value: 'cancelled', label: 'Скасовано', badge: 'bg-red-50 text-red-700 border-red-200' },
];

export default function RestaurantTab({
  bookings,
  onUpdateBooking,
  onDeleteBooking,
}) {
  const [viewMode, setViewMode] = useState('active');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});

  const { activeBookings, archivedBookings } = useMemo(() => {
    const active = [];
    const archived = [];
    for (const b of bookings) {
      if (isSessionPast(b.date, b.time) || b.status === 'cancelled') {
        archived.push(b);
      } else {
        active.push(b);
      }
    }
    return { activeBookings: active, archivedBookings: archived };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const base = viewMode === 'active' ? activeBookings : archivedBookings;
    const q = searchQuery.trim().toLowerCase();

    return base.filter((b) => {
      const currentStatus = b.status || 'new';
      if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;
      if (!q) return true;
      return [b.name, b.phone, b.date, b.time, b.guests, b.adminNote]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [viewMode, activeBookings, archivedBookings, statusFilter, searchQuery]);

  const handleExportCsv = () => {
    const headers = ['Дата', 'Час', 'Ім’я', 'Телефон', 'Гостей', 'Статус', 'Коментар'];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...filteredBookings.map((b) => {
        const statusLabel =
          STATUS_OPTIONS.find((s) => s.value === (b.status || 'new'))?.label || 'Нова';
        return [
          formatCompactDate(b.date),
          b.time || '',
          b.name || '',
          b.phone || '',
          b.guests || '',
          statusLabel,
          b.adminNote || '',
        ]
          .map(escapeCsvCell)
          .join(',');
      }),
    ];

    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `moka_restaurant_${viewMode}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleNoteBlur = (booking) => {
    const draft = noteDrafts[booking.id];
    if (draft === undefined || draft === (booking.adminNote || '')) return;
    onUpdateBooking(booking.id, { adminNote: draft.trim() });
  };

  return (
    <div className="space-y-5">
      {/* Панель управления */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-[#232521]/8 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('active')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'active'
                ? 'bg-[#232521] text-[#F6F2EB]'
                : 'bg-[#F6F2EB] text-[#5B5650] hover:text-[#232521]'
            }`}
          >
            Актуальні ({activeBookings.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('archive')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'archive'
                ? 'bg-[#232521] text-[#F6F2EB]'
                : 'bg-[#F6F2EB] text-[#5B5650] hover:text-[#232521]'
            }`}
          >
            <Archive size={14} strokeWidth={1.75} /> Архів / Скасовані ({archivedBookings.length})
          </button>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Фільтр за статусом"
            className="px-3 py-2 rounded-xl bg-[#F6F2EB] text-base sm:text-xs font-medium text-[#232521] border border-transparent focus:border-[#A34A28]"
          >
            <option value="all">Усі статуси</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5B5650]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук за ім’ям або телефоном"
              className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-xl bg-[#F6F2EB] border border-transparent focus:border-[#A34A28] text-base sm:text-sm"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2 rounded-xl bg-[#A34A28]/10 text-[#A34A28] hover:bg-[#A34A28] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <Download size={14} strokeWidth={1.75} /> Експорт CSV
          </button>
        </div>
      </div>

      {/* Таблица броней */}
      <div className="bg-white rounded-2xl border border-[#232521]/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#F6F2EB]/80 text-[#5B5650] text-xs font-semibold border-b border-[#232521]/8">
                <th className="px-5 py-3.5">Дата / Час</th>
                <th className="px-5 py-3.5">Гість</th>
                <th className="px-5 py-3.5">Контакт</th>
                <th className="px-5 py-3.5">Компанія</th>
                <th className="px-5 py-3.5">Статус</th>
                <th className="px-5 py-3.5">Столик / Нотатка</th>
                <th className="px-5 py-3.5 text-right">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232521]/8 text-sm">
              {filteredBookings.map((booking) => {
                const statusValue = booking.status || 'new';
                const statusMeta =
                  STATUS_OPTIONS.find((s) => s.value === statusValue) || STATUS_OPTIONS[0];
                const noteValue =
                  noteDrafts[booking.id] !== undefined
                    ? noteDrafts[booking.id]
                    : booking.adminNote || '';

                return (
                  <tr
                    key={booking.id}
                    className={`transition-colors hover:bg-[#F6F2EB]/60 ${
                      statusValue === 'cancelled' ? 'opacity-65' : ''
                    }`}
                  >
                    <td className="px-5 py-4 align-top">
                      <div className="font-semibold text-[#232521] tabular-nums">
                        {formatCompactDate(booking.date)}
                      </div>
                      <div className="text-xs font-semibold text-[#A34A28] tabular-nums mt-0.5">
                        {booking.time}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top font-semibold text-[#232521]">
                      {booking.name}
                    </td>
                    <td className="px-5 py-4 align-top text-[#5B5650] tabular-nums">
                      <a
                        href={`tel:${booking.phone}`}
                        className="hover:text-[#A34A28] transition-colors"
                      >
                        {booking.phone}
                      </a>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F6F2EB] text-xs font-semibold text-[#232521]">
                        <Users size={12} className="text-[#A34A28]" /> {booking.guests}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <select
                        value={statusValue}
                        aria-label={`Статус бронювання для ${booking.name}`}
                        onChange={(e) =>
                          onUpdateBooking(booking.id, { status: e.target.value })
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${statusMeta.badge}`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <input
                        type="text"
                        value={noteValue}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [booking.id]: e.target.value }))
                        }
                        onBlur={() => handleNoteBlur(booking)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        placeholder="№ столика або примітка"
                        className="w-44 px-2.5 py-1.5 rounded-lg bg-[#F6F2EB] border border-transparent focus:border-[#A34A28] text-base sm:text-xs"
                      />
                    </td>
                    <td className="px-5 py-4 align-top text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteBooking(booking.id)}
                        aria-label="Видалити бронювання"
                        className="p-2 rounded-lg text-[#5B5650] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredBookings.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-[#5B5650]">
                      <Archive size={28} strokeWidth={1.5} className="mb-2 opacity-40" />
                      <p className="text-sm font-medium">Бронювань столиків у цій категорії немає</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
