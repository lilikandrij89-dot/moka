import { AVAILABLE_TIMES, CONTACTS, HOLIDAY_HOURS } from './data';

// Парсинг даты в локальном времени без UTC-сдвига на сутки назад/вперёд
export const parseLocalDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  if (typeof value === 'string') {
    const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    }
    const compactMatch = value.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (compactMatch) {
      return new Date(Number(compactMatch[1]), Number(compactMatch[2]) - 1, Number(compactMatch[3]));
    }
  }
  const fallback = new Date(value);
  return Number.isNaN(fallback.getTime())
    ? null
    : new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
};

export const generateDates = (daysCount) => {
  const dates = [];
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < daysCount; i += 1) {
    const next = new Date(base);
    next.setDate(base.getDate() + i);
    dates.push(next);
  }
  return dates;
};

export const getDatesForMovie = (movie) => {
  if (!movie) return [];
  const dates = [];
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const startDate = parseLocalDate(movie.startDate);
  const endDate = parseLocalDate(movie.endDate);
  if (!startDate || !endDate || endDate < startDate) return [];

  const current = new Date(Math.max(today.getTime(), startDate.getTime()));
  while (current <= endDate) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

// Проверка, идёт ли фильм в прокате в конкретную дату (startDate <= date <= endDate)
export const isMovieActiveOnDate = (movie, date) => {
  if (!movie || !date) return false;
  const target = parseLocalDate(date);
  const startDate = parseLocalDate(movie.startDate);
  const endDate = parseLocalDate(movie.endDate);
  if (!target || !startDate || !endDate) return true;
  return target >= startDate && target <= endDate;
};

export const toDateInputValue = (dateObj) => {
  const d = parseLocalDate(dateObj);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const toSessionDateKey = (dateObj) => {
  const d = parseLocalDate(dateObj);
  if (!d) return '';
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
};

export const formatCompactDate = (dateStr) => {
  if (!dateStr) return '—';
  if (dateStr.length === 8 && /^\d{8}$/.test(dateStr)) {
    return `${dateStr.slice(6, 8)}.${dateStr.slice(4, 6)}.${dateStr.slice(0, 4)}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-');
    return `${d}.${m}.${y}`;
  }
  return dateStr;
};

// Текущее время в часовом поясе Киева (Europe/Kyiv)
export const getKyivNowParts = () => {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Kyiv',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour: Number(map.hour) % 24,
      minute: Number(map.minute),
    };
  } catch {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      hour: now.getHours(),
      minute: now.getMinutes(),
    };
  }
};

export const getHoursForDate = (dateObj) => {
  const key = toDateInputValue(dateObj);
  if (key && HOLIDAY_HOURS[key]) {
    return { ...HOLIDAY_HOURS[key], isHoliday: true, dateKey: key };
  }
  return { openHour: 11, closeHour: 23, label: CONTACTS.hours, note: '', isHoliday: false, dateKey: key };
};

export const getTodayHours = () => {
  const { year, month, day } = getKyivNowParts();
  return getHoursForDate(new Date(year, month - 1, day));
};

export const getAvailableTimesForDate = (dateObj) => {
  const { openHour, closeHour } = getHoursForDate(dateObj);
  return AVAILABLE_TIMES.filter((time) => {
    const [h] = String(time).split(':').map(Number);
    return !Number.isNaN(h) && h >= openHour && h < closeHour;
  });
};

export const isComplexOpenNow = () => {
  const { hour } = getKyivNowParts();
  const { openHour, closeHour } = getTodayHours();
  return hour >= openHour && hour < closeHour;
};

export const isSessionPast = (sessionDate, sessionTime) => {
  if (!sessionDate || !sessionTime) return false;
  const sDate = parseLocalDate(sessionDate);
  if (!sDate) return true;

  const [hours, minutes] = String(sessionTime).split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return true;

  const kyiv = getKyivNowParts();
  const sKey = sDate.getFullYear() * 10000 + (sDate.getMonth() + 1) * 100 + sDate.getDate();
  const nowKey = kyiv.year * 10000 + kyiv.month * 100 + kyiv.day;

  if (sKey < nowKey) return true;
  if (sKey > nowKey) return false;

  return kyiv.hour * 60 + kyiv.minute > hours * 60 + minutes;
};

export const formatPhoneInput = (rawValue) => {
  let val = String(rawValue || '').replace(/[^\d+]/g, '');
  if (!val.startsWith('+380')) {
    if (val.startsWith('380')) val = `+${val}`;
    else if (val.startsWith('+38') || val === '+3' || val === '+') {
      // разрешаем стирать до префикса
    } else {
      val = '+380';
    }
  }
  return val.slice(0, 13);
};

export const isValidUkrainianPhone = (phone) => /^\+380\d{9}$/.test(phone);

export const getWeekday = (date) =>
  new Intl.DateTimeFormat('uk-UA', { weekday: 'short' }).format(date);

export const getMonthShort = (date) =>
  new Intl.DateTimeFormat('uk-UA', { month: 'short' }).format(date).replace('.', '');

export const getFullDateName = (date) =>
  new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  }).format(date);

export const formatUAH = (amount) =>
  `${new Intl.NumberFormat('uk-UA').format(Math.round(Number(amount) || 0))} ₴`;

// Экранирование значения ячейки CSV + защита от формульных инъекций Excel
export const escapeCsvCell = (value) => {
  const str = String(value ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
};

// Форматирование ID места ('2-3') в читаемый вид ('Ряд 2, місце 3')
export const formatSeatLabel = (seatId) => {
  const raw = String(seatId ?? '').trim();
  const match = raw.match(/^(\d+)-(\d+)$/);
  if (!match) return raw;
  return `Ряд ${match[1]}, місце ${match[2]}`;
};

export const formatSeatsList = (seats) => {
  if (!Array.isArray(seats) || seats.length === 0) return '—';
  return seats.map(formatSeatLabel).join('; ');
};

// Короткий код бронирования, удобный для диктовки на кассе (MK-4829)
export const generateBookingCode = () => {
  let num;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    num = 1000 + (buf[0] % 9000);
  } else {
    num = 1000 + Math.floor(Math.random() * 9000);
  }
  return `MK-${num}`;
};

const escapeIcsText = (text) =>
  String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

// Генерация файла календаря .ics для сеанса MOKA Cinema (Europe/Kyiv)
export const buildCinemaTicketIcs = ({
  movieTitle,
  date,
  sessionTime,
  seats,
  bookingCode,
  address,
  totalPrice,
  durationMinutes = 120,
}) => {
  const d = parseLocalDate(date);
  if (!d || !sessionTime) return null;

  const [hours, minutes] = String(sessionTime).split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;

  const startLocal = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hours, minutes, 0);
  const endLocal = new Date(startLocal.getTime() + durationMinutes * 60 * 1000);

  const fmtLocal = (dt) =>
    `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}T${String(dt.getHours()).padStart(2, '0')}${String(dt.getMinutes()).padStart(2, '0')}00`;

  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}T${String(now.getUTCHours()).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(2, '0')}${String(now.getUTCSeconds()).padStart(2, '0')}Z`;

  const seatsText = formatSeatsList(seats);
  const description = [
    bookingCode ? `Код броні: ${bookingCode}` : null,
    `Фільм: ${movieTitle || 'MOKA Cinema'}`,
    `Місця: ${seatsText}`,
    typeof totalPrice === 'number' ? `До сплати на касі: ${formatUAH(totalPrice)}` : null,
    'Оплата на касі MOKA Cinema перед початком сеансу.',
  ]
    .filter(Boolean)
    .join('\n');

  const safeUid = `${(bookingCode || 'moka').replace(/[^a-zA-Z0-9-]/g, '')}-${fmtLocal(startLocal)}@moka-cinema`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MOKA Cinema//Ticket Booking//UK',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${safeUid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Europe/Kyiv:${fmtLocal(startLocal)}`,
    `DTEND;TZID=Europe/Kyiv:${fmtLocal(endLocal)}`,
    `SUMMARY:${escapeIcsText(`Кіно в MOKA: ${movieTitle || 'Сеанс'}`)}`,
    `LOCATION:${escapeIcsText(address || 'ТРЦ «Mary-Gio», вул. Центральна, 156, Маршинці')}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Нагадування про сеанс у MOKA Cinema через 30 хв',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};

// Обновление canonical и og:url для SPA-роутов
export const updateCanonicalMeta = (pathname = '/') => {
  if (typeof document === 'undefined') return;
  const origin = (import.meta.env.VITE_SITE_URL || 'https://moka-complex.pages.dev').replace(/\/+$/, '');
  const cleanPath = pathname === '/' ? '/' : `/${String(pathname).replace(/^\/+|\/+$/g, '')}`;
  const fullUrl = `${origin}${cleanPath}`;

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', fullUrl);

  let ogUrl = document.querySelector('meta[property="og:url"]');
  if (!ogUrl) {
    ogUrl = document.createElement('meta');
    ogUrl.setAttribute('property', 'og:url');
    document.head.appendChild(ogUrl);
  }
  ogUrl.setAttribute('content', fullUrl);
};

// Безопасное извлечение ID видео YouTube из обычной/короткой/embed ссылки
export const extractYouTubeId = (rawUrl) => {
  const input = String(rawUrl ?? '').trim();
  if (!input) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
  try {
    const parsed = new URL(input);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const match = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[1];
    }
  } catch {
    return null;
  }
  return null;
};

// Транслитерация украинских/русских названий в чистый URL-slug
const CYR_MAP = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ye', ж: 'zh',
  з: 'z', и: 'y', і: 'i', ї: 'yi', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'yu', я: 'ya', ё: 'yo', ы: 'y', э: 'e', ъ: '',
};

export const slugifyMovieTitle = (title) => {
  const lowered = String(title ?? '').trim().toLowerCase();
  const translit = Array.from(lowered)
    .map((ch) => (Object.prototype.hasOwnProperty.call(CYR_MAP, ch) ? CYR_MAP[ch] : ch))
    .join('');
  return translit
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
};

// Автоматическая генерация SEO-данных для страницы фильма (при сохранении в админке и при рендере)
export const buildMovieSeo = (movie = {}) => {
  const title = String(movie.title || 'Фільм').trim();
  const genre = String(movie.genre || 'прем’єра').trim();
  const rating = String(movie.rating || '').trim();
  const startLabel = movie.startDate ? formatCompactDate(toDateInputValue(movie.startDate)) : '';
  const endLabel = movie.endDate ? formatCompactDate(toDateInputValue(movie.endDate)) : '';
  const dateRange = startLabel && endLabel ? `${startLabel}–${endLabel}` : '';
  const sessions = Array.isArray(movie.sessions) && movie.sessions.length > 0
    ? movie.sessions.join(', ')
    : '';
  const is3D = Boolean(
    movie.is3D ||
      String(movie.format || '').toUpperCase().includes('3D') ||
      genre.toUpperCase().includes('3D')
  );

  const slug = String(movie.slug || '').trim() || slugifyMovieTitle(title) || String(movie.id || 'film');
  const seoTitle =
    String(movie.seoTitle || '').trim() ||
    `${title}${is3D ? ' (3D)' : ''} — розклад і квитки | MOKA Cinema Маршинці`;

  const descParts = [
    `${title}${rating ? ` (${rating})` : ''} у MOKA Cinema (Маршинці).`,
    sessions ? `Сеанси: ${sessions}.` : '',
    dateRange ? `Прокат: ${dateRange}.` : '',
    genre ? `${genre}.` : '',
    'Онлайн-бронювання без передоплати від 120 ₴.',
  ].filter(Boolean);

  let autoDescription = '';
  for (const part of descParts) {
    const candidate = autoDescription ? `${autoDescription} ${part}` : part;
    if (candidate.length <= 165) {
      autoDescription = candidate;
    } else if (!autoDescription) {
      autoDescription = part.slice(0, 162).replace(/\s+\S*$/, '') + '…';
      break;
    }
  }

  const seoDescription =
    String(movie.seoDescription || '').trim() || autoDescription;

  return { slug, seoTitle, seoDescription };
};

// Локальная история собственных билетов гостя (без доступа к чужим заказам)
const MY_TICKETS_KEY = 'moka_my_tickets';

export const getMyTickets = () => {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(MY_TICKETS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveMyTicket = (ticket) => {
  if (typeof window === 'undefined' || !ticket?.bookingCode) return;
  try {
    const existing = getMyTickets().filter((t) => t.bookingCode !== ticket.bookingCode);
    const next = [
      {
        ...ticket,
        savedAt: new Date().toISOString(),
      },
      ...existing,
    ].slice(0, 10);
    window.localStorage.setItem(MY_TICKETS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
};

// Динамическое обновление SEO-тегов и JSON-LD на странице конкретного фильма
export const updateMoviePageMeta = ({ title, description, image, pathname, jsonLd }) => {
  if (typeof document === 'undefined') return;
  if (title) document.title = title;

  const setMeta = (selector, attr, key, value) => {
    if (!value) return;
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  };

  const origin = (import.meta.env.VITE_SITE_URL || 'https://moka-complex.pages.dev').replace(/\/+$/, '');
  const cleanPath = pathname ? `/${String(pathname).replace(/^\/+|\/+$/g, '')}` : '/';
  const fullUrl = `${origin}${cleanPath}`;

  setMeta('meta[name="description"]', 'name', 'description', description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', description);
  setMeta('meta[property="og:image"]', 'property', 'og:image', image);
  setMeta('meta[property="og:url"]', 'property', 'og:url', fullUrl);
  updateCanonicalMeta(cleanPath);

  const scriptId = 'moka-movie-jsonld';
  const prev = document.getElementById(scriptId);
  if (prev) prev.remove();
  if (jsonLd) {
    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
  }
};

export const clearMovieJsonLd = () => {
  if (typeof document === 'undefined') return;
  const prev = document.getElementById('moka-movie-jsonld');
  if (prev) prev.remove();
};
