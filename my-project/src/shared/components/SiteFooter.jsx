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
      className="pt-24 mt-auto border-t border-white/50 bg-white/50 rounded-t-[3rem] md:rounded-t-[4rem] relative z-10"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="bg-white p-8 md:p-16 rounded-[2.5rem] md:rounded-[3rem] shadow-xl border border-gray-100 mb-12 flex flex-col items-center text-center">
          <h2 className="text-5xl text-[#232521] font-handwritten mb-8 drop-shadow-sm">
            Чекаємо на вас
          </h2>

          <address className="not-italic flex flex-col gap-4 sm:gap-6 text-base sm:text-lg text-[#232521] font-medium items-center w-full">
            <div className="flex flex-col items-center gap-1 sm:gap-2 w-full bg-[#DFDACF]/35 p-5 sm:p-6 rounded-2xl sm:rounded-3xl">
              <MapPin size={24} className="text-[#A34A28] mb-1 sm:mb-2" />
              <p>{CONTACTS.addressLine1}</p>
              <p className="text-xs sm:text-sm text-[#232521]/75 font-bold uppercase tracking-widest">
                {CONTACTS.addressLine2}
              </p>
            </div>

            <a
              href={phoneHref}
              className="hover:text-[#A34A28] transition-colors font-black text-3xl sm:text-4xl my-2 drop-shadow-sm tabular-nums"
            >
              {phoneDisplay}
            </a>

            <p className="mt-2 flex items-center gap-2 text-xs sm:text-sm uppercase tracking-widest font-black text-[#A34A28] bg-[#A34A28]/10 px-5 sm:px-6 py-2.5 rounded-full tabular-nums">
              <Clock size={16} /> Графік: {CONTACTS.hours}
            </p>

            <div className="mt-4 sm:mt-6 w-full border-t border-gray-100 pt-6 sm:pt-10">
              <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
                <a
                  href={CONTACTS.instagramRest}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-[#232521] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-full shadow-md md:hover:bg-[#A34A28] md:hover:-translate-y-1 transition-[background-color,transform] duration-200 font-bold text-xs sm:text-base cursor-pointer"
                >
                  <Camera size={18} /> @moka.rest
                </a>
                <a
                  href={CONTACTS.instagramCinema}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-[#232521] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-full shadow-md md:hover:bg-[#A34A28] md:hover:-translate-y-1 transition-[background-color,transform] duration-200 font-bold text-xs sm:text-base cursor-pointer"
                >
                  <Camera size={18} /> @moka.cinema
                </a>
              </div>
            </div>

            <div className="mt-4 w-full max-w-sm">
              <Link
                to={crossLinkTo}
                className="w-full flex items-center justify-center gap-2 border-2 border-[#A34A28] text-[#A34A28] hover:bg-[#A34A28] hover:text-white px-6 py-3 rounded-full shadow-sm transition-colors font-bold text-xs sm:text-sm uppercase tracking-widest cursor-pointer"
              >
                <CrossLinkIcon size={16} /> {crossLinkLabel}
              </Link>
            </div>

            <div className="w-full mt-8 rounded-[2rem] overflow-hidden shadow-inner border border-gray-100 h-64 sm:h-72 relative z-10 group">
              <img
                src={mapPhoto}
                alt={mapPhotoAlt}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[#232521]/60 flex flex-col items-center justify-center p-6 text-white gap-4">
                <p className="font-handwritten text-3xl sm:text-4xl text-[#DFDACF]">
                  ТРЦ «Mary-Gio», с. Маршинці
                </p>
                <a
                  href={CONTACTS.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#A34A28] text-white font-bold text-xs sm:text-sm uppercase tracking-widest shadow-lg hover:bg-[#8f3c2a] active:scale-[0.96] transition-[background-color,transform]"
                >
                  <Navigation size={16} /> Прокласти маршрут у Google Maps
                </a>
              </div>
            </div>

            <div className="mt-8 text-xs text-[#232521]/75 leading-relaxed max-w-2xl mx-auto font-medium px-4">
              {seoText}
            </div>
          </address>
        </div>
      </div>

      {/* Контрастний копірайт (7.12:1 WCAG AA) */}
      <div className="bg-[#232521] py-12 sm:py-16 flex flex-col items-center rounded-t-[3rem] md:rounded-t-[4rem]">
        <div className="mb-6">
          <LogoComponent dark onClick={scrollToTop} />
        </div>
        <div className="flex flex-col items-center gap-2 text-center px-4">
          <p className="text-[#DFDACF]/80 text-xs uppercase tracking-widest font-bold">
            © {new Date().getFullYear()} {brandName}. Всі права захищено.
          </p>
        </div>
      </div>
    </footer>
  );
}
