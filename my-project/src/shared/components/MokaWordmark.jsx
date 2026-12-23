/**
 * Чистий графічний логотип-вордмарк MOKA (без підписів restaurant / cinema)
 * для вбудовування в заголовки з наслідуванням кольору через currentColor.
 */
export default function MokaWordmark({ className = '' }) {
  return (
    <span className={`inline-flex items-baseline align-baseline ${className}`}>
      <span className="sr-only">MOKA</span>
      <svg
        viewBox="0 0 218 58"
        fill="none"
        aria-hidden="true"
        className="h-[0.86em] w-auto inline-block translate-y-[0.06em]"
      >
        {/* M — з фірмовою архітектурною засічкою лівої стійки як у лого MOKA */}
        <path
          d="M5 50L11 33L7 10H16.5L29 33.5L41.5 10H51L55 50H46L43.2 21.5L31.4 43H26.6L14.8 21.5L13 33.5L9.5 50H5Z"
          fill="currentColor"
        />
        {/* O — широке геометричне кільце */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M90 9C76.2 9 66 17.8 66 30C66 42.2 76.2 51 90 51C103.8 51 114 42.2 114 30C114 17.8 103.8 9 90 9ZM90 17.5C81.2 17.5 75.2 22.8 75.2 30C75.2 37.2 81.2 42.5 90 42.5C98.8 42.5 104.8 37.2 104.8 30C104.8 22.8 98.8 17.5 90 17.5Z"
          fill="currentColor"
        />
        {/* K — гостра сучасна діагональ */}
        <path
          d="M126 10H135.2V27.6L153.2 10H165L146.4 28.2L166.2 50H154.2L139.8 33.6L135.2 38V50H126V10Z"
          fill="currentColor"
        />
        {/* A — широка симетрична форма з легким розривом перекладини */}
        <path
          d="M170 50L188.2 10H197.8L216 50H206.2L202 40.4H184L179.8 50H170ZM187.4 32.5H198.6L193 19.6L187.4 32.5Z"
          fill="currentColor"
        />
        {/* Тонкий фірмовий штрих-акцент знизу */}
        <path
          d="M74 55.5H144"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.72"
        />
      </svg>
    </span>
  );
}
