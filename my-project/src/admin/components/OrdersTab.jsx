import { useMemo, useState } from 'react';
import {
  Archive,
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  RotateCcw,
  Search,
  Tag,
  Ticket,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  escapeCsvCell,
  formatCompactDate,
  formatSeatsList,
  formatUAH,
  isSessionPast,
} from '../../shared/helpers';

export default function OrdersTab({
  orders,
  onCancelOrderAndReleaseSeats,
  onDeleteArchivedOrder,
}) {
  const [viewMode, setViewMode] = useState('active');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { activeOrders, archivedOrders, dailyStats } = useMemo(() => {
    const active = [];
    const archived = [];
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    let revenue = 0;
    let tickets = 0;
    let onlineRev = 0;
    let offlineRev = 0;

    for (const order of orders) {
      const past = isSessionPast(order.sessionDate, order.sessionTime);
      if (past) archived.push(order);
      else active.push(order);

      if (order.createdAt) {
        const created =
          typeof order.createdAt?.toDate === 'function'
            ? order.createdAt.toDate()
            : new Date(order.createdAt);
        if (created >= startOfToday) {
          const price = Number(order.totalPrice) || 0;
          const seatCount = Array.isArray(order.seats) ? order.seats.length : 0;
          revenue += price;
          tickets += seatCount;
          if (order.source === 'cashier_sale') offlineRev += price;
          else onlineRev += price;
        }
      }
    }

    return {
      activeOrders: active,
      archivedOrders: archived,
      dailyStats: { revenue, tickets, onlineRev, offlineRev },
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const base = viewMode === 'active' ? activeOrders : archivedOrders;
    const q = searchQuery.trim().toLowerCase();

    return base.filter((order) => {
      if (sourceFilter === 'online' && order.source === 'cashier_sale') return false;
      if (sourceFilter === 'cashier' && order.source !== 'cashier_sale') return false;
      if (!q) return true;
      const haystack = [
        order.bookingCode,
        order.customerName,
        order.customerPhone,
        order.movieTitle,
        order.promoUsed,
        formatCompactDate(order.sessionDate),
        ...(Array.isArray(order.seats) ? order.seats : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [viewMode, activeOrders, archivedOrders, sourceFilter, searchQuery]);

  const handleExportCsv = () => {
    const headers = [
      'Код броні',
      'Дата',
      'Час',
      'Клієнт',
      'Телефон',
      'Фільм',
      'Місця',
      'Промокод',
      'Оплата',
      'Сума (₴)',
      'Джерело',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...filteredOrders.map((o) =>
        [
          o.bookingCode || '',
          formatCompactDate(o.sessionDate),
          o.sessionTime || '',
          o.customerName || '',
          o.customerPhone || '',
          o.movieTitle || '',
          formatSeatsList(o.seats),
          o.promoUsed || '',
          o.paymentMethod === 'card' ? 'Картка' : o.paymentMethod === 'cash' ? 'Готівка' : 'Бронь на сайті',
          Number(o.totalPrice) || 0,
          o.source === 'cashier_sale' ? 'Каса' : 'Сайт',
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    // UTF-8 BOM (\uFEFF) для корректного отображения кириллицы в Excel на Windows
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `moka_cinema_${viewMode}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Статистика за сегодня */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#232521]/8 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#A34A28]/10 text-[#A34A28] flex items-center justify-center shrink-0">
            <Wallet size={20} strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-xs font-medium text-[#5B5650]">Дохід за сьогодні</p>
            <p className="text-2xl font-bold text-[#232521] tabular-nums mt-0.5">
              {formatUAH(dailyStats.revenue)}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#232521]/8 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#232521]/8 text-[#232521] flex items-center justify-center shrink-0">
            <Ticket size={20} strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-xs font-medium text-[#5B5650]">Квитків за сьогодні</p>
            <p className="text-2xl font-bold text-[#232521] tabular-nums mt-0.5">
              {dailyStats.tickets} шт.
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#232521]/8 flex flex-col justify-center gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 text-[#5B5650]">
              <CreditCard size={15} strokeWidth={1.75} /> Сайт (сьогодні)
            </span>
            <span className="font-semibold text-[#232521] tabular-nums">
              {formatUAH(dailyStats.onlineRev)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 text-[#A34A28]">
              <Banknote size={15} strokeWidth={1.75} /> Каса (сьогодні)
            </span>
            <span className="font-semibold text-[#A34A28] tabular-nums">
              {formatUAH(dailyStats.offlineRev)}
            </span>
          </div>
        </div>
      </div>

      {/* Панель фильтров и экспорта */}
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
            Майбутні ({activeOrders.length})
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
            <Archive size={14} strokeWidth={1.75} /> Архів ({archivedOrders.length})
          </button>

          <div className="h-5 w-px bg-[#232521]/10 mx-1 hidden sm:block" />

          {['all', 'online', 'cashier'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSourceFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                sourceFilter === key
                  ? 'bg-[#A34A28]/12 text-[#A34A28] font-semibold'
                  : 'text-[#5B5650] hover:bg-[#F6F2EB]'
              }`}
            >
              {key === 'all' ? 'Усі джерела' : key === 'online' ? 'Сайт' : 'Каса'}
            </button>
          ))}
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
              placeholder="Код MK-, клієнт, телефон, фільм"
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

      {/* Таблица заказов */}
      <div className="bg-white rounded-2xl border border-[#232521]/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-[#F6F2EB]/80 text-[#5B5650] text-xs font-semibold border-b border-[#232521]/8">
                <th className="px-5 py-3.5">Сеанс</th>
                <th className="px-5 py-3.5">Клієнт</th>
                <th className="px-5 py-3.5">Контакт</th>
                <th className="px-5 py-3.5">Фільм та місця</th>
                <th className="px-5 py-3.5 text-right">Сума</th>
                <th className="px-5 py-3.5 text-right">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232521]/8 text-sm">
              {filteredOrders.map((order) => {
                const isCashier = order.source === 'cashier_sale';
                return (
                  <tr
                    key={order.id}
                    className={`transition-colors hover:bg-[#F6F2EB]/60 ${
                      viewMode === 'archive' ? 'opacity-75' : ''
                    }`}
                  >
                    <td className="px-5 py-4 align-top">
                      <div className="font-semibold text-[#232521] tabular-nums">
                        {formatCompactDate(order.sessionDate)}
                      </div>
                      <div className="text-xs font-semibold text-[#A34A28] tabular-nums mt-0.5">
                        {order.sessionTime}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="font-semibold text-[#232521] flex items-center gap-2 flex-wrap">
                        <span>{order.customerName}</span>
                        {isCashier && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#232521] text-[#F6F2EB] text-[11px] font-medium">
                            {order.paymentMethod === 'card' ? (
                              <>
                                <CreditCard size={11} /> Картка
                              </>
                            ) : (
                              <>
                                <Banknote size={11} /> Каса
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top text-[#5B5650] tabular-nums">
                      {order.customerPhone && order.customerPhone !== '-' ? (
                        <a
                          href={`tel:${order.customerPhone}`}
                          className="hover:text-[#A34A28] transition-colors"
                        >
                          {order.customerPhone}
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="font-semibold text-[#232521]">{order.movieTitle}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-[#F6F2EB] text-[#232521] font-medium tabular-nums">
                          Місця: {formatSeatsList(order.seats)}
                        </span>
                        {order.bookingCode && (
                          <span className="px-2 py-0.5 rounded-md bg-[#232521] text-[#DFDACF] font-bold tracking-wide tabular-nums">
                            {order.bookingCode}
                          </span>
                        )}
                        {order.checkedIn && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
                            <CheckCircle2 size={11} /> Пройшов
                          </span>
                        )}
                        {order.promoUsed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                            <Tag size={11} /> {order.promoUsed}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top text-right font-bold text-[#232521] tabular-nums whitespace-nowrap">
                      {formatUAH(order.totalPrice)}
                    </td>
                    <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                      {viewMode === 'active' ? (
                        <button
                          type="button"
                          onClick={() => onCancelOrderAndReleaseSeats(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                          title="Скасувати замовлення та звільнити місця в залі"
                        >
                          <RotateCcw size={13} /> Скасувати
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDeleteArchivedOrder(order.id)}
                          aria-label="Видалити запис з архіву"
                          className="p-2 rounded-lg text-[#5B5650] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-[#5B5650]">
                      <Archive size={28} strokeWidth={1.5} className="mb-2 opacity-40" />
                      <p className="text-sm font-medium">Замовлень за цими параметрами немає</p>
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
