const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { defineSecret } = require('firebase-functions/params');

const TELEGRAM_RESTO_TOKEN = defineSecret('TELEGRAM_RESTO_BOT_TOKEN');
const TELEGRAM_CINEMA_TOKEN = defineSecret('TELEGRAM_CINEMA_BOT_TOKEN');
const TELEGRAM_CHAT_ID = defineSecret('TELEGRAM_CHAT_ID');

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

async function sendTelegram(token, chatId, text) {
  if (!token || !chatId) return;
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
    }),
  });
  if (!response.ok) {
    console.error('Telegram API error:', response.status, await response.text());
  }
}

exports.notifyRestaurantBooking = onDocumentCreated(
  {
    document: 'restaurant_bookings/{bookingId}',
    secrets: [TELEGRAM_RESTO_TOKEN, TELEGRAM_CHAT_ID],
  },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    const text = [
      '<b>Нова бронь столика (Сайт MOKA)</b>',
      '',
      `Ім'я: ${escapeHtml(data.name)}`,
      `Телефон: ${escapeHtml(data.phone)}`,
      `Дата: ${escapeHtml(data.date)} о ${escapeHtml(data.time)}`,
      `Гостей: ${escapeHtml(data.guests)}`,
    ].join('\n');

    await sendTelegram(TELEGRAM_RESTO_TOKEN.value(), TELEGRAM_CHAT_ID.value(), text);
  }
);

exports.notifyCinemaOrder = onDocumentCreated(
  {
    document: 'orders/{orderId}',
    secrets: [TELEGRAM_CINEMA_TOKEN, TELEGRAM_CHAT_ID],
  },
  async (event) => {
    const data = event.data?.data();
    if (!data || data.source === 'cashier_sale') return;

    const seats = Array.isArray(data.seats) ? data.seats.join(', ') : '—';
    const promoLine = data.promoUsed ? `\nПромокод: <b>${escapeHtml(data.promoUsed)}</b>` : '';

    const text = [
      '<b>Нова бронь квитків (MOKA Cinema)</b>',
      '',
      `Ім'я: ${escapeHtml(data.customerName)}`,
      `Телефон: ${escapeHtml(data.customerPhone)}`,
      `Фільм: ${escapeHtml(data.movieTitle)}`,
      `Дата: ${escapeHtml(data.sessionDate)} о ${escapeHtml(data.sessionTime)}`,
      `Місця: ${escapeHtml(seats)}`,
      `Сума: ${escapeHtml(data.totalPrice)} ₴${promoLine}`,
    ].join('\n');

    await sendTelegram(TELEGRAM_CINEMA_TOKEN.value(), TELEGRAM_CHAT_ID.value(), text);
  }
);
