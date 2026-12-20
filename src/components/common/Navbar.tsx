import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import {
  ShoppingBag,
  Heart,
  Menu,
  X,
  Home,
  Gift,
  BookOpen,
  Sparkles,
  Store,
  Truck,
  Phone,
} from 'lucide-react';
import { ActiveTab } from '../../types/index.ts';
import { OfficialLogoImage } from '../brand/Logo.tsx';

const LONG_EDITORIAL_TABS: ActiveTab[] = ['home', 'story', 'legal'];

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    cartCount,
    cartPulseKey,
    openCart,
    wishlistIds,
    openWishlist,
    businessConfig,
  } = useApp();
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const showReadingProgress = LONG_EDITORIAL_TABS.includes(activeTab);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          setIsScrolled(y > 24);
          if (showReadingProgress) {
            const docHeight =
              document.documentElement.scrollHeight - document.documentElement.clientHeight;
            setScrollProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
          } else {
            setScrollProgress(0);
          }
          ticking = false;
        });
        ticking = true;
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [showReadingProgress]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const desktopNavItems: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'shop', label: 'Shop', icon: Store },
    { id: 'customize', label: 'Custom Box', icon: Gift },
    { id: 'bulk', label: 'Bulk Orders', icon: Sparkles },
    { id: 'track', label: 'Track Order', icon: Truck },
    { id: 'story', label: 'Our Story', icon: BookOpen },
  ];

  const mobileDrawerItems: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    ...desktopNavItems,
    { id: 'contact', label: 'Contact & FAQ', icon: Phone },
  ];

  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const isHomeFlush = activeTab === 'home' && !isScrolled && !mobileMenuOpen;

  return (
    <header
      className={`sticky top-0 w-full z-[30] transition-colors duration-300 ${
        isHomeFlush ? 'bg-gradient-to-b from-[#0D0907]/85 via-[#0D0907]/45 to-transparent' : ''
      }`}
    >
      {/* Reading progress hairline — only on long editorial pages */}
      {showReadingProgress && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[2px] z-[35] pointer-events-none bg-transparent"
        >
          <div
            className="h-full bg-[#D4AF7A] origin-left transition-transform duration-100"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      )}

      {/* Fixed-height container so floating smoked-glass transition causes zero layout shift */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-[68px] sm:h-[76px] flex items-center">
        <div
          className={`w-full flex items-center justify-between gap-2 sm:gap-6 transition-[background-color,border-color,box-shadow,padding] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isScrolled
              ? 'smoked-glass rounded-2xl px-3 sm:px-5 h-14 sm:h-16 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.85)]'
              : isHomeFlush
                ? 'px-1 h-14 sm:h-16'
                : 'px-1 h-14 sm:h-16 border-b border-[rgba(215,189,150,0.14)] bg-[#0D0907]/92'
          }`}
        >
          {/* Official Brand Logo + Wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="group inline-flex items-center gap-2.5 sm:gap-3 min-h-[44px] shrink-0 cursor-pointer text-left touch-press"
            aria-label={`${businessConfig.brandName} Home`}
          >
            <OfficialLogoImage
              alt={`${businessConfig.brandName} logo`}
              priority
              animateEntrance
              className="h-9 sm:h-11 md:h-12 w-auto"
            />
            <span className="text-[19px] sm:text-[22px] lg:text-2xl leading-none tracking-tight font-serif-luxury font-semibold text-[#F5ECE2] group-hover:text-[#D4AF7A] transition-colors duration-200 whitespace-nowrap">
              {businessConfig.brandName}
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-5 lg:gap-7 text-[13px] font-medium"
          >
            {desktopNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center ${
                    isActive ? 'text-[#F5ECE2]' : 'text-[#B39F8D] hover:text-[#F5ECE2]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-indicator"
                      className="absolute bottom-1.5 left-0 right-0 h-[1.5px] bg-[#D4AF7A]"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.01 }
                          : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
                      }
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Actions: Saved + Bag + Mobile Menu */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openWishlist}
              className="relative inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 min-h-[44px] min-w-[44px] text-xs font-medium text-[#B39F8D] hover:text-[#F5ECE2] rounded-xl transition-colors duration-200 cursor-pointer touch-press"
              aria-label={`Saved chocolates (${wishlistIds.length})`}
              title="Saved chocolates"
            >
              <Heart
                className={`w-4 h-4 transition-colors duration-200 ${
                  wishlistIds.length > 0 ? 'fill-[#D4AF7A] text-[#D4AF7A]' : 'text-[#B39F8D]'
                }`}
              />
              <span className="hidden lg:inline">Saved</span>
              {wishlistIds.length > 0 && (
                <span className="text-[11px] font-medium text-[#D4AF7A] tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openCart}
              className="btn-gold relative inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[44px] text-xs font-semibold tracking-[0.08em] uppercase rounded-xl cursor-pointer whitespace-nowrap shrink-0"
              aria-label={`View bag (${cartCount} packs)`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden min-[360px]:inline">Bag</span>
              <motion.span
                key={`${cartPulseKey}-${cartCount}`}
                initial={prefersReducedMotion ? false : { scale: 0.82, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="px-1.5 py-0.5 text-[11px] font-bold bg-[#0D0907] text-[#F5ECE2] rounded-md tabular-nums min-w-[22px] text-center"
              >
                {cartCount}
              </motion.span>
            </button>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-[#F5ECE2] hover:text-[#D4AF7A] rounded-xl cursor-pointer transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Menu (secondary navigation lives cleanly here, no competing bottom bar) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="md:hidden fixed inset-0 top-[68px] sm:top-[76px] bg-black/60 z-[28]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.nav
              aria-label="Mobile Navigation"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden relative z-[29] mx-3 mt-1 bg-[#17100D] border border-[rgba(215,189,150,0.2)] rounded-2xl px-3 py-3 space-y-1 shadow-2xl"
            >
              {mobileDrawerItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-3 w-full text-left px-3.5 py-3 min-h-[46px] rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#241812] text-[#F5ECE2] border border-[rgba(215,189,150,0.26)]'
                        : 'text-[#B39F8D] hover:text-[#F5ECE2] hover:bg-[#1E1410]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#D4AF7A]' : 'text-[#B39F8D]'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
};
