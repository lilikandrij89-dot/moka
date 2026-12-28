import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ExternalLink,
  Phone,
  RotateCcw,
  Search,
  Undo2,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCompactDate, formatSeatsList, formatUAH } from '../../shared/helpers';

// Короткий звуковий сигнал через Web Audio API (працює офлайн без зовнішніх файлів)
const playTone = (type) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (type === 'ok') {
      osc.frequency.value = 880;
      gain.gain.value = 0.14;
    } else if (type === 'warn') {
      osc.frequency.value = 440;
      gain.gain.value = 0.16;
    } else {
      osc.frequency.value = 220;
      gain.gain.value = 0.18;
    }
    osc.start();
    osc.stop(ctx.currentTime + (type === 'ok' ? 0.14 : 0.24));
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(type === 'ok' ? 80 : [100, 60, 100]);
    }
  } catch {
    // ignore audio block
  }
};

const normalizeCode = (raw) => {
  const cleaned = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned) return '';
  if (/^\d{4}$/.test(cleaned)) return `MK-${cleaned}`;
  return cleaned;
};

const formatCheckInTime = (ts) => {
  if (!ts) return '';
  const d = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
};

export default function ScannerTab({ orders, onCheckInOrder, standalone = false }) {
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [scanResult, setScanResult] = useState(null); // { status: 'found'|'already'|'not_found', code, order? }
  const [isUpdating, setIsUpdating] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const lastScannedRef = useRef({ code: '', at: 0 });
  const ordersRef = useRef(orders);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const checkedInTodayCount = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return orders.filter((o) => {
      if (!o.checkedIn || !o.checkedInAt) return false;
      const d = typeof o.checkedInAt?.toDate === 'function' ? o.checkedInAt.toDate() : new Date(o.checkedInAt);
      return d >= startOfToday;
    }).length;
  }, [orders]);

  const lookupCode = useCallback((rawValue) => {
    const code = normalizeCode(rawValue);
    if (!code) return;
    const match = ordersRef.current.find(
      (o) => normalizeCode(o.bookingCode) === code
    );
    if (!match) {
      playTone('err');
      setScanResult({ status: 'not_found', code });
      return;
    }
    if (match.checkedIn) {
      playTone('warn');
      setScanResult({ status: 'already', code, order: match });
      return;
    }
    playTone('ok');
    setScanResult({ status: 'found', code, order: match });
  }, []);

  // Тримаємо результат синхронізованим із live-оновленням замовлення
  const liveOrder = useMemo(() => {
    if (!scanResult?.order?.id) return null;
    return orders.find((o) => o.id === scanResult.order.id) || scanResult.order;
  }, [orders, scanResult]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError('');
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraError('Цей браузер не підтримує камеру. Використовуйте ручний ввід коду MK-XXXX нижче.');
      return;
    }
    try {
      const jsQR = (await import('jsqr')).default;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOn(true);

      requestAnimationFrame(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        video.play().catch(() => {});

        const tick = () => {
          if (!streamRef.current) return;
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (v && canvas && v.readyState === v.HAVE_ENOUGH_DATA) {
            const w = v.videoWidth;
            const h = v.videoHeight;
            if (w > 0 && h > 0) {
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, w, h);
                const imageData = ctx.getImageData(0, 0, w, h);
                const decoded = jsQR(imageData.data, w, h, { inversionAttempts: 'dontInvert' });
                if (decoded?.data) {
                  const now = Date.now();
                  const code = normalizeCode(decoded.data);
                  if (
                    code &&
                    (code !== lastScannedRef.current.code || now - lastScannedRef.current.at > 2500)
                  ) {
                    lastScannedRef.current = { code, at: now };
                    lookupCode(code);
                  }
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      });
    } catch (err) {
      console.error('Camera start error:', err);
      setCameraError('Немає доступу до камери. Дозвольте камеру в налаштуваннях браузера або введіть код вручну.');
      stopCamera();
    }
  }, [lookupCode, stopCamera]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    lookupCode(manualInput);
  };

  const handleCheckIn = async (checkedIn) => {
    if (!liveOrder) return;
    setIsUpdating(true);
    const ok = await onCheckInOrder(liveOrder.id, checkedIn);
    setIsUpdating(false);
    if (ok) {
      if (checkedIn) {
        playTone('ok');
        toast.success(`Квиток ${liveOrder.bookingCode} відмічено як пройдений`);
        setScanResult({ status: 'already', code: liveOrder.bookingCode, order: { ...liveOrder, checkedIn: true } });
      } else {
        toast.success('Відмітку проходу скасовано');
        setScanResult({ status: 'found', code: liveOrder.bookingCode, order: { ...liveOrder, checkedIn: false } });
      }
    }
  };

  const resetResult = () => {
    setScanResult(null);
    setManualInput('');
    lastScannedRef.current = { code: '', at: 0 };
  };

  const isAlreadyChecked = liveOrder?.checkedIn;

  return (
    <div className={`space-y-4 ${standalone ? 'max-w-lg mx-auto' : 'max-w-3xl mx-auto'}`}>
      {/* Верхняя статистика и ссылка на мобильный экран */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#232521]/8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#232521]">
            Сканер квитків MOKA Cinema
          </h2>
          <p className="text-xs text-[#5B5650] tabular-nums mt-0.5">
            Сьогодні пройшли: <strong className="text-emerald-700">{checkedInTodayCount}</strong> гостей
          </p>
        </div>

        {!standalone && (
          <a
            href="/scan"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F6F2EB] text-[#232521] hover:bg-[#EAE5DC] text-xs font-semibold transition-colors"
          >
            Режим для телефону <ExternalLink size={13} />
          </a>
        )}
      </div>

      {/* Блок камеры */}
      <div className="bg-[#232521] rounded-3xl overflow-hidden shadow-lg border border-[#232521]/10">
        <div className="relative aspect-[4/3] sm:aspect-video w-full bg-[#181917] flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`w-full h-full object-cover ${isCameraOn ? 'block' : 'hidden'}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {isCameraOn ? (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-52 h-52 sm:w-60 sm:h-60 rounded-3xl border-2 border-[#D97952] shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]" />
              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#232521]/85 text-[#DFDACF] text-xs font-bold whitespace-nowrap">
                Наведіть камеру на QR-код квитка
              </span>
            </div>
          ) : (
            <div className="p-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-[#DFDACF]/10 text-[#D97952] flex items-center justify-center mx-auto">
                <Camera size={30} />
              </div>
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-bold text-white">
                  Камера вимкнена
                </p>
                <p className="text-xs text-[#DFDACF]/75 max-w-xs mx-auto leading-relaxed">
                  Натисніть кнопку нижче, щоб увімкнути задню камеру телефону й миттєво перевіряти QR-квитки.
                </p>
              </div>
              <button
                type="button"
                onClick={startCamera}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#A34A28] hover:bg-[#8A3B1E] text-white text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-md transition-colors"
              >
                <Camera size={17} /> Увімкнути камеру
              </button>
            </div>
          )}
        </div>

        {isCameraOn && (
          <div className="p-3 flex justify-center bg-[#232521]">
            <button
              type="button"
              onClick={stopCamera}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#DFDACF]/12 hover:bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <CameraOff size={15} /> Зупинити камеру
            </button>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold leading-relaxed">
          {cameraError}
        </div>
      )}

      {/* Ручной ввод кода брони (если экран гостя треснут или без камеры) */}
      <form
        onSubmit={handleManualSubmit}
        className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#232521]/8 flex gap-2"
      >
        <div className="relative flex-1 min-w-0">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B5650]" />
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value.toUpperCase())}
            placeholder="Код MK-4821 або 4821"
            className="w-full min-h-[48px] pl-10 pr-3 rounded-xl bg-[#F6F2EB] border border-transparent focus:border-[#A34A28] text-base font-bold uppercase tracking-wider tabular-nums"
          />
        </div>
        <button
          type="submit"
          className="min-h-[48px] px-5 rounded-xl bg-[#232521] hover:bg-[#A34A28] text-[#DFDACF] hover:text-white text-sm font-extrabold cursor-pointer transition-colors shrink-0"
        >
          Перевірити
        </button>
      </form>

      {/* Результат проверки */}
      {scanResult && (
        <div
          className={`rounded-3xl p-5 sm:p-6 border-2 shadow-sm space-y-4 ${
            scanResult.status === 'not_found'
              ? 'bg-red-50 border-red-300'
              : isAlreadyChecked
                ? 'bg-amber-50 border-amber-300'
                : 'bg-emerald-50 border-emerald-400'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {scanResult.status === 'not_found' ? (
                <XCircle size={32} className="text-red-600 shrink-0" />
              ) : isAlreadyChecked ? (
                <AlertTriangle size={32} className="text-amber-600 shrink-0" />
              ) : (
                <CheckCircle2 size={32} className="text-emerald-600 shrink-0" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-xs font-extrabold uppercase tracking-wider ${
                    scanResult.status === 'not_found'
                      ? 'text-red-700'
                      : isAlreadyChecked
                        ? 'text-amber-800'
                        : 'text-emerald-800'
                  }`}
                >
                  {scanResult.status === 'not_found'
                    ? 'Квиток не знайдено'
                    : isAlreadyChecked
                      ? `Вже використано${liveOrder?.checkedInAt ? ` о ${formatCheckInTime(liveOrder.checkedInAt)}` : ''}`
                      : 'Дійсний квиток'}
                </p>
                <p className="text-2xl font-extrabold text-[#232521] tracking-wider tabular-nums">
                  {scanResult.code}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetResult}
              aria-label="Сканувати наступний"
              className="min-h-[40px] px-3 rounded-xl bg-white/80 hover:bg-white border border-[#232521]/10 text-[#232521] text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RotateCcw size={13} /> Новий
            </button>
          </div>

          {liveOrder ? (
            <>
              <div className="bg-white rounded-2xl p-4 space-y-2 text-sm border border-[#232521]/8">
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B5650]">Фільм</span>
                  <strong className="text-[#232521] text-right">{liveOrder.movieTitle}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B5650]">Сеанс</span>
                  <strong className="text-[#232521] tabular-nums text-right">
                    {formatCompactDate(liveOrder.sessionDate)} · {liveOrder.sessionTime}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B5650]">Місця</span>
                  <strong className="text-[#232521] text-right tabular-nums">
                    {formatSeatsList(liveOrder.seats)}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B5650]">Гість</span>
                  <span className="text-right font-semibold text-[#232521]">
                    {liveOrder.customerName}
                    {liveOrder.customerPhone && liveOrder.customerPhone !== '-' && (
                      <a
                        href={`tel:${liveOrder.customerPhone}`}
                        className="ml-2 inline-flex items-center gap-1 text-[#A34A28] underline tabular-nums"
                      >
                        <Phone size={12} /> {liveOrder.customerPhone}
                      </a>
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-[#232521]/10">
                  <span className="text-[#5B5650]">
                    {liveOrder.source === 'cashier_sale' ? 'Оплачено на касі' : 'До сплати на касі'}
                  </span>
                  <span className="text-xl font-extrabold text-[#A34A28] tabular-nums">
                    {formatUAH(liveOrder.totalPrice)}
                  </span>
                </div>
              </div>

              {isAlreadyChecked ? (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleCheckIn(false)}
                  className="w-full min-h-[46px] rounded-xl bg-white border border-amber-400 text-amber-900 hover:bg-amber-100 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Undo2 size={15} /> Скасувати відмітку проходу
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleCheckIn(true)}
                  className="w-full min-h-[52px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
                >
                  <CheckCircle2 size={19} /> Відмітити вхід (Пропустити)
                </button>
              )}
            </>
          ) : (
            <p className="text-xs text-red-800 leading-relaxed">
              Перевірте код у списку «Замовлення» або введіть цифри ще раз (наприклад, <strong>4821</strong>).
            </p>
          )}
        </div>
      )}
    </div>
  );
}
