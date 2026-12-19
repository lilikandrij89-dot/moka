import { Utensils } from 'lucide-react';
import { CONTACTS, MOKA_PHOTOS } from '../../shared/data';
import SiteFooter from '../../shared/components/SiteFooter';
import Logo from './Logo';

export default function Footer({ scrollToTop }) {
  return (
    <SiteFooter
      LogoComponent={Logo}
      brandName="MOKA Cinema"
      phoneDisplay={CONTACTS.cinemaPhoneDisplay}
      phoneHref={CONTACTS.cinemaPhoneHref}
      crossLinkTo="/restaurant"
      crossLinkLabel="Відвідати MOKA Restaurant"
      CrossLinkIcon={Utensils}
      mapPhoto={MOKA_PHOTOS.cinemaScreening}
      mapPhotoAlt="Розташування кінотеатру MOKA Cinema у Маршинцях"
      seoText="Шукаєте кінотеатр у Маршинцях чи бажаєте забронювати квитки в кіно поруч із містом Новоселиця (Чернівецька область)? MOKA Cinema пропонує найкращі прем'єри, комфортний зал на 30 крісел та преміальний сервіс."
      scrollToTop={scrollToTop}
    />
  );
}
