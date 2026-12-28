import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

export default function SiteNavbar({
  LogoComponent,
  navItems,
  ctaLabel,
  mobileCtaLabel,
  activeMode, // 'restaurant' | 'cinema'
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
      className={`fixed w-full z-40 top-0 transition-[background-color,padding,box-shadow] duration-200 hw-accel ${
        isScrolled
          ? 'bg-[#DFDACF]/95 backdrop-blur-md border-b border-[#232521]/10 py-1.5 md:py-2 shadow-sm'
          : 'bg-[#DFDACF]/80 md:bg-transparent backdrop-blur-sm md:backdrop-blur-none py-2 md:py-3.5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 md:h-20 flex justify-between items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <LogoComponent onClick={scrollToTop} />

          {/* Компактний перемикач Ресторан | Кіно на десктопі */}
          {activeMode && (
            <div
              className="hidden sm:inline-flex items-center p-0.5 rounded-full bg-white/90 border border-[#232521]/12 shadow-xs"
              aria-label="Перемкнути розділ комплексу"
            >
              <Link
                to="/restaurant"
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-colors ${
                  activeMode === 'restaurant'
                    ? 'bg-[#232521] text-[#DFDACF]'
                    : 'text-[#232521]/70 hover:text-[#232521]'
                }`}
              >
                Ресторан
              </Link>
              <Link
                to="/cinema"
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-colors ${
                  activeMode === 'cinema'
                    ? 'bg-[#232521] text-[#DFDACF]'
                    : 'text-[#232521]/70 hover:text-[#232521]'
                }`}
              >
                Кіно
              </Link>
            </div>
          )}
        </div>

        <div
          className={`${desktopFlex} items-center gap-5 lg:gap-8 bg-white/88 px-5 lg:px-7 py-1 rounded-full shadow-sm border border-white`}
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={(e) => scrollToSection(e, item.id)}
              className={`group cursor-pointer min-h-[44px] inline-flex items-center text-xs lg:text-sm uppercase tracking-wider font-extrabold transition-colors relative whitespace-nowrap ${
                activeSection === item.id
                  ? 'text-[#A34A28]'
                  : 'text-[#232521]/75 hover:text-[#232521]'
              }`}
            >
              {item.label}
              <span
                className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#A34A28] rounded-full transition-[opacity,transform] duration-200 ${
                  activeSection === item.id
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-0 group-hover:opacity-100 group-hover:scale-100'
                }`}
              />
            </button>
          ))}
        </div>

        <div className={`${desktopBlock} shrink-0 text-right`}>
          <button
            type="button"
            onClick={onCtaClick}
            className={`tactile cursor-pointer min-h-[44px] font-extrabold text-xs uppercase tracking-wider bg-[#A34A28] text-white px-5 py-2.5 rounded-full hover:bg-[#8A3B1E] shadow-md ${
              showCta === false ? 'opacity-95' : 'opacity-100'
            }`}
          >
            {ctaLabel}
          </button>
        </div>

        <button
          type="button"
          aria-label={isMenuOpen ? 'Закрити меню' : 'Відкрити меню'}
          aria-expanded={isMenuOpen}
          className={`${mobileOnly} tactile cursor-pointer min-h-[44px] px-3.5 py-2 inline-flex items-center gap-2 text-[#232521] bg-white/95 shadow-sm rounded-full border border-[#232521]/10 text-xs font-extrabold uppercase tracking-wider`}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? (
            <>
              <X size={18} /> Закрити
            </>
          ) : (
            <>
              <Menu size={18} /> Меню
            </>
          )}
        </button>
      </div>

      {isMenuOpen && (
        <div
          className={`${mobileOnly} absolute top-full left-0 w-full z-50 bg-[#DFDACF] border-b border-[#232521]/20 px-4 pt-3 pb-5 flex flex-col gap-1.5 shadow-2xl rounded-b-[1.75rem]`}
          style={{ backgroundColor: '#DFDACF' }}
        >
          {activeMode && (
            <div className="grid grid-cols-2 gap-1.5 p-1 mb-2 rounded-2xl bg-white/90 border border-[#232521]/10">
              <Link
                to="/restaurant"
                onClick={() => setIsMenuOpen(false)}
                className={`min-h-[40px] rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center transition-colors ${
                  activeMode === 'restaurant'
                    ? 'bg-[#232521] text-[#DFDACF]'
                    : 'text-[#232521]/75'
                }`}
              >
                Ресторан
              </Link>
              <Link
                to="/cinema"
                onClick={() => setIsMenuOpen(false)}
                className={`min-h-[40px] rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center transition-colors ${
                  activeMode === 'cinema'
                    ? 'bg-[#232521] text-[#DFDACF]'
                    : 'text-[#232521]/75'
                }`}
              >
                Кіно
              </Link>
            </div>
          )}

          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={(e) => scrollToSection(e, item.id)}
              className={`tactile text-left cursor-pointer min-h-[44px] px-4 rounded-xl text-sm uppercase tracking-wider font-extrabold flex items-center ${
                activeSection === item.id
                  ? 'bg-white text-[#A34A28]'
                  : 'text-[#232521] active:bg-white/60'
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
            className="tactile mt-2 min-h-[48px] bg-[#A34A28] text-white py-3.5 rounded-2xl font-extrabold uppercase tracking-wider text-sm shadow-md cursor-pointer"
          >
            {mobileCtaLabel}
          </button>
        </div>
      )}
    </nav>
  );
}
