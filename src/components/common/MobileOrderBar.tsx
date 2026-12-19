import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const MobileOrderBar: React.FC = () => {
  const {
    cartCount,
    activeCartTotal,
    openCart,
    isCartOpen,
    businessConfig,
    cartPulseKey,
  } = useApp();

  if (cartCount === 0 || isCartOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="md:hidden fixed bottom-[60px] left-0 right-0 z-40 px-3 pb-[env(safe-area-inset-bottom,8px)] pointer-events-none"
      >
        <div className="pointer-events-auto bg-[#21130F]/95 backdrop-blur-md text-[#FAF5EC] rounded-2xl p-2.5 pl-3.5 shadow-[0_14px_36px_rgba(33,19,15,0.4)] border border-[#C4A477]/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <motion.div
              key={cartPulseKey}
              initial={{ scale: 0.9 }}
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 0.25 }}
              className="w-10 h-10 rounded-xl bg-[#382018] border border-[#C4A477]/45 flex flex-col items-center justify-center shrink-0"
            >
              <span className="text-xs font-bold font-mono text-[#FAF5EC] leading-none">
                {cartCount}
              </span>
              <span className="text-[9px] uppercase tracking-tighter text-[#C4A477]">
                {cartCount === 1 ? 'pack' : 'packs'}
              </span>
            </motion.div>

            <div className="min-w-0">
              <span className="block text-[10px] uppercase tracking-wider text-[#C4A477]">
                Estimated Pack Total
              </span>
              <span className="text-base font-bold font-mono text-[#FAF5EC] tabular-nums">
                {businessConfig.currencySymbol}{activeCartTotal}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={openCart}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#C4A477] hover:bg-[#B98459] text-[#21130F] font-semibold text-xs tracking-wide shadow-md flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>View Bag</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
