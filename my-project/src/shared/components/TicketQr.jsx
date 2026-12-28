import { useEffect, useState } from 'react';

/**
 * Локальный QR-код (без внешних сервисов — работает офлайн и в PWA).
 * Генерирует data-URL только на шаге готового билета.
 */
export default function TicketQr({ value, size = 92, className = '' }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    const payload = String(value || '').trim();
    if (!payload) return undefined;
    let active = true;

    (async () => {
      try {
        const QRCode = await import('qrcode');
        const url = await QRCode.toDataURL(payload, {
          width: size * 2,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: {
            dark: '#232521',
            light: '#FFFFFF',
          },
        });
        if (active) setDataUrl(url);
      } catch {
        // Если QR не сгенерировался — текстовый код MK-XXXX всё равно крупно показан рядом
      }
    })();

    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) return null;

  return (
    <div
      className={`bg-white p-1.5 rounded-xl shrink-0 shadow-sm ${className}`}
      title={`QR-код броні ${value}`}
    >
      <img
        src={dataUrl}
        alt={`QR-код бронювання ${value}`}
        width={size}
        height={size}
        className="block rounded-md"
        style={{ width: size, height: size }}
      />
    </div>
  );
}
