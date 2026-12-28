import SiteNavbar from '../../shared/components/SiteNavbar';
import Logo from './Logo';

const CINEMA_NAV_ITEMS = [
  { id: 'about', label: 'Головна' },
  { id: 'afisha', label: 'Афіша' },
  { id: 'gallery', label: 'Галерея' },
  { id: 'contacts', label: 'Контакти' },
];

export default function Navbar({
  isScrolled,
  showCta,
  activeSection,
  isMenuOpen,
  setIsMenuOpen,
  scrollToSection,
  openBookingSelection,
  scrollToTop,
}) {
  return (
    <SiteNavbar
      LogoComponent={Logo}
      navItems={CINEMA_NAV_ITEMS}
      ctaLabel="Забронювати"
      mobileCtaLabel="Забронювати квитки"
      activeMode="cinema"
      desktopBreakpoint="md"
      isScrolled={isScrolled}
      showCta={showCta}
      activeSection={activeSection}
      isMenuOpen={isMenuOpen}
      setIsMenuOpen={setIsMenuOpen}
      scrollToSection={scrollToSection}
      onCtaClick={openBookingSelection}
      scrollToTop={scrollToTop}
    />
  );
}
