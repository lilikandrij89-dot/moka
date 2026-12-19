// Единый источник правды для тарифов и расчёта стоимости билетов MOKA Cinema
export const CINEMA_PRICING = {
  WEEKDAY_DAY: 120,     // Пн–Чт до 17:00
  WEEKDAY_EVENING: 140, // Пн–Чт з 17:00
  WEEKEND: 175,         // Пт, Сб, Нд — увесь день
  EVENING_HOUR: 17,
};

export const HALL_CONFIG = {
  rows: 6,
  cols: 5,
  totalSeats: 30,
  maxOnlineSeats: 6,
};

export const getTicketPrice = (date, sessionTime) => {
  if (!date || !sessionTime) return 0;

  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return 0;

  const day = d.getDay(); // 0 = Нд, 5 = Пт, 6 = Сб
  if (day === 0 || day === 5 || day === 6) {
    return CINEMA_PRICING.WEEKEND;
  }

  const [hours] = String(sessionTime).split(':').map(Number);
  if (Number.isNaN(hours)) return CINEMA_PRICING.WEEKDAY_EVENING;

  return hours < CINEMA_PRICING.EVENING_HOUR
    ? CINEMA_PRICING.WEEKDAY_DAY
    : CINEMA_PRICING.WEEKDAY_EVENING;
};

export const calculateOrderTotals = ({ date, sessionTime, seatCount, discountPercent = 0 }) => {
  const unitPrice = getTicketPrice(date, sessionTime);
  const safeCount = Math.max(0, Number(seatCount) || 0);
  const safeDiscount = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const baseAmount = safeCount * unitPrice;
  const discountAmount = safeDiscount > 0 ? Math.round(baseAmount * (safeDiscount / 100)) : 0;
  const totalAmount = Math.max(0, baseAmount - discountAmount);

  return {
    unitPrice,
    baseAmount,
    discountAmount,
    totalAmount,
  };
};
