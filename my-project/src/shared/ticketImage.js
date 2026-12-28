import { CONTACTS } from './data';
import { formatSeatLabel, formatUAH, getFullDateName, parseLocalDate } from './helpers';

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const wrapLines = (ctx, text, maxWidth, maxLines = 2) => {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
};

// Генерація офлайн PNG-квитка MOKA Cinema (для збереження в галерею телефону)
export const downloadCinemaTicketPng = async ({
  bookingCode,
  movieTitle,
  sessionDate,
  sessionTime,
  seats,
  totalAmount,
}) => {
  const W = 840;
  const H = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Фірмовий бежевий фон
  ctx.fillStyle = '#DFDACF';
  ctx.fillRect(0, 0, W, H);

  // Картка квитка
  const cardX = 56;
  const cardY = 64;
  const cardW = W - cardX * 2;
  const cardH = H - cardY * 2;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(35,37,33,0.12)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Темна верхня частина
  const headH = 310;
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, headH, 44);
  ctx.fillStyle = '#232521';
  ctx.fill();
  ctx.fillRect(cardX, cardY + headH - 44, cardW, 44);
  ctx.restore();

  // Динамічний імпорт QR-коду, щоб не утяжеляти початковий чанк Cinema
  const QRCode = (await import('qrcode')).default;
  const qrDataUrl = await QRCode.toDataURL(String(bookingCode || 'MOKA'), {
    width: 220,
    margin: 1,
    color: { dark: '#232521', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
  const qrImg = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = qrDataUrl;
  });

  ctx.save();
  drawRoundedRect(ctx, cardX + cardW - 220 - 48, cardY + 45, 220, 220, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
  ctx.drawImage(qrImg, cardX + cardW - 220 - 38, cardY + 55, 200, 200);

  // Код броні зліва
  ctx.fillStyle = '#D97952';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('MOKA CINEMA', cardX + 48, cardY + 86);

  ctx.fillStyle = 'rgba(223,218,207,0.75)';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('КОД БРОНІ ДЛЯ КАСИ', cardX + 48, cardY + 132);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 68px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(bookingCode || 'MOKA'), cardX + 48, cardY + 206);

  ctx.fillStyle = 'rgba(223,218,207,0.7)';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Оплата на касі перед сеансом', cardX + 48, cardY + 252);

  // Пунктирна лінія відриву
  ctx.save();
  ctx.strokeStyle = '#DFDACF';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + headH);
  ctx.lineTo(cardX + cardW - 36, cardY + headH);
  ctx.stroke();
  ctx.restore();

  // Напівкруглі вирізи з боків
  ctx.fillStyle = '#DFDACF';
  ctx.beginPath();
  ctx.arc(cardX, cardY + headH, 22, 0, Math.PI * 2);
  ctx.arc(cardX + cardW, cardY + headH, 22, 0, Math.PI * 2);
  ctx.fill();

  // Інформація про сеанс
  let y = cardY + headH + 64;
  const leftX = cardX + 48;
  const contentW = cardW - 96;

  ctx.fillStyle = '#5B5650';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('ФІЛЬМ', leftX, y);
  y += 42;

  ctx.fillStyle = '#1C1E1A';
  ctx.font = '800 38px system-ui, -apple-system, sans-serif';
  const titleLines = wrapLines(ctx, movieTitle || 'Сеанс', contentW, 2);
  for (const line of titleLines) {
    ctx.fillText(line, leftX, y);
    y += 46;
  }

  y += 28;
  const parsedDate = parseLocalDate(sessionDate);
  const dateLabel = parsedDate ? getFullDateName(parsedDate) : String(sessionDate || '');

  ctx.fillStyle = '#5B5650';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('ДАТА ТА ЧАС', leftX, y);
  y += 38;

  ctx.fillStyle = '#1C1E1A';
  ctx.font = '700 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${dateLabel} · ${sessionTime || ''}`, leftX, y);

  y += 58;
  ctx.fillStyle = '#5B5650';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('МІСЦЯ', leftX, y);
  y += 20;

  const seatList = Array.isArray(seats) ? seats.map(formatSeatLabel) : [];
  let sx = leftX;
  let sy = y + 36;
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  for (const label of seatList) {
    const pillW = ctx.measureText(label).width + 36;
    if (sx + pillW > leftX + contentW) {
      sx = leftX;
      sy += 58;
    }
    drawRoundedRect(ctx, sx, sy - 32, pillW, 46, 14);
    ctx.fillStyle = '#F6F2EB';
    ctx.fill();
    ctx.strokeStyle = 'rgba(35,37,33,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#232521';
    ctx.fillText(label, sx + 18, sy - 1);
    sx += pillW + 12;
  }

  // Підсумкова сума
  const totalY = cardY + cardH - 185;
  ctx.strokeStyle = 'rgba(35,37,33,0.1)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX, totalY - 36);
  ctx.lineTo(leftX + contentW, totalY - 36);
  ctx.stroke();

  ctx.fillStyle = '#5B5650';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('До сплати на касі', leftX, totalY + 14);

  ctx.fillStyle = '#A34A28';
  ctx.font = '800 50px system-ui, -apple-system, sans-serif';
  const totalText = formatUAH(totalAmount);
  const totalW = ctx.measureText(totalText).width;
  ctx.fillText(totalText, leftX + contentW - totalW, totalY + 20);

  // Адреса та телефон знизу
  ctx.fillStyle = '#5B5650';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(CONTACTS.addressLine1, leftX, cardY + cardH - 74);
  ctx.fillText(`Тел. каси: ${CONTACTS.cinemaPhoneDisplay}`, leftX, cardY + cardH - 42);

  // Завантаження PNG
  const safeCode = String(bookingCode || 'ticket')
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `moka-cinema-${safeCode}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
