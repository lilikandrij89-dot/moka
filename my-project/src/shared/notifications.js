// Безопасная отправка уведомлений через серверный webhook (Cloud Function / Worker),
// без хранения секретных токенов Telegram-ботов в клиентском бандле.
export const notifyBookingWebhook = async (type, payload) => {
  const webhookUrl = import.meta.env.VITE_BOOKING_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload }),
    });
  } catch (error) {
    console.warn('Webhook notification failed:', error);
  }
};
