import mokaWordmarkAccent from '../../assets/moka-wordmark-accent.webp';
import mokaWordmarkLight from '../../assets/moka-wordmark-light.webp';

/**
 * Чистий фірмовий логотип-вордмарк MOKA (без підписів restaurant / cinema)
 * у точному геометричному накресленні бренду MOKA.
 */
export default function MokaWordmark({ variant = 'responsive', className = '' }) {
  const imgBase = 'h-[0.74em] w-auto object-contain select-none translate-y-[0.04em]';

  return (
    <span className={`inline-flex items-baseline align-baseline ${className}`}>
      <span className="sr-only">MOKA</span>
      {variant === 'responsive' ? (
        <>
          <img
            src={mokaWordmarkLight}
            alt=""
            aria-hidden="true"
            width={720}
            height={153}
            className={`lg:hidden inline-block ${imgBase}`}
          />
          <img
            src={mokaWordmarkAccent}
            alt=""
            aria-hidden="true"
            width={720}
            height={153}
            className={`hidden lg:inline-block ${imgBase}`}
          />
        </>
      ) : (
        <img
          src={variant === 'light' ? mokaWordmarkLight : mokaWordmarkAccent}
          alt=""
          aria-hidden="true"
          width={720}
          height={153}
          className={`inline-block ${imgBase}`}
        />
      )}
    </span>
  );
}
