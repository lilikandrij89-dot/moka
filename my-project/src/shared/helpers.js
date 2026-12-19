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

export const isComplexOpenNow = () => {
  const { hour } = getKyivNowParts();
  return hour >= 11 && hour < 23;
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
