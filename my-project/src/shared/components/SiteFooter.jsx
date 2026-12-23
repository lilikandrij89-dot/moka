import { Link } from 'react-router-dom';
import { Camera, Clock, MapPin, Navigation } from 'lucide-react';
import { CONTACTS } from '../data';

export default function SiteFooter({
  LogoComponent,
  brandName,
  phoneDisplay,
  phoneHref,
  crossLinkTo,
  crossLinkLabel,
  CrossLinkIcon,
  mapPhoto,
  mapPhotoAlt,
  seoText,
  scrollToTop,
}) {
  return (
    <footer
      id="contacts"
      className="pt-10 md:pt-24 mt-auto border-t border-[#232521]/10 bg-white/45 rounded-t-[2rem] md:rounded-t-[3.5rem] relative z-10"
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-6">
        <div className="bg-white p-4 sm:p-8 md:p-14 rounded-[1.75rem] md:rounded-[3rem] shadow-lg border border-[#232521]/8 mb-6 md:mb-12 flex flex-col items-center text-center">
          <h2 className="text-3xl sm:text-5xl text-[#232521] font-handwritten mb-4 sm:mb-8">
            Чекаємо на вас
          </h2>

          <address className="not-italic flex flex-col gap-3 sm:gap-5 text-xs sm:text-lg text-[#232521] font-medium items-center w-full">
            <div className="flex flex-col items-center gap-1 w-full bg-[#DFDACF]/45 p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl">
              <div className="inline-flex items-center gap-1.5 text-[#A34A28] font-extrabold text-[11px] sm:text-xs uppercase tracking-wider tabular-nums mb-0.5">
                <Clock size={13} /> Щодня {CONTACTS.hours}
              </div>
              <p className="font-bold text-sm sm:text-lg text-balance inline-flex items-center justify-center gap-1.5">
                <MapPin size={16} className="text-[#A34A28] shrink-0" />
                <span>{CONTACTS.addressLine1}</span>
              </p>
              <p className="text-[11px] sm:text-sm text-[#232521]/72 font-bold uppercase tracking-wider">
                {CONTACTS.addressLine2}
              </p>
            </div>

            <a
              href={phoneHref}
              className="tactile min-h-[44px] inline-flex items-center px-3 hover:text-[#A34A28] font-extrabold text-2xl sm:text-4xl tabular-nums"
            >
              {phoneDisplay}
            </a>

            <div className="w-full border-t border-[#232521]/10 pt-3.5 sm:pt-7 flex flex-col items-center gap-2.5 sm:gap-4">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-center gap-2 sm:gap-4 w-full">
                <a
                  href={CONTACTS.instagramRest}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#232521] text-white px-3 sm:px-5 py-2.5 rounded-full shadow-md md:hover:bg-[#A34A28] font-bold text-xs sm:text-sm cursor-pointer"
                >
                  <Camera size={15} className="shrink-0" /> @moka.rest
                </a>
                <a
                  href={CONTACTS.instagramCinema}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#232521] text-white px-3 sm:px-5 py-2.5 rounded-full shadow-md md:hover:bg-[#A34A28] font-bold text-xs sm:text-sm cursor-pointer"
                >
                  <Camera size={15} className="shrink-0" /> @moka.cinema
                </a>
              </div>

              <Link
                to={crossLinkTo}
                className="tactile w-full sm:w-auto sm:min-w-[260px] min-h-[44px] flex items-center justify-center gap-2 border-2 border-[#A34A28] text-[#A34A28] hover:bg-[#A34A28] hover:text-white px-5 py-2 rounded-full shadow-sm font-extrabold text-xs sm:text-sm uppercase tracking-wider cursor-pointer"
              >
                <CrossLinkIcon size={15} /> {crossLinkLabel}
              </Link>
            </div>

            <div className="w-full mt-2 sm:mt-5 rounded-[1.5rem] sm:rounded-[1.75rem] overflow-hidden shadow-inner border border-[#232521]/10 h-36 sm:h-64 md:h-72 relative z-10 group">
              <img
                src={mapPhoto}
                alt={mapPhotoAlt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 md:group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[#232521]/64 flex flex-col items-center justify-center p-3.5 sm:p-6 text-white gap-2.5 sm:gap-3.5">
                <p className="font-handwritten text-2xl sm:text-4xl text-[#DFDACF] text-balance leading-none">
                  ТРЦ «Mary-Gio», с. Маршинці
                </p>
                <a
                  href={CONTACTS.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile min-h-[44px] inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-2 rounded-full bg-[#A34A28] text-white font-extrabold text-xs sm:text-sm tracking-wide shadow-lg hover:bg-[#8A3B1E]"
                >
                  <Navigation size={14} className="shrink-0" />
                  <span>Маршрут у Google Maps</span>
                </a>
              </div>
            </div>

            <div className="mt-2 sm:mt-4 text-[11px] sm:text-xs text-[#232521]/72 leading-snug sm:leading-relaxed max-w-2xl mx-auto font-medium px-1 sm:px-4">
              {seoText}
            </div>
          </address>
        </div>
      </div>

      {/* Контрастний копірайт (pb-32 та px-16 на мобільному залишають місце під липку панель і кнопку «Вгору») */}
      <div className="bg-[#232521] pt-10 pb-32 md:py-14 flex flex-col items-center rounded-t-[2.25rem] md:rounded-t-[3.5rem]">
        <div className="mb-5">
          <LogoComponent dark onClick={scrollToTop} />
        </div>
        <div className="flex flex-col items-center gap-2 text-center px-16 sm:px-6">
          <p className="text-[#DFDACF]/80 text-xs uppercase tracking-widest font-bold leading-relaxed">
            © {new Date().getFullYear()} {brandName}. Всі права захищено.
          </p>
        </div>
      </div>
    </footer>
  );
}
