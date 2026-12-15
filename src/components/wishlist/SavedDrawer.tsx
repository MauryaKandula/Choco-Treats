import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart,
  X,
  ShoppingBag,
  Trash2,
  Sparkles,
  ArrowRight,
  Eye,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const SavedDrawer: React.FC = () => {
  const {
    wishlistIds,
    wishlistProducts,
    toggleWishlist,
    clearWishlist,
    isWishlistOpen,
    openWishlist,
    closeWishlist,
    addToCart,
    openCart,
    setSelectedProductForModal,
    setActiveTab,
    businessConfig,
    cartCount,
  } = useApp();

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isWishlistOpen) {
        closeWishlist();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isWishlistOpen, closeWishlist]);

  const orderableWishlistProducts = wishlistProducts.filter(
    (product) => product.priceConfirmed && product.customerPrice > 0
  );

  const handleAddAllToCart = () => {
    if (orderableWishlistProducts.length === 0) return;
    orderableWishlistProducts.forEach((product) => {
      addToCart(product, 1);
    });
    closeWishlist();
    openCart();
  };

  return (
    <>
      {/* Floating Saved Trigger Button */}
      <motion.button
        type="button"
        onClick={openWishlist}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileTap={{ scale: 0.96 }}
        aria-label={`Open saved chocolates (${wishlistIds.length} items)`}
        className={`fixed ${
          cartCount > 0 ? 'bottom-36 md:bottom-6' : 'bottom-20 md:bottom-6'
        } left-4 sm:left-6 z-40 inline-flex items-center gap-2.5 px-4 py-3 min-h-[48px] rounded-full bg-[#362016]/95 text-[#FAF1E6] border border-[#C99C76]/40 shadow-[0_14px_34px_rgba(40,23,17,0.28)] backdrop-blur-md hover:bg-[#4A2C1E] transition-all duration-200 group cursor-pointer touch-press`}
      >
        <span className="relative flex items-center justify-center">
          <Heart
            className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${
              wishlistIds.length > 0
                ? 'text-[#D8BBB1] fill-[#D8BBB1]'
                : 'text-[#C99C76]'
            }`}
          />
          {wishlistIds.length > 0 && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#C99C76] animate-ping opacity-75" />
          )}
        </span>
        <span className="text-xs font-semibold tracking-wider uppercase">
          Saved
        </span>
        <span
          className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-[11px] font-bold font-mono transition-colors ${
            wishlistIds.length > 0
              ? 'bg-[#C99C76] text-[#281711]'
              : 'bg-[#FAF1E6]/15 text-[#FAF1E6]/85'
          }`}
        >
          {wishlistIds.length}
        </span>
      </motion.button>

      {/* Slide-over Saved Drawer */}
      <AnimatePresence>
        {isWishlistOpen && (
          <div
            className="fixed inset-0 z-50 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="saved-drawer-title"
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={closeWishlist}
              className="fixed inset-0 bg-[#281711]/55 backdrop-blur-xs"
            />

            <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{
                  type: 'spring',
                  damping: 28,
                  stiffness: 280,
                }}
                className="w-screen max-w-md bg-[#FAF1E6] text-[#281711] shadow-2xl border-l border-[#D7BD96]/40 flex flex-col justify-between"
              >
                {/* Header */}
                <div className="p-5 sm:p-6 border-b border-[#D7BD96]/35 bg-[#FDF8F2]/90 backdrop-blur-md flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#D8BBB1]/35 border border-[#885137]/20 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-[#885137] fill-[#885137]" />
                    </div>
                    <div>
                      <h2
                        id="saved-drawer-title"
                        className="font-serif-luxury font-bold text-xl sm:text-2xl text-[#362016] leading-tight"
                      >
                        Saved Chocolates
                      </h2>
                      <p className="text-xs text-[#7D4C35]">
                        {wishlistProducts.length}{' '}
                        {wishlistProducts.length === 1 ? 'flavour' : 'flavours'}{' '}
                        saved on this device
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeWishlist}
                    aria-label="Close saved drawer"
                    className="min-h-[44px] min-w-[44px] rounded-full border border-[#D7BD96]/45 flex items-center justify-center text-[#4A2C1E] hover:bg-[#4A2C1E] hover:text-[#FAF1E6] transition-colors cursor-pointer touch-press"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Saved List Content */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                  {wishlistProducts.length === 0 ? (
                    <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-4">
                      <div className="w-16 h-16 rounded-full bg-[#E9D5BD]/45 border border-[#885137]/15 flex items-center justify-center mb-4">
                        <Heart className="w-7 h-7 text-[#885137]" />
                      </div>
                      <h3 className="font-serif-luxury font-bold text-2xl text-[#362016] mb-2">
                        Your Wishlist is Empty
                      </h3>
                      <p className="text-sm text-[#4A2C1E]/80 max-w-xs mb-6 leading-relaxed">
                        Tap the heart icon on any handcrafted {businessConfig.brandName} flavour
                        to save your favourites for later or compare for custom boxes.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          closeWishlist();
                          setActiveTab('shop');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[48px] rounded-xl bg-[#4A2C1E] text-[#FAF1E6] text-xs uppercase tracking-widest font-semibold hover:bg-[#7D4C35] transition-colors cursor-pointer touch-press"
                      >
                        <span>Explore Flavours</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs text-[#7D4C35] pb-1">
                        <span>
                          Customer ₹25/pc · Bulk/Retail ₹15/pc
                        </span>
                        <button
                          type="button"
                          onClick={clearWishlist}
                          className="inline-flex items-center gap-1 text-[#7D4C35] hover:text-[#362016] underline underline-offset-4 py-1 px-2 min-h-[36px] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear All</span>
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {wishlistProducts.map((product) => {
                          const custPrice = product.customerPrice ?? 25;
                          const bulkPrice = product.bulkRetailPrice ?? 15;

                          return (
                            <motion.div
                              key={product.id}
                              layout
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{ duration: 0.2 }}
                              className="group relative soft-surface-card rounded-2xl p-3.5 transition-all flex gap-3.5 items-center"
                            >
                              {/* Thumbnail */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedProductForModal(product);
                                  closeWishlist();
                                }}
                                className="relative w-20 h-20 rounded-xl overflow-hidden bg-[#F5E9DA] shrink-0 cursor-pointer"
                              >
                                <img
                                  src={product.image}
                                  alt={product.imageAlt}
                                  loading="lazy"
                                  width={80}
                                  height={80}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              </button>

                              {/* Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedProductForModal(product);
                                      closeWishlist();
                                    }}
                                    className="text-left font-serif-luxury font-bold text-lg text-[#362016] hover:text-[#7D4C35] transition-colors truncate cursor-pointer"
                                  >
                                    {product.name}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleWishlist(product.id)}
                                    aria-label={`Remove ${product.name} from saved`}
                                    className="min-h-[38px] min-w-[38px] -mr-1 -mt-1 rounded-full flex items-center justify-center text-[#885137] hover:bg-[#D8BBB1]/35 hover:text-[#362016] transition-colors shrink-0 cursor-pointer touch-press"
                                  >
                                    <Heart className="w-4 h-4 fill-[#885137]" />
                                  </button>
                                </div>

                                <p className="text-xs text-[#4A2C1E]/75 line-clamp-1 mb-2">
                                  {product.shortDescription}
                                </p>

                                <div className="flex items-center justify-between gap-2 pt-1">
                                  {!product.priceConfirmed || product.customerPrice <= 0 ? (
                                    <span className="text-xs font-semibold text-[#7D4C35]">
                                      Price Pending · Inquiry Only
                                    </span>
                                  ) : (
                                    <div className="flex items-baseline gap-1.5">
                                      <span className="font-mono text-sm font-bold text-[#362016] tabular-nums">
                                        {businessConfig.currencySymbol}{custPrice}
                                      </span>
                                      <span className="text-[11px] text-[#7D4C35] font-mono tabular-nums">
                                        · Bulk {businessConfig.currencySymbol}{bulkPrice}
                                      </span>
                                    </div>
                                  )}

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedProductForModal(product);
                                        closeWishlist();
                                      }}
                                      aria-label={`Inspect ${product.name}`}
                                      className="min-h-[38px] min-w-[38px] rounded-full border border-[#D7BD96]/50 flex items-center justify-center text-[#4A2C1E] hover:bg-[#EAD8C3]/60 transition-colors cursor-pointer touch-press"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>

                                    {!product.priceConfirmed || product.customerPrice <= 0 ? (
                                      <a
                                        href={`https://wa.me/${businessConfig.whatsappNumber}?text=${encodeURIComponent(
                                          `Hello ${businessConfig.ownerName}! I'd like to inquire about "${product.name}" on ${businessConfig.brandName}.`
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-[#21130F] text-[#FAF5EC] text-[11px] font-semibold hover:bg-[#382018] transition-colors"
                                      >
                                        <MessageCircle className="w-3 h-3 text-[#C4A477]" />
                                        <span>Inquire</span>
                                      </a>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => addToCart(product, 1)}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-[#4A2C1E] text-[#FAF1E6] text-[11px] font-semibold hover:bg-[#7D4C35] transition-colors cursor-pointer touch-press"
                                      >
                                        <ShoppingBag className="w-3 h-3 text-[#D7BD96]" />
                                        <span>Add</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </>
                  )}
                </div>

                {/* Footer Actions */}
                {wishlistProducts.length > 0 && (
                  <div className="p-5 sm:p-6 border-t border-[#D7BD96]/35 bg-[#FDF8F2]/95 space-y-3">
                    {orderableWishlistProducts.length > 0 && (
                      <button
                        type="button"
                        onClick={handleAddAllToCart}
                        className="w-full py-3.5 px-5 min-h-[48px] rounded-xl bg-[#4A2C1E] text-[#FAF1E6] font-semibold text-xs uppercase tracking-widest hover:bg-[#7D4C35] transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer touch-press"
                      >
                        <ShoppingBag className="w-4 h-4 text-[#D7BD96]" />
                        <span>
                          Add All Orderable ({orderableWishlistProducts.length}) to Order Bag
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        closeWishlist();
                        setActiveTab('customize');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full py-3 px-5 min-h-[44px] rounded-xl border border-[#885137]/35 text-[#362016] font-semibold text-xs uppercase tracking-widest hover:bg-[#EAD8C3]/50 transition-colors flex items-center justify-center gap-2 cursor-pointer touch-press"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#7D4C35]" />
                      <span>Build a Custom Assortment Box</span>
                    </button>
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
