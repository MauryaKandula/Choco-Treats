import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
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
import { isProductPurchasable } from '../../utils/cartState.ts';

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

  const shouldReduceMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isWishlistOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => closeButtonRef.current?.focus(), 40);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeWishlist();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isWishlistOpen, closeWishlist]);

  const orderableWishlistProducts = wishlistProducts.filter((product) =>
    isProductPurchasable(product)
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
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-6 sm:pl-8">
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
              animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.14 }
                  : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
              }
              className="w-screen max-w-md bg-[#0F0A08] text-[#F5ECE2] shadow-2xl border-l border-[rgba(215,189,150,0.18)] flex flex-col justify-between"
            >
              {/* Header */}
              <div className="p-5 sm:p-6 border-b border-[rgba(215,189,150,0.14)] bg-[#140D0A] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1E1410] border border-[rgba(215,189,150,0.22)] flex items-center justify-center">
                    <Heart className="w-4 h-4 text-[#D4AF7A] fill-[#D4AF7A]" />
                  </div>
                  <div>
                    <h2
                      id="saved-drawer-title"
                      className="font-serif-luxury font-medium text-2xl text-[#F5ECE2] leading-tight"
                    >
                      Saved Chocolates
                    </h2>
                    <p className="text-xs text-[#B39F8D] tabular-nums">
                      {wishlistProducts.length}{' '}
                      {wishlistProducts.length === 1 ? 'pack' : 'packs'} saved
                    </p>
                  </div>
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeWishlist}
                  aria-label="Close saved drawer"
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[rgba(215,189,150,0.18)] flex items-center justify-center text-[#F5ECE2] hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Saved List Content */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                {wishlistProducts.length === 0 ? (
                  <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center px-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.18)] flex items-center justify-center mb-4">
                      <Heart className="w-6 h-6 text-[#D4AF7A]" />
                    </div>
                    <h3 className="font-serif-luxury font-medium text-2xl text-[#F5ECE2] mb-2">
                      No saved packs yet
                    </h3>
                    <p className="text-sm text-[#B39F8D] max-w-xs mb-6 leading-relaxed">
                      Tap the heart on any {businessConfig.brandName} pack to keep your favourites
                      close for gifting or checkout.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        closeWishlist();
                        setActiveTab('shop');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="btn-gold inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-xl text-xs uppercase tracking-[0.14em] font-semibold cursor-pointer"
                    >
                      <span>Explore Collection</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs text-[#B39F8D] pb-1">
                      <span>Saved for later</span>
                      <button
                        type="button"
                        onClick={clearWishlist}
                        className="inline-flex items-center gap-1 text-[#B39F8D] hover:text-[#F5ECE2] underline underline-offset-4 py-1 px-2 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear all</span>
                      </button>
                    </div>

                    {wishlistProducts.map((product) => {
                      const canBuy = isProductPurchasable(product);
                      const isInquiryOnly =
                        !product.priceConfirmed || product.requiresClarification;
                      const isSoldOut = !isInquiryOnly && !canBuy;

                      return (
                        <div
                          key={product.id}
                          className="rounded-2xl p-3.5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] flex gap-3.5 items-center"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProductForModal(product);
                              closeWishlist();
                            }}
                            className="w-18 h-18 rounded-xl overflow-hidden bg-[#120C0A] shrink-0 cursor-pointer border border-[rgba(215,189,150,0.12)]"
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
                                className="text-left font-serif-luxury font-medium text-lg text-[#F5ECE2] hover:text-[#D4AF7A] truncate cursor-pointer transition-colors"
                              >
                                {product.name}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleWishlist(product.id)}
                                aria-label={`Remove ${product.name} from saved`}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#D4AF7A] hover:text-[#F5ECE2] cursor-pointer -mr-1 -mt-1"
                              >
                                <Heart className="w-4 h-4 fill-[#D4AF7A]" />
                              </button>
                            </div>

                            <p className="text-xs text-[#B39F8D] mb-2">{product.packLabel}</p>

                            <div className="flex items-center justify-between gap-2">
                              <div className="text-xs tabular-nums text-[#F5ECE2]">
                                {isInquiryOnly ? (
                                  <span className="text-[#D4AF7A] font-medium">Quote on enquiry</span>
                                ) : (
                                  <>
                                    <strong className="font-semibold text-[#F5ECE2]">
                                      {businessConfig.currencySymbol}
                                      {product.customerPrice}
                                    </strong>
                                    {typeof product.bulkRetailPrice === 'number' && (
                                      <span className="text-[#B39F8D] ml-1.5">
                                        · Bulk {businessConfig.currencySymbol}
                                        {product.bulkRetailPrice}
                                      </span>
                                    )}
                                  </>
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
                                  className="min-h-[38px] min-w-[38px] rounded-lg border border-[rgba(215,189,150,0.2)] flex items-center justify-center text-[#B39F8D] hover:text-[#F5ECE2] hover:border-[#D4AF7A] cursor-pointer transition-colors"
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
                                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-lg bg-[#1E1410] border border-[rgba(215,189,150,0.26)] text-[#F5ECE2] hover:border-[#D4AF7A] text-[11px] font-medium"
                                  >
                                    <MessageCircle className="w-3 h-3 text-[#D4AF7A]" />
                                    <span>Enquire</span>
                                  </a>
                                ) : isSoldOut ? (
                                  <span className="inline-flex items-center px-2.5 py-1.5 min-h-[38px] rounded-lg bg-[#120C0A] border border-[rgba(215,189,150,0.14)] text-[#B39F8D] text-[11px]">
                                    Sold out
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => addToCart(product, 1)}
                                    className="btn-gold inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-lg text-[11px] font-semibold cursor-pointer"
                                  >
                                    <ShoppingBag className="w-3 h-3" />
                                    <span>Add pack</span>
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
                <div className="p-5 sm:p-6 border-t border-[rgba(215,189,150,0.14)] bg-[#140D0A] space-y-2.5">
                  {orderableWishlistProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={handleAddAllToCart}
                      className="btn-gold w-full py-3.5 px-5 min-h-[48px] rounded-xl font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Add all ({orderableWishlistProducts.length}) to bag</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      closeWishlist();
                      setActiveTab('customize');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-3 px-5 min-h-[44px] rounded-xl border border-[rgba(215,189,150,0.24)] text-[#F5ECE2] font-medium text-xs uppercase tracking-[0.14em] hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF7A]" />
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
