import { Menu, X } from 'lucide-react';

export default function SiteNavbar({
  LogoComponent,
  navItems,
  ctaLabel,
  mobileCtaLabel,
  desktopBreakpoint = 'lg',
  isScrolled,
  showCta,
  activeSection,
  isMenuOpen,
  setIsMenuOpen,
  scrollToSection,
  onCtaClick,
  scrollToTop,
}) {
  const desktopFlex = desktopBreakpoint === 'md' ? 'hidden md:flex' : 'hidden lg:flex';
  const desktopBlock = desktopBreakpoint === 'md' ? 'hidden md:block' : 'hidden lg:block';
  const mobileOnly = desktopBreakpoint === 'md' ? 'md:hidden' : 'lg:hidden';

  return (
    <nav
      className={`fixed w-full z-40 top-0 transition-[background-color,padding,box-shadow] duration-300 hw-accel ${
        isScrolled
          ? 'bg-[#DFDACF]/95 backdrop-blur-md border-b border-[#232521]/10 py-2 shadow-sm'
          : 'bg-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex justify-between items-center">
        <div className="flex items-center gap-12 hover:scale-105 transition-transform">
          <LogoComponent onClick={scrollToTop} />
        </div>

        <div
          className={`${desktopFlex} items-center gap-8 lg:gap-12 bg-white/85 px-8 py-3 rounded-full shadow-sm border border-white`}
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={(e) => scrollToSection(e, item.id)}
              className={`group cursor-pointer text-sm uppercase tracking-widest font-bold transition-colors relative ${
                activeSection === item.id
                  ? 'text-[#A34A28]'
                  : 'text-[#232521]/75 hover:text-[#232521]'
              }`}
            >
              {item.label}
              <span
                className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#A34A28] rounded-full transition-[opacity,transform] duration-200 ${
                  activeSection === item.id
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-0 group-hover:opacity-100 group-hover:scale-100'
                }`}
              />
            </button>
          ))}
        </div>

        <div className={`${desktopBlock} w-40 text-right`}>
          <button
            type="button"
            onClick={onCtaClick}
            className={`transition-[opacity,transform,background-color] duration-300 cursor-pointer font-bold text-xs uppercase tracking-widest bg-[#A34A28] text-white px-6 py-3 rounded-full hover:bg-[#8f3c2a] active:scale-[0.96] shadow-md ${
              showCta
                ? 'opacity-100 translate-x-0'
                : 'opacity-0 translate-x-10 pointer-events-none'
            }`}
          >
            {ctaLabel}
          </button>
        </div>

        <button
          type="button"
          aria-label={isMenuOpen ? 'Закрити меню' : 'Відкрити меню'}
          aria-expanded={isMenuOpen}
          className={`${mobileOnly} cursor-pointer text-[#232521] p-2.5 bg-white/90 shadow-sm rounded-full border border-white`}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {isMenuOpen && (
        <div
          className={`${mobileOnly} absolute top-full left-0 w-full bg-[#DFDACF] border-b border-[#232521]/10 p-6 flex flex-col gap-5 shadow-2xl rounded-b-[2rem] animate-fade-in-up hw-accel`}
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={(e) => scrollToSection(e, item.id)}
              className={`text-left cursor-pointer text-sm uppercase tracking-widest font-bold ${
                activeSection === item.id ? 'text-[#A34A28]' : 'text-[#232521]'
              }`}
            >
              {item.mobileLabel || item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen(false);
              onCtaClick();
            }}
            className="mt-2 bg-[#A34A28] text-white py-4 rounded-2xl font-bold uppercase tracking-widest text-sm shadow-md cursor-pointer active:scale-[0.96] transition-transform"
          >
            {mobileCtaLabel}
          </button>
        </div>
      )}
    </nav>
  );
}
