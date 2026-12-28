const { initializeApp } = require('firebase-admin/app');
const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { HttpsError, onCall } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

initializeApp();
const db = getFirestore();

const REGION = 'europe-west1';
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true';

const TELEGRAM_RESTO_TOKEN = defineSecret('TELEGRAM_RESTO_BOT_TOKEN');
const TELEGRAM_CINEMA_TOKEN = defineSecret('TELEGRAM_CINEMA_BOT_TOKEN');
const TELEGRAM_CHAT_ID = defineSecret('TELEGRAM_CHAT_ID');

const CINEMA_PRICING = {
  WEEKDAY_DAY: 120,
  WEEKDAY_EVENING: 140,
  WEEKEND: 175,
  EVENING_HOUR: 17,
};

const MAX_ONLINE_SEATS = 6;
const VALID_SEAT_REGEX = /^[1-6]-[1-5]$/;
const VALID_UA_PHONE_REGEX = /^\+380\d{9}$/;
const VALID_COMPACT_DATE_REGEX = /^\d{8}$/;
const VALID_ISO_DATE_REGEX = /^20\d{2}-\d{2}-\d{2}$/;
const VALID_TIME_REGEX = /^[0-2]\d:[0-5]\d$/;

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function getKyivNowParts() {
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
}

function parseDateParts(dateStr) {
  if (typeof dateStr !== 'string') return null;
  if (VALID_COMPACT_DATE_REGEX.test(dateStr)) {
    return {
      year: Number(dateStr.slice(0, 4)),
      month: Number(dateStr.slice(4, 6)),
      day: Number(dateStr.slice(6, 8)),
    };
  }
  if (VALID_ISO_DATE_REGEX.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return { year: y, month: m, day: d };
  }
  return null;
}

function isSessionPastKyiv(dateParts, sessionTime) {
  if (!dateParts || !VALID_TIME_REGEX.test(sessionTime)) return true;
  const [hours, minutes] = sessionTime.split(':').map(Number);
  const kyiv = getKyivNowParts();
  const sKey = dateParts.year * 10000 + dateParts.month * 100 + dateParts.day;
  const nowKey = kyiv.year * 10000 + kyiv.month * 100 + kyiv.day;

  if (sKey < nowKey) return true;
  if (sKey > nowKey) return false;
  return kyiv.hour * 60 + kyiv.minute > hours * 60 + minutes;
}

function getServerTicketPrice(dateParts, sessionTime) {
  const utcDate = new Date(Date.UTC(dateParts.year, dateParts.month - 1, dateParts.day));
  const day = utcDate.getUTCDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  if (day === 0 || day === 5 || day === 6) {
    return CINEMA_PRICING.WEEKEND;
  }
  const [hours] = sessionTime.split(':').map(Number);
  return hours < CINEMA_PRICING.EVENING_HOUR
    ? CINEMA_PRICING.WEEKDAY_DAY
    : CINEMA_PRICING.WEEKDAY_EVENING;
}

async function assertRateLimitInTx(tx, keys, { maxRequests, windowMs }) {
  const now = Date.now();
  const cutoff = now - windowMs;
  const refs = keys.map((k) => db.collection('rate_limits').doc(k));
  const snaps = await Promise.all(refs.map((ref) => tx.get(ref)));

  const updatedEntries = snaps.map((snap, idx) => {
    const existing = snap.exists && Array.isArray(snap.data().timestamps)
      ? snap.data().timestamps.filter((ts) => typeof ts === 'number' && ts > cutoff)
      : [];
    if (existing.length >= maxRequests) {
      throw new HttpsError(
        'resource-exhausted',
        'Забагато спроб за короткий час. Будь ласка, спробуйте через кілька хвилин або зателефонуйте нам.'
      );
    }
    return { ref: refs[idx], timestamps: [...existing, now] };
  });

  return updatedEntries;
}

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

/**
 * Серверная проверка промокода (с защитой от перебора)
 */
exports.validatePromoCode = onCall(
  { region: REGION, enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Потрібна авторизація сесії.');
    }

    const rawCode = typeof request.data?.code === 'string' ? request.data.code.trim().toUpperCase() : '';
    if (!rawCode || rawCode.length > 32 || !/^[A-Z0-9_-]+$/.test(rawCode)) {
      return { valid: false };
    }

    const result = await db.runTransaction(async (tx) => {
      const rateWrites = await assertRateLimitInTx(
        tx,
        [`promo_uid_${request.auth.uid}`],
        { maxRequests: 10, windowMs: 10 * 60 * 1000 }
      );
      const promoSnap = await tx.get(db.collection('promos').doc(rawCode));
      for (const item of rateWrites) {
        tx.set(item.ref, { timestamps: item.timestamps, updatedAt: FieldValue.serverTimestamp() });
      }
      if (!promoSnap.exists) return { valid: false };
      const discount = Number(promoSnap.data()?.discount);
      if (!Number.isFinite(discount) || discount <= 0 || discount > 100) {
        return { valid: false };
      }
      return { valid: true, code: rawCode, discount };
    });

    return result;
  }
);

/**
 * Серверное создание онлайн-брони кинотеатра:
 * - проверяет фильм, дату, время, валидность мест и лимит 6 мест;
 * - применяет rate-limit по UID и телефону (3 брони за 15 мин);
 * - считает цену и применяет промокод строго на сервере;
 * - атомарно бронирует места в sessions/{sessionId} и создаёт orders/{orderId}.
 */
exports.createCinemaBooking = onCall(
  { region: REGION, enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Потрібна авторизація сесії.');
    }

    const data = request.data || {};
    const customerName = typeof data.customerName === 'string' ? data.customerName.trim() : '';
    const customerPhone = typeof data.customerPhone === 'string' ? data.customerPhone.trim() : '';
    const movieId = typeof data.movieId === 'string' ? data.movieId.trim() : '';
    const sessionDate = typeof data.sessionDate === 'string' ? data.sessionDate.trim() : '';
    const sessionTime = typeof data.sessionTime === 'string' ? data.sessionTime.trim() : '';
    const promoCode = typeof data.promoCode === 'string' ? data.promoCode.trim().toUpperCase() : '';
    const rawSeats = Array.isArray(data.seats) ? data.seats : [];

    if (!customerName || customerName.length > 100) {
      throw new HttpsError('invalid-argument', "Введіть коректне ім'я (до 100 символів).");
    }
    if (!VALID_UA_PHONE_REGEX.test(customerPhone)) {
      throw new HttpsError('invalid-argument', 'Введіть коректний номер телефону (+380XXXXXXXXX).');
    }
    if (!movieId || movieId.length > 100) {
      throw new HttpsError('invalid-argument', 'Некоректний ідентифікатор фільму.');
    }

    const dateParts = parseDateParts(sessionDate);
    if (!dateParts || !VALID_COMPACT_DATE_REGEX.test(sessionDate)) {
      throw new HttpsError('invalid-argument', 'Некоректна дата сеансу.');
    }
    if (!VALID_TIME_REGEX.test(sessionTime)) {
      throw new HttpsError('invalid-argument', 'Некоректний час сеансу.');
    }
    if (isSessionPastKyiv(dateParts, sessionTime)) {
      throw new HttpsError('failed-precondition', 'Цей сеанс вже розпочався або минув.');
    }

    const uniqueSeats = [...new Set(rawSeats.map((s) => String(s).trim()))];
    if (uniqueSeats.length === 0 || uniqueSeats.length > MAX_ONLINE_SEATS) {
      throw new HttpsError(
        'invalid-argument',
        `Онлайн можна забронювати від 1 до ${MAX_ONLINE_SEATS} місць за раз.`
      );
    }
    if (!uniqueSeats.every((seat) => VALID_SEAT_REGEX.test(seat))) {
      throw new HttpsError('invalid-argument', 'Обрано некоректний номер місця.');
    }

    const phoneKey = customerPhone.replace(/\D/g, '');
    const sessionId = `${movieId}-${sessionDate}-${sessionTime.replace(':', '')}`;
    const movieRef = db.collection('movies').doc(movieId);
    const sessionRef = db.collection('sessions').doc(sessionId);
    const promoRef = promoCode && /^[A-Z0-9_-]{1,32}$/.test(promoCode)
      ? db.collection('promos').doc(promoCode)
      : null;

    const bookingResult = await db.runTransaction(async (tx) => {
      // 1. Rate-limit (3 онлайн-брони за 15 минут на UID и на номер телефона)
      const rateWrites = await assertRateLimitInTx(
        tx,
        [`cinema_uid_${request.auth.uid}`, `cinema_phone_${phoneKey}`],
        { maxRequests: 3, windowMs: 15 * 60 * 1000 }
      );

      // 2. Читаем фильм, сеанс и промокод
      const [movieSnap, sessionSnap, promoSnap] = await Promise.all([
        tx.get(movieRef),
        tx.get(sessionRef),
        promoRef ? tx.get(promoRef) : Promise.resolve(null),
      ]);

      if (!movieSnap.exists || movieSnap.data()?.isHidden) {
        throw new HttpsError('not-found', 'Обраний фільм недоступний для бронювання.');
      }

      const movie = movieSnap.data();
      const movieSessions = Array.isArray(movie.sessions) ? movie.sessions : [];
      if (!movieSessions.includes(sessionTime)) {
        throw new HttpsError('invalid-argument', 'Обраний час сеансу відсутній у розкладі.');
      }

      const startParts = parseDateParts(movie.startDate);
      const endParts = parseDateParts(movie.endDate);
      const reqNum = dateParts.year * 10000 + dateParts.month * 100 + dateParts.day;
      if (startParts && endParts) {
        const startNum = startParts.year * 10000 + startParts.month * 100 + startParts.day;
        const endNum = endParts.year * 10000 + endParts.month * 100 + endParts.day;
        if (reqNum < startNum || reqNum > endNum) {
          throw new HttpsError('failed-precondition', 'Обрана дата поза межами прокату фільму.');
        }
      }

      // 3. Проверка занятых мест
      const currentBooked = sessionSnap.exists && Array.isArray(sessionSnap.data()?.bookedSeats)
        ? sessionSnap.data().bookedSeats
        : [];
      const conflicts = uniqueSeats.filter((seat) => currentBooked.includes(seat));
      if (conflicts.length > 0) {
        throw new HttpsError('already-exists', 'Вибачте, деякі місця щойно забронювали. Оберіть інші.');
      }

      // 4. Серверный расчёт цены и скидки
      let discountPercent = 0;
      let appliedPromoCode = null;
      if (promoSnap && promoSnap.exists) {
        const d = Number(promoSnap.data()?.discount);
        if (Number.isFinite(d) && d > 0 && d <= 100) {
          discountPercent = d;
          appliedPromoCode = promoCode;
        }
      }

      const unitPrice = getServerTicketPrice(dateParts, sessionTime);
      const baseAmount = uniqueSeats.length * unitPrice;
      const discountAmount = discountPercent > 0 ? Math.round(baseAmount * (discountPercent / 100)) : 0;
      const totalPrice = Math.max(0, baseAmount - discountAmount);

      // 5. Атомарная запись мест, заказа и rate-limit
      const orderRef = db.collection('orders').doc();
      const bookingCode = `MK-${1000 + (Math.floor(Math.random() * 9000))}`;
      tx.set(sessionRef, { bookedSeats: [...currentBooked, ...uniqueSeats] }, { merge: true });
      tx.set(orderRef, {
        userId: request.auth.uid,
        bookingCode,
        customerName,
        customerPhone,
        movieId,
        movieTitle: movie.title || 'Фільм',
        sessionDate,
        sessionTime,
        seats: uniqueSeats,
        unitPrice,
        totalPrice,
        promoUsed: appliedPromoCode,
        source: 'online_booking',
        createdAt: FieldValue.serverTimestamp(),
      });

      for (const item of rateWrites) {
        tx.set(item.ref, { timestamps: item.timestamps, updatedAt: FieldValue.serverTimestamp() });
      }

      return {
        orderId: orderRef.id,
        bookingCode,
        unitPrice,
        baseAmount,
        discountAmount,
        totalPrice,
        promoUsed: appliedPromoCode,
        seats: uniqueSeats,
      };
    });

    return bookingResult;
  }
);

/**
 * Серверное создание онлайн-брони столика в ресторане (с rate-limit)
 */
exports.createRestaurantBooking = onCall(
  { region: REGION, enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Потрібна авторизація сесії.');
    }

    const data = request.data || {};
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
    const date = typeof data.date === 'string' ? data.date.trim() : '';
    const time = typeof data.time === 'string' ? data.time.trim() : '';
    const guests = typeof data.guests === 'string' ? data.guests.trim() : '';

    if (!name || name.length > 100) {
      throw new HttpsError('invalid-argument', "Введіть коректне ім'я.");
    }
    if (!VALID_UA_PHONE_REGEX.test(phone)) {
      throw new HttpsError('invalid-argument', 'Введіть коректний номер телефону (+380XXXXXXXXX).');
    }
    const dateParts = parseDateParts(date);
    if (!dateParts || !VALID_ISO_DATE_REGEX.test(date)) {
      throw new HttpsError('invalid-argument', 'Некоректна дата бронювання.');
    }
    if (!VALID_TIME_REGEX.test(time)) {
      throw new HttpsError('invalid-argument', 'Некоректний час бронювання.');
    }
    if (isSessionPastKyiv(dateParts, time)) {
      throw new HttpsError('failed-precondition', 'Цей час вже минув.');
    }
    if (!guests || guests.length > 40) {
      throw new HttpsError('invalid-argument', 'Оберіть кількість гостей.');
    }

    const phoneKey = phone.replace(/\D/g, '');
    const bookingId = await db.runTransaction(async (tx) => {
      const rateWrites = await assertRateLimitInTx(
        tx,
        [`resto_uid_${request.auth.uid}`, `resto_phone_${phoneKey}`],
        { maxRequests: 3, windowMs: 15 * 60 * 1000 }
      );

      const bookingRef = db.collection('restaurant_bookings').doc();
      tx.set(bookingRef, {
        userId: request.auth.uid,
        name,
        phone,
        date,
        time,
        guests,
        status: 'new',
        createdAt: FieldValue.serverTimestamp(),
      });

      for (const item of rateWrites) {
        tx.set(item.ref, { timestamps: item.timestamps, updatedAt: FieldValue.serverTimestamp() });
      }

      return bookingRef.id;
    });

    return { bookingId };
  }
);

/**
 * Автоматические уведомления в Telegram (токены хранятся только в Firebase Secrets)
 */
exports.notifyRestaurantBooking = onDocumentCreated(
  {
    region: REGION,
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
    region: REGION,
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

/**
 * Безпечний крос-девайс пошук квитка за кодом MK-XXXX + останніми 4 цифрами телефону.
 * Не розкриває повний телефон або чужі замовлення.
 */
exports.lookupCinemaTicket = onCall(
  { region: REGION, enforceAppCheck: ENFORCE_APP_CHECK },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Потрібна авторизація сесії.');
    }

    const rawCode = typeof request.data?.bookingCode === 'string'
      ? request.data.bookingCode.trim().toUpperCase().replace(/\s+/g, '')
      : '';
    const phoneLast4 = typeof request.data?.phoneLast4 === 'string'
      ? request.data.phoneLast4.replace(/\D/g, '')
      : '';

    const normalizedCode = /^\d{4}$/.test(rawCode) ? `MK-${rawCode}` : rawCode;
    if (!/^MK-\d{4}$/.test(normalizedCode) || phoneLast4.length !== 4) {
      throw new HttpsError('invalid-argument', 'Введіть код MK-XXXX та останні 4 цифри телефону.');
    }

    await db.runTransaction(async (tx) => {
      const rateWrites = await assertRateLimitInTx(
        tx,
        [`lookup_uid_${request.auth.uid}`],
        { maxRequests: 10, windowMs: 10 * 60 * 1000 }
      );
      for (const item of rateWrites) {
        tx.set(item.ref, { timestamps: item.timestamps, updatedAt: FieldValue.serverTimestamp() });
      }
    });

    const snap = await db
      .collection('orders')
      .where('bookingCode', '==', normalizedCode)
      .limit(5)
      .get();

    const match = snap.docs
      .map((d) => d.data())
      .find((order) => String(order.customerPhone || '').replace(/\D/g, '').endsWith(phoneLast4));

    if (!match) {
      return { found: false };
    }

    return {
      found: true,
      ticket: {
        bookingCode: match.bookingCode,
        movieTitle: match.movieTitle || 'Фільм',
        sessionDate: match.sessionDate || '',
        sessionTime: match.sessionTime || '',
        seats: Array.isArray(match.seats) ? match.seats : [],
        totalAmount: Number(match.totalPrice) || 0,
      },
    };
  }
);
