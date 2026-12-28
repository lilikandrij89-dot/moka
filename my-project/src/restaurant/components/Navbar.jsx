import SiteNavbar from '../../shared/components/SiteNavbar';
import Logo from './Logo';

const RESTAURANT_NAV_ITEMS = [
  { id: 'about', label: 'Головна' },
  { id: 'menu', label: 'Меню' },
  { id: 'kids', label: 'Дітям', mobileLabel: 'Дитяча кімната' },
  { id: 'atmosphere', label: 'Атмосфера' },
  { id: 'contacts', label: 'Контакти' },
];

export default function Navbar({
  isScrolled,
  showCta,
  activeSection,
  isMenuOpen,
  setIsMenuOpen,
  scrollToSection,
  openBooking,
  scrollToTop,
}) {
  return (
    <SiteNavbar
      LogoComponent={Logo}
      navItems={RESTAURANT_NAV_ITEMS}
      ctaLabel="Бронювати"
      mobileCtaLabel="Бронювати стіл"
      activeMode="restaurant"
      desktopBreakpoint="lg"
      isScrolled={isScrolled}
      showCta={showCta}
      activeSection={activeSection}
      isMenuOpen={isMenuOpen}
      setIsMenuOpen={setIsMenuOpen}
      scrollToSection={scrollToSection}
      onCtaClick={openBooking}
      scrollToTop={scrollToTop}
    />
  );
}
