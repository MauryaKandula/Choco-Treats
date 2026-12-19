import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    cartCount,
    openCart,
    wishlistIds,
    openWishlist,
    businessConfig,
  } = useApp();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 18);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          isScrolled
            ? 'bg-[#FAF5EC]/95 backdrop-blur-md shadow-xs border-b border-[#C4A477]/45'
            : 'bg-[#FAF5EC] border-b border-[#C4A477]/30'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className={`flex items-center justify-between gap-1 lg:gap-6 transition-all duration-300 ${
              isScrolled ? 'h-16' : 'h-18 sm:h-20'
            }`}
          >
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="text-[clamp(16px,5vw,24px)] sm:text-[26px] tracking-tight font-serif-luxury font-bold text-[#21130F] hover:text-[#593829] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center"
              aria-label={`${businessConfig.brandName} Home`}
            >
              {businessConfig.brandName}
            </button>

            {/* Zone 2: Clean Single-Line Navigation */}
            <nav
              aria-label="Primary Navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#593829]"
            >
              {desktopNavItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-2.5 transition-colors duration-200 whitespace-nowrap shrink-0 hover:text-[#21130F] cursor-pointer min-h-[44px] flex items-center ${
                      isActive ? 'text-[#21130F] font-semibold' : 'text-[#593829]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-indicator"
                        className="absolute bottom-1 left-0 right-0 h-0.5 bg-[#B98459] rounded-full"
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Saved Wishlist + Bag Actions */}
            <div className="flex items-center gap-0 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={openWishlist}
                className="relative inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] min-w-[44px] text-xs font-medium text-[#382018] hover:text-[#21130F] hover:bg-[#EFE4D4]/70 rounded-lg transition-colors cursor-pointer"
                aria-label={`Saved chocolates (${wishlistIds.length})`}
                title="Saved chocolates"
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlistIds.length > 0 ? 'fill-[#885137] text-[#885137]' : 'text-[#593829]'
                  }`}
                />
                <span className="hidden lg:inline">Saved</span>
                {wishlistIds.length > 0 && (
                  <span className="text-[11px] font-bold font-mono text-[#593829] tabular-nums">
                    ({wishlistIds.length})
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={openCart}
                className="relative inline-flex items-center gap-1 px-2 sm:gap-2 sm:px-4 py-2.5 min-h-[44px] min-w-[44px] text-xs font-semibold uppercase tracking-wider text-[#FAF5EC] bg-[#21130F] hover:bg-[#382018] rounded-lg transition-colors duration-200 shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                aria-label={`View bag (${cartCount} packs)`}
              >
                <ShoppingBag className="w-4 h-4 text-[#C4A477]" />
                <span className="hidden sm:inline">Bag</span>
                <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-bold bg-[#593829] text-[#FAF5EC] rounded-full tabular-nums">
                  {cartCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle navigation menu"
                className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-[#21130F] hover:text-[#593829] rounded-md cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden bg-[#FAF5EC] border-b border-[#C4A477]/45 px-4 pt-3 pb-5 space-y-1.5 shadow-lg"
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
                    className={`flex items-center gap-3 w-full text-left px-3.5 py-3 min-h-[48px] rounded-xl text-sm font-medium transition-colors duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-[#EFE4D4] text-[#21130F] font-semibold'
                        : 'text-[#593829] hover:bg-[#FFFDF9]'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#593829]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Bottom Thumb Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF5EC]/95 backdrop-blur-md border-t border-[#C4A477]/45 shadow-lg px-2 py-1 flex items-center justify-around pb-[env(safe-area-inset-bottom,4px)]"
      >
        {[
          { id: 'home' as ActiveTab, label: 'Home', icon: Home },
          { id: 'shop' as ActiveTab, label: 'Shop', icon: Store },
          { id: 'customize' as ActiveTab, label: 'Custom', icon: Gift },
          { id: 'track' as ActiveTab, label: 'Track', icon: Truck },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[48px] min-w-[48px] py-1 px-2 rounded-md transition-colors ${
                active ? 'text-[#21130F] font-semibold' : 'text-[#593829]'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={openCart}
          aria-label={`Open bag (${cartCount} packs)`}
          className="flex flex-col items-center justify-center min-h-[48px] min-w-[48px] py-1 px-2 rounded-md text-[#21130F] relative transition-colors"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5 mb-0.5 text-[#593829]" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 text-[9px] font-bold bg-[#21130F] text-[#FAF5EC] rounded-full tabular-nums">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium tracking-tight">Bag</span>
        </button>
      </nav>
    </>
  );
};
