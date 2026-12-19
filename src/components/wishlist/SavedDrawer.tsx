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
    wishlistProducts,
    toggleWishlist,
    clearWishlist,
    isWishlistOpen,
    closeWishlist,
    addToCart,
    openCart,
    setSelectedProductForModal,
    setActiveTab,
    businessConfig,
  } = useApp();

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
    (product) => product.priceConfirmed && !product.requiresClarification && product.customerPrice > 0
  );

  const handleAddAllToCart = () => {
    if (orderableWishlistProducts.length === 0) return;
    orderableWishlistProducts.forEach((product) => addToCart(product, 1));
    closeWishlist();
    openCart();
  };

  return (
    <AnimatePresence>
      {isWishlistOpen && (
        <div
          className="fixed inset-0 z-50 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="saved-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeWishlist}
            className="fixed inset-0 bg-[#21130F]/55 backdrop-blur-xs"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-8">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-screen max-w-md bg-[#FAF5EC] text-[#21130F] shadow-2xl border-l border-[#C4A477]/45 flex flex-col justify-between"
            >
              {/* Header */}
              <div className="p-5 sm:p-6 border-b border-[#C4A477]/35 bg-[#FFFDF9] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#EFE4D4] border border-[#C4A477]/40 flex items-center justify-center">
                    <Heart className="w-5 h-5 text-[#885137] fill-[#885137]" />
                  </div>
                  <div>
                    <h2
                      id="saved-drawer-title"
                      className="font-serif-luxury font-bold text-xl text-[#21130F] leading-tight"
                    >
                      Saved Chocolates
                    </h2>
                    <p className="text-xs text-[#593829]">
                      {wishlistProducts.length}{' '}
                      {wishlistProducts.length === 1 ? 'pack' : 'packs'} saved
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeWishlist}
                  aria-label="Close saved drawer"
                  className="min-h-[44px] min-w-[44px] rounded-full border border-[#C4A477]/45 flex items-center justify-center text-[#382018] hover:bg-[#21130F] hover:text-[#FAF5EC] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Saved List Content */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                {wishlistProducts.length === 0 ? (
                  <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center px-4">
                    <div className="w-14 h-14 rounded-full bg-[#EFE4D4] flex items-center justify-center mb-4">
                      <Heart className="w-6 h-6 text-[#885137]" />
                    </div>
                    <h3 className="font-serif-luxury font-bold text-2xl text-[#21130F] mb-2">
                      No Saved Packs Yet
                    </h3>
                    <p className="text-sm text-[#382018]/80 max-w-xs mb-6 leading-relaxed">
                      Tap the heart icon on any {businessConfig.brandName} chocolate pack to save
                      your favourites for gifting or later checkout.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        closeWishlist();
                        setActiveTab('shop');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-xl bg-[#21130F] text-[#FAF5EC] text-xs uppercase tracking-widest font-semibold hover:bg-[#382018] transition-colors cursor-pointer"
                    >
                      <span>Explore Collection</span>
                      <ArrowRight className="w-4 h-4 text-[#C4A477]" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs text-[#593829] pb-1">
                      <span>Verified Pack Pricing</span>
                      <button
                        type="button"
                        onClick={clearWishlist}
                        className="inline-flex items-center gap-1 text-[#593829] hover:text-[#21130F] underline underline-offset-4 py-1 px-2 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear All</span>
                      </button>
                    </div>

                    {wishlistProducts.map((product) => {
                      const isInquiryOnly =
                        !product.priceConfirmed || product.requiresClarification;
                      return (
                        <div
                          key={product.id}
                          className="soft-surface-card rounded-2xl p-3.5 flex gap-3.5 items-center"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProductForModal(product);
                              closeWishlist();
                            }}
                            className="w-18 h-18 rounded-xl overflow-hidden bg-[#EFE4D4] shrink-0 cursor-pointer"
                          >
                            <img
                              src={product.image}
                              alt={product.imageAlt}
                              loading="lazy"
                              width={72}
                              height={72}
                              className="w-full h-full object-cover"
                            />
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedProductForModal(product);
                                  closeWishlist();
                                }}
                                className="text-left font-serif-luxury font-bold text-lg text-[#21130F] hover:text-[#593829] truncate cursor-pointer"
                              >
                                {product.name}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleWishlist(product.id)}
                                aria-label={`Remove ${product.name}`}
                                className="p-1.5 text-[#885137] hover:text-[#21130F] cursor-pointer"
                              >
                                <Heart className="w-4 h-4 fill-[#885137]" />
                              </button>
                            </div>

                            <p className="text-xs text-[#593829] mb-2">{product.packLabel}</p>

                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs font-mono tabular-nums text-[#21130F]">
                                <strong>
                                  {businessConfig.currencySymbol}
                                  {product.customerPrice}
                                </strong>
                                {typeof product.bulkRetailPrice === 'number' ? (
                                  <span className="text-[#593829] ml-1.5">
                                    · Bulk ₹{product.bulkRetailPrice}
                                  </span>
                                ) : (
                                  <span className="text-[#593829] ml-1.5">· Bulk: Enquire</span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedProductForModal(product);
                                    closeWishlist();
                                  }}
                                  aria-label={`Inspect ${product.name}`}
                                  className="min-h-[36px] min-w-[36px] rounded-lg border border-[#C4A477]/50 flex items-center justify-center text-[#382018] hover:bg-[#EFE4D4] cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>

                                {isInquiryOnly ? (
                                  <a
                                    href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                                      `Hello Choco by Ammu! I'd like to enquire about ${product.name} (${product.packLabel}).`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#21130F] text-[#FAF5EC] text-[11px] font-semibold"
                                  >
                                    <MessageCircle className="w-3 h-3 text-[#C4A477]" />
                                    <span>Enquire</span>
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => addToCart(product, 1)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#21130F] text-[#FAF5EC] text-[11px] font-semibold hover:bg-[#382018] cursor-pointer"
                                  >
                                    <ShoppingBag className="w-3 h-3 text-[#C4A477]" />
                                    <span>Add</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>

              {wishlistProducts.length > 0 && (
                <div className="p-5 sm:p-6 border-t border-[#C4A477]/35 bg-[#FFFDF9] space-y-2.5">
                  {orderableWishlistProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={handleAddAllToCart}
                      className="w-full py-3.5 px-5 min-h-[48px] rounded-xl bg-[#21130F] text-[#FAF5EC] font-semibold text-xs uppercase tracking-widest hover:bg-[#382018] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4 text-[#C4A477]" />
                      <span>Add All ({orderableWishlistProducts.length}) to Bag</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      closeWishlist();
                      setActiveTab('customize');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-3 px-5 min-h-[44px] rounded-xl border border-[#C4A477]/55 text-[#21130F] font-semibold text-xs uppercase tracking-widest hover:bg-[#EFE4D4]/60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#593829]" />
                    <span>Build a Custom Gift Box</span>
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
