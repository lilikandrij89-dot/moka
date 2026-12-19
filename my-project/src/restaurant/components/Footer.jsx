import { Film } from 'lucide-react';
import { CONTACTS, MOKA_PHOTOS } from '../../shared/data';
import SiteFooter from '../../shared/components/SiteFooter';
import Logo from './Logo';

export default function Footer({ scrollToTop }) {
  return (
    <SiteFooter
      LogoComponent={Logo}
      brandName="MOKA Restaurant"
      phoneDisplay={CONTACTS.restaurantPhoneDisplay}
      phoneHref={CONTACTS.restaurantPhoneHref}
      crossLinkTo="/cinema"
      crossLinkLabel="Відвідати MOKA Cinema"
      CrossLinkIcon={Film}
      mapPhoto={MOKA_PHOTOS.hallWide}
      mapPhotoAlt="Розташування ресторану MOKA у Маршинцях"
      seoText="Шукаєте затишний ресторан у Маршинцях чи поруч із містом Новоселиця (Чернівецька область)? MOKA Restaurant пропонує смачні страви, стильну атмосферу та сучасну дитячу кімнату. Бронюйте столик онлайн для незабутнього відпочинку!"
      scrollToTop={scrollToTop}
    />
  );
}
