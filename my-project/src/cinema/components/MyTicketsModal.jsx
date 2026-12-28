import { useMemo, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { CalendarPlus, Check, Copy, Download, Loader2, Search, Share2, Ticket, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { CONTACTS } from '../../shared/data';
import { functions, USE_SERVER_BOOKING } from '../../shared/firebase';
import {
  buildCinemaTicketIcs,
  formatSeatLabel,
  formatSeatsList,
  formatUAH,
  getFullDateName,
  getMyTickets,
  parseLocalDate,
  saveMyTicket,
} from '../../shared/helpers';
import { downloadCinemaTicketPng } from '../../shared/ticketImage';
import ModalShell from '../../shared/components/ModalShell';
import TicketQr from '../../shared/components/TicketQr';

export default function MyTicketsModal({ isOpen, onClose }) {
  const [searchCode, setSearchCode] = useState('');
  const [copiedCode, setCopiedCode] = useState('');
  const [showRemoteLookup, setShowRemoteLookup] = useState(false);
  const [remoteCode, setRemoteCode] = useState('');
  const [remoteLast4, setRemoteLast4] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const tickets = useMemo(() => {
    if (!isOpen) return [];
    void refreshTick;
    return getMyTickets();
  }, [isOpen, refreshTick]);

  const handleRemoteLookup = async (e) => {
    e.preventDefault();
    const cleanedCode = remoteCode.trim().toUpperCase().replace(/\s+/g, '');
    const normalized = /^\d{4}$/.test(cleanedCode) ? `MK-${cleanedCode}` : cleanedCode;
    const last4 = remoteLast4.replace(/\D/g, '');
    if (!/^MK-\d{4}$/.test(normalized) || last4.length !== 4) {
      toast.error('Введіть код MK-XXXX та останні 4 цифри телефону');
      return;
    }
    if (!USE_SERVER_BOOKING) {
      toast.error(`Крос-девайс пошук тимчасово недоступний — зателефонуйте ${CONTACTS.cinemaPhoneDisplay}`);
      return;
    }
    setIsLookingUp(true);
    try {
      const lookup = httpsCallable(functions, 'lookupCinemaTicket');
      const { data } = await lookup({ bookingCode: normalized, phoneLast4: last4 });
      if (data?.found && data.ticket) {
        saveMyTicket(data.ticket);
        setRefreshTick((v) => v + 1);
        setRemoteCode('');
        setRemoteLast4('');
        setShowRemoteLookup(false);
        toast.success(`Квиток ${data.ticket.bookingCode} знайдено`);
      } else {
        toast.error('Квиток із таким кодом і номером не знайдено');
      }
    } catch (err) {
      toast.error(err?.message || 'Помилка пошуку квитка');
    } finally {
      setIsLookingUp(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchCode.trim().toUpperCase();
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        String(t.bookingCode || '').toUpperCase().includes(q) ||
        String(t.movieTitle || '').toUpperCase().includes(q)
    );
  }, [tickets, searchCode]);

  const buildText = (ticket) => {
    const dateObj = parseLocalDate(ticket.sessionDate);
    const dateLabel = dateObj ? getFullDateName(dateObj) : ticket.sessionDate || '';
    return [
      `MOKA Cinema — Бронь ${ticket.bookingCode}`,
      `Фільм: ${ticket.movieTitle}`,
      `Сеанс: ${dateLabel} · ${ticket.sessionTime}`,
      `Місця: ${formatSeatsList(ticket.seats)}`,
      `До сплати на касі: ${formatUAH(ticket.totalAmount)}`,
      `Адреса: ${CONTACTS.addressLine1}`,
    ].join('\n');
  };

  const handleCopy = async (ticket) => {
    try {
      await navigator.clipboard.writeText(buildText(ticket));
      setCopiedCode(ticket.bookingCode);
      toast.success(`Код ${ticket.bookingCode} скопійовано`);
      setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      toast.error('Не вдалося скопіювати');
    }
  };

  const handleShare = async (ticket) => {
    const text = buildText(ticket);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `Квиток ${ticket.bookingCode}`, text });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await handleCopy(ticket);
  };

  const handleCalendar = (ticket) => {
    const ics = buildCinemaTicketIcs({
      movieTitle: ticket.movieTitle,
      date: ticket.sessionDate,
      sessionTime: ticket.sessionTime,
      seats: ticket.seats,
      bookingCode: ticket.bookingCode,
      address: CONTACTS.addressLine1,
      totalPrice: ticket.totalAmount,
    });
    if (!ics) return;
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `moka-cinema-${String(ticket.bookingCode).toLowerCase()}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Подію для календаря завантажено');
  };

  const handleSavePng = async (ticket) => {
    try {
      await downloadCinemaTicketPng(ticket);
      toast.success('Картинку квитка збережено');
    } catch {
      toast.error('Не вдалося створити PNG — зробіть скріншот');
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      hideFloatingClose
      title="Мій квиток — збережені броні"
      maxWidthClass="max-w-lg"
      panelClassName="!bg-[#DFDACF] !rounded-t-[1.75rem] sm:!rounded-[2rem] flex flex-col max-h-[92dvh] sm:max-h-[88vh]"
    >
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#DFDACF] border-b border-[#232521]/10">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#A34A28]">
            Збережено на цьому пристрої
          </p>
          <h3 className="text-lg font-extrabold text-[#232521] leading-tight">
            Мій квиток
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрити вікно"
          className="tactile w-11 h-11 rounded-full bg-white text-[#232521] hover:bg-[#A34A28] hover:text-white border border-[#232521]/10 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 custom-scroll">
        {tickets.length > 0 && (
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B5650]" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Пошук за кодом MK-XXXX або фільмом"
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-sm font-medium"
            />
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="space-y-4">
            {filtered.map((ticket) => {
              const dateObj = parseLocalDate(ticket.sessionDate);
              const dateLabel = dateObj ? getFullDateName(dateObj) : ticket.sessionDate;
              const isCopied = copiedCode === ticket.bookingCode;
              return (
                <div
                  key={ticket.bookingCode}
                  className="bg-white rounded-3xl border border-[#232521]/10 shadow-sm overflow-hidden"
                >
                  <div className="bg-[#232521] text-[#DFDACF] px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#D97952]">
                        Код броні для каси
                      </span>
                      <span className="block text-2xl font-extrabold tracking-widest text-white tabular-nums">
                        {ticket.bookingCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(ticket)}
                        className="tactile mt-2 min-h-[36px] px-3 rounded-lg bg-[#DFDACF]/14 hover:bg-[#A34A28] border border-[#DFDACF]/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {isCopied ? (
                          <>
                            <Check size={13} /> Скопійовано
                          </>
                        ) : (
                          <>
                            <Copy size={13} /> Копіювати
                          </>
                        )}
                      </button>
                    </div>
                    <TicketQr value={ticket.bookingCode} size={76} />
                  </div>

                  <div className="p-4 space-y-2 text-xs sm:text-sm border-t-2 border-dashed border-[#DFDACF]">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#5B5650]">Фільм</span>
                      <span className="font-bold text-[#232521] text-right">{ticket.movieTitle}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#5B5650]">Сеанс</span>
                      <span className="font-bold text-[#232521] tabular-nums text-right">
                        {dateLabel} · {ticket.sessionTime}
                      </span>
                    </div>
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[#5B5650] shrink-0">Місця</span>
                      <div className="flex flex-wrap justify-end gap-1">
                        {(ticket.seats || []).map((seat) => (
                          <span
                            key={seat}
                            className="px-2 py-0.5 rounded-md bg-[#F6F2EB] text-[#232521] text-[11px] font-bold tabular-nums"
                          >
                            {formatSeatLabel(seat)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-between items-baseline pt-2 border-t border-[#232521]/10">
                      <span className="text-[#5B5650]">До сплати на касі</span>
                      <span className="text-lg font-extrabold text-[#A34A28] tabular-nums">
                        {formatUAH(ticket.totalAmount)}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-2">
                      <button
                        type="button"
                        onClick={() => handleSavePng(ticket)}
                        className="tactile min-h-[42px] px-2.5 rounded-xl bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Download size={13} /> PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare(ticket)}
                        className="tactile min-h-[42px] px-2.5 rounded-xl bg-[#F6F2EB] hover:bg-[#EAE5DC] text-[#232521] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Share2 size={13} /> Надіслати
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCalendar(ticket)}
                        className="tactile min-h-[42px] px-2.5 rounded-xl bg-[#F6F2EB] hover:bg-[#EAE5DC] text-[#232521] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CalendarPlus size={13} /> Календар
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-7 text-center border border-[#232521]/8 space-y-3">
            <Ticket size={32} className="text-[#A34A28] mx-auto opacity-80" />
            <p className="text-sm font-bold text-[#232521]">
              {tickets.length === 0
                ? 'На цьому пристрої ще немає збережених квитків'
                : 'За цим запитом квиток не знайдено'}
            </p>
            <p className="text-xs text-[#5B5650] leading-relaxed">
              Після онлайн-бронювання ваш квиток із кодом <strong className="text-[#232521]">MK-XXXX</strong> та QR автоматично збережеться тут.
              Якщо бронювали з іншого телефону — зателефонуйте{' '}
              <a href={CONTACTS.cinemaPhoneHref} className="text-[#A34A28] font-bold underline whitespace-nowrap">
                {CONTACTS.cinemaPhoneDisplay}
              </a>
              .
            </p>
          </div>
        )}

        {USE_SERVER_BOOKING ? (
          <div className="bg-white/70 rounded-2xl p-3 border border-[#232521]/8 space-y-2.5">
            <button
              type="button"
              onClick={() => setShowRemoteLookup((v) => !v)}
              className="w-full text-left text-xs font-bold text-[#A34A28] hover:text-[#232521] flex items-center justify-between cursor-pointer"
            >
              <span>Бронювали з іншого телефону? Знайти квиток</span>
              <span>{showRemoteLookup ? '−' : '+'}</span>
            </button>

            {showRemoteLookup && (
              <form onSubmit={handleRemoteLookup} className="space-y-2 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={remoteCode}
                    onChange={(e) => setRemoteCode(e.target.value.toUpperCase())}
                    placeholder="MK-4821"
                    className="min-h-[42px] px-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-xs font-bold uppercase tabular-nums"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={remoteLast4}
                    onChange={(e) => setRemoteLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="Ост. 4 цифри тел."
                    className="min-h-[42px] px-3 rounded-xl bg-white border border-[#232521]/15 focus:border-[#A34A28] text-base sm:text-xs font-bold tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLookingUp}
                  className="tactile w-full min-h-[42px] rounded-xl bg-[#232521] hover:bg-[#A34A28] text-[#DFDACF] hover:text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isLookingUp ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                  Знайти квиток
                </button>
              </form>
            )}
          </div>
        ) : (
          <p className="text-[11px] text-center text-[#5B5650] leading-relaxed px-2">
            Заради безпеки персональних даних тут показані квитки, оформлені в цьому браузері.
          </p>
        )}
      </div>
    </ModalShell>
  );
}
