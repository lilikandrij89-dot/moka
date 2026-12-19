import { Link } from 'react-router-dom';
import logoLight from '../../assets/logo.png';
import logoDark from '../../assets/logo1.webp';

export default function Logo({ dark = false, to = '/', onClick }) {
  const img = (
    <img
      src={dark ? logoDark : logoLight}
      alt="MOKA Cinema"
      className="h-11 sm:h-12 w-auto object-contain select-none"
    />
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="MOKA Cinema — на початок сторінки"
        className="cursor-pointer transition-opacity hover:opacity-85"
      >
        {img}
      </button>
    );
  }

  return (
    <Link
      to={to}
      aria-label="MOKA — головна сторінка комплексу"
      className="transition-opacity hover:opacity-85"
    >
      {img}
    </Link>
  );
}
