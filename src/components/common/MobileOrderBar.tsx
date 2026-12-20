import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const MobileOrderBar: React.FC = () => {
  const {
    cartCount,
    activeCartTotal,
    openCart,
    isCartOpen,
    isWishlistOpen,
    selectedProductForModal,
    activePolicyModal,
    businessConfig,
    cartPulseKey,
  } = useApp();
  const prefersReducedMotion = useReducedMotion();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Hide bottom dock when mobile software keyboard is open so inputs are never obscured
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const handleResize = () => {
      const heightDiff = window.innerHeight - vv.height;
      setKeyboardOpen(heightDiff > 140);
    };
    vv.addEventListener('resize', handleResize);
    return () => vv.removeEventListener('resize', handleResize);
  }, []);

  const hasActiveOverlay =
    isCartOpen || isWishlistOpen || Boolean(selectedProductForModal) || Boolean(activePolicyModal);
  const shouldShow = cartCount > 0 && !hasActiveOverlay && !keyboardOpen;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="md:hidden fixed bottom-0 left-0 right-0 z-[30] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none"
        >
          <div className="pointer-events-auto smoked-glass rounded-2xl px-3.5 py-2.5 shadow-[0_18px_42px_rgba(0,0,0,0.75)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <motion.div
                key={`${cartPulseKey}-${cartCount}`}
                initial={prefersReducedMotion ? false : { scale: 0.88, opacity: 0.75 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="w-10 h-10 rounded-xl bg-[#241812] border border-[rgba(215,189,150,0.28)] flex flex-col items-center justify-center shrink-0"
              >
                <span className="text-xs font-semibold tabular-nums text-[#F5ECE2] leading-none">
                  {cartCount}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-[#D4AF7A] mt-0.5">
                  {cartCount === 1 ? 'pack' : 'packs'}
                </span>
              </motion.div>

              <div className="min-w-0">
                <span className="block text-[10px] uppercase tracking-[0.14em] text-[#B39F8D]">
                  Bag Subtotal
                </span>
                <motion.span
                  key={activeCartTotal}
                  initial={prefersReducedMotion ? false : { opacity: 0.7, y: -2 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-block text-base font-semibold tabular-nums text-[#F5ECE2]"
                >
                  {businessConfig.currencySymbol}
                  {activeCartTotal}
                </motion.span>
              </div>
            </div>

            <button
              type="button"
              onClick={openCart}
              className="btn-gold min-h-[44px] px-4 py-2.5 rounded-xl font-semibold text-xs uppercase tracking-[0.1em] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>View bag</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
