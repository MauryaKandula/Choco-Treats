import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, MessageCircle, Sparkles, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const MobileOrderBar: React.FC = () => {
  const {
    cartCount,
    activeCartTotal,
    cartSavings,
    pricingTier,
    setPricingTier,
    openCart,
    isCartOpen,
    businessConfig,
    cartPulseKey,
  } = useApp();

  if (cartCount === 0 || isCartOpen) return null;

  return (
    <>
      {/* MOBILE: Sticky Bottom Quick-Order Bar (Positioned above Mobile Bottom Nav with safe-area support) */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 36 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="md:hidden fixed bottom-[60px] left-0 right-0 z-40 px-3 pb-[env(safe-area-inset-bottom,8px)] pointer-events-none"
        >
          <div className="pointer-events-auto bg-[#281711]/95 backdrop-blur-md text-[#FAF1E6] rounded-2xl p-2.5 pl-3.5 shadow-[0_14px_36px_rgba(40,23,17,0.45)] border border-[#C99C76]/40 flex items-center justify-between gap-2">
            {/* Left: Total Items & Subtotal + Tier toggle pill */}
            <div className="flex items-center gap-2.5 min-w-0">
              <motion.div
                key={cartPulseKey}
                initial={{ scale: 0.85 }}
                animate={{ scale: [1, 1.18, 1] }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="w-10 h-10 rounded-xl bg-[#442719] border border-[#C99C76]/45 flex flex-col items-center justify-center shrink-0"
              >
                <span className="text-xs font-bold font-mono text-[#FAF1E6] leading-none">
                  {cartCount}
                </span>
                <span className="text-[9px] uppercase tracking-tighter text-[#D7BD96]">
                  {cartCount === 1 ? 'item' : 'items'}
                </span>
              </motion.div>

              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-base font-bold font-mono text-[#FAF1E6] tabular-nums">
                    {businessConfig.currencySymbol}{activeCartTotal}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPricingTier(pricingTier === 'bulk' ? 'customer' : 'bulk')
                    }
                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#C99C76]/25 text-[#D7BD96] border border-[#C99C76]/30 truncate cursor-pointer"
                  >
                    {pricingTier === 'bulk' ? 'Bulk Rate' : 'Single Rate'}
                  </button>
                </div>

                {cartSavings > 0 && (
                  <p className="text-[10px] text-emerald-300 font-medium truncate">
                    {pricingTier === 'bulk'
                      ? `Saving ₹${cartSavings} with Bulk!`
                      : `Save ₹${cartSavings} on Bulk (12+ pcs)`}
                  </p>
                )}
              </div>
            </div>

            {/* Right: High-Contrast "View Order / WhatsApp" Button (min-h 48px) */}
            <motion.button
              type="button"
              onClick={openCart}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs tracking-wide shadow-md flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 fill-white/20 shrink-0" />
              <span>View Order / WhatsApp</span>
            </motion.button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* DESKTOP: Persistent Floating Cart & Bulk Savings Pill */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.95 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="hidden md:flex fixed bottom-6 right-6 z-40 items-center gap-3 bg-[#281711]/95 backdrop-blur-md text-[#FAF1E6] p-2.5 pl-4 rounded-2xl shadow-[0_18px_42px_rgba(40,23,17,0.38)] border border-[#C99C76]/45"
        >
          {/* One-click Tier Switcher */}
          <div className="flex flex-col pr-2 border-r border-[#C99C76]/25">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPricingTier('customer')}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                  pricingTier === 'customer'
                    ? 'bg-[#C99C76] text-[#281711]'
                    : 'text-[#D7BD96]/75 hover:text-[#FAF1E6]'
                }`}
              >
                Single
              </button>
              <button
                type="button"
                onClick={() => setPricingTier('bulk')}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                  pricingTier === 'bulk'
                    ? 'bg-emerald-500 text-[#281711]'
                    : 'text-[#D7BD96]/75 hover:text-[#FAF1E6]'
                }`}
              >
                Bulk (12+ pcs)
              </button>
            </div>
            {cartSavings > 0 && (
              <span className="text-[11px] text-emerald-300 font-medium mt-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-300 shrink-0" />
                <span>You save ₹{cartSavings} with Bulk pricing!</span>
              </span>
            )}
          </div>

          {/* Live Count & Subtotal */}
          <div className="flex items-center gap-2.5 px-1">
            <motion.div
              key={cartPulseKey}
              initial={{ scale: 0.85 }}
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-[#442719] text-[#D7BD96]"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#C99C76] text-[#281711] text-[10px] font-bold font-mono flex items-center justify-center">
                {cartCount}
              </span>
            </motion.div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-[#D7BD96]">
                {pricingTier === 'bulk' ? 'Bulk Total' : 'Customer Total'}
              </span>
              <span className="text-base font-bold font-mono text-[#FAF1E6] tabular-nums">
                {businessConfig.currencySymbol}{activeCartTotal}
              </span>
            </div>
          </div>

          {/* Open Drawer / WhatsApp Button */}
          <motion.button
            type="button"
            onClick={openCart}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs tracking-wide flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 fill-white/20" />
            <span>Checkout / WhatsApp</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </motion.button>
        </motion.div>
      </AnimatePresence>
    </>
  );
};
