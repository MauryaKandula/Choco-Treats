import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  ArrowRight,
  MessageCircle,
} from 'lucide-react';
import { isProductPurchasable } from '../../utils/cartState.ts';

export const FlavorShowcase: React.FC = () => {
  const {
    products,
    addToCart,
    updateOrdinaryQuantity,
    getOrdinaryProductQuantity,
    setSelectedProductForModal,
    businessConfig,
    setActiveTab,
  } = useApp();

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [glintId, setGlintId] = useState<string | null>(null);

  const featuredProducts = products.filter((p) => p.isActive && p.publishState === 'published');
  const totalSlides = featuredProducts.length;

  const handleScrollSync = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || totalSlides === 0) return;
    const children = Array.from(el.children) as HTMLElement[];
    if (children.length === 0) return;
    const containerCenter = el.scrollLeft + el.clientWidth * 0.35;
    let closest = 0;
    let minDist = Number.POSITIVE_INFINITY;
    children.forEach((child, idx) => {
      const dist = Math.abs(child.offsetLeft - containerCenter);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    setActiveIndex(closest);
  }, [totalSlides]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          handleScrollSync();
          ticking = false;
        });
        ticking = true;
      }
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [handleScrollSync]);

  const scrollToSlide = (targetIndex: number) => {
    const el = scrollerRef.current;
    if (!el || totalSlides === 0) return;
    const clamped = Math.max(0, Math.min(totalSlides - 1, targetIndex));
    const targetChild = el.children[clamped] as HTMLElement | undefined;
    if (targetChild) {
      el.scrollTo({ left: targetChild.offsetLeft, behavior: 'smooth' });
      setActiveIndex(clamped);
      const item = featuredProducts[clamped];
      if (item) {
        setAnnouncement(
          `Showing ${clamped + 1} of ${totalSlides}: ${item.name}, ${item.packLabel}, ${businessConfig.currencySymbol}${item.customerPrice}`
        );
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToSlide(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToSlide(activeIndex - 1);
    }
  };

  if (totalSlides === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured Collection"
      className="relative py-14 sm:py-20 border-b border-[rgba(215,189,150,0.14)] editorial-grain"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-[10]">
        {/* Section Header & Controls */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7 sm:mb-9">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium mb-1.5">
              Featured Collection
            </p>
            <h2 className="text-3xl sm:text-4xl font-serif-luxury font-medium text-[#F5ECE2] tracking-tight">
              Handcrafted packs, <em className="italic font-normal text-[#D4AF7A]">priced whole.</em>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[#B39F8D] tabular-nums mr-1">
              {String(activeIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollToSlide(activeIndex - 1)}
                disabled={activeIndex <= 0}
                aria-label="Previous chocolate pack"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#17100D] border border-[rgba(215,189,150,0.2)] hover:border-[#D4AF7A] text-[#F5ECE2] flex items-center justify-center disabled:opacity-35 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSlide(activeIndex + 1)}
                disabled={activeIndex >= totalSlides - 1}
                aria-label="Next chocolate pack"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#17100D] border border-[rgba(215,189,150,0.2)] hover:border-[#D4AF7A] text-[#F5ECE2] flex items-center justify-center disabled:opacity-35 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveTab('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hidden sm:inline-flex min-h-[44px] px-4 py-2 rounded-xl border border-[rgba(215,189,150,0.24)] hover:border-[#D4AF7A] text-xs font-medium text-[#F5ECE2] items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>Shop all</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D4AF7A]" />
            </button>
          </div>
        </div>

        {/* Screen-reader polite announcements on user-initiated navigation */}
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>

        {/* Native CSS scroll-snap horizontal showcase */}
        <div
          ref={scrollerRef}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label="Featured chocolates list. Use left and right arrow keys to browse."
          className="flex gap-4 sm:gap-6 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 focus-visible:outline-2 focus-visible:outline-[#D4AF7A] rounded-2xl"
        >
          {featuredProducts.map((product) => {
            const purchasable = isProductPurchasable(product);
            const isOutOfStock = product.stockQuantity <= 0;
            const isEnquiryOnly =
              !product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0;
            const ordinaryQty = getOrdinaryProductQuantity(product.id);

            return (
              <article
                key={product.id}
                className="snap-start snap-always shrink-0 w-[86%] sm:w-[76%] lg:w-[82%] bg-[#17100D] border border-[rgba(215,189,150,0.14)] hover:border-[rgba(215,189,150,0.34)] rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 transition-colors duration-200"
              >
                {/* Generous Authentic Photography */}
                <button
                  type="button"
                  onClick={() => setSelectedProductForModal(product)}
                  aria-label={`Inspect ${product.name}`}
                  className="md:col-span-7 relative aspect-[4/3] md:aspect-auto md:min-h-[340px] bg-[#120C0A] overflow-hidden text-left cursor-pointer group"
                >
                  <img
                    src={product.image}
                    alt={product.imageAlt}
                    width={960}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center transition-transform duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
                  />
                </button>

                {/* Quiet Editorial Details & Inline Pack Action */}
                <div className="md:col-span-5 p-5 sm:p-8 flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-[#B39F8D] mb-2">
                      <span>{product.packLabel}</span>
                      {isOutOfStock ? (
                        <span className="text-[#E28B82]">Sold out</span>
                      ) : isEnquiryOnly ? (
                        <span className="text-[#D4AF7A]">Enquiry only</span>
                      ) : null}
                    </div>

                    <h3
                      onClick={() => setSelectedProductForModal(product)}
                      className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2] hover:text-[#D4AF7A] transition-colors leading-snug cursor-pointer"
                    >
                      {product.name}
                    </h3>

                    <p className="mt-2.5 text-sm text-[#B39F8D] leading-relaxed line-clamp-3">
                      {product.shortDescription}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[rgba(215,189,150,0.14)] space-y-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-2xl sm:text-[26px] font-semibold text-[#D4AF7A] tabular-nums">
                          {businessConfig.currencySymbol}
                          {product.customerPrice}
                        </span>
                        <span className="text-xs text-[#B39F8D] ml-1.5">/ {product.packLabel}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedProductForModal(product)}
                        className="text-xs text-[#B39F8D] hover:text-[#F5ECE2] underline underline-offset-4 cursor-pointer"
                      >
                        Details
                      </button>
                    </div>

                    {/* Signature inline Add pack <-> [- 1 pack +] footprint */}
                    {isOutOfStock ? (
                      <button
                        type="button"
                        disabled
                        className="w-full min-h-[46px] rounded-xl bg-[#1E1410] border border-[rgba(215,189,150,0.14)] text-xs font-medium text-[#B39F8D] opacity-65 cursor-not-allowed"
                      >
                        Sold out
                      </button>
                    ) : !purchasable ? (
                      <a
                        href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                          `Hello Choco by Ammu! I would like to enquire about ${product.name} (${product.packLabel}).`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[46px] rounded-xl bg-[#241812] hover:bg-[#2F2018] border border-[rgba(215,189,150,0.28)] text-xs font-semibold text-[#F5ECE2] inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4 text-[#D4AF7A]" />
                        <span>Enquire</span>
                      </a>
                    ) : ordinaryQty > 0 ? (
                      <div
                        className={`w-full min-h-[46px] rounded-xl bg-[#1E1410] border border-[#D4AF7A] flex items-center justify-between overflow-hidden ${
                          glintId === product.id ? 'animate-gold-glint' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateOrdinaryQuantity(product, ordinaryQty - 1)}
                          aria-label={`Remove one pack of ${product.name}`}
                          className="min-h-[46px] min-w-[48px] flex items-center justify-center text-[#F5ECE2] hover:bg-[#2A1B14] cursor-pointer transition-colors duration-150 touch-press"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <motion.span
                          key={ordinaryQty}
                          initial={prefersReducedMotion ? false : { opacity: 0.65, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="text-xs font-semibold text-[#F5ECE2] tabular-nums"
                        >
                          {ordinaryQty} {ordinaryQty === 1 ? 'pack' : 'packs'}
                        </motion.span>
                        <button
                          type="button"
                          onClick={() => {
                            const ok = addToCart(product, 1);
                            if (ok) {
                              setGlintId(product.id);
                              setTimeout(() => setGlintId(null), 360);
                            }
                          }}
                          aria-label={`Add one more pack of ${product.name}`}
                          className="min-h-[46px] min-w-[48px] flex items-center justify-center bg-[#D4AF7A] text-[#0D0907] hover:bg-[#DFBD8B] cursor-pointer transition-colors duration-150 touch-press"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const ok = addToCart(product, 1);
                          if (ok) {
                            setGlintId(product.id);
                            setTimeout(() => setGlintId(null), 380);
                          }
                        }}
                        className="btn-gold w-full min-h-[46px] rounded-xl text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add pack</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Mobile "Shop all" link */}
        <div className="mt-6 sm:hidden">
          <button
            type="button"
            onClick={() => {
              setActiveTab('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl border border-[rgba(215,189,150,0.24)] text-xs font-semibold uppercase tracking-[0.12em] text-[#F5ECE2] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Shop all chocolates</span>
            <ArrowRight className="w-4 h-4 text-[#D4AF7A]" />
          </button>
        </div>
      </div>
    </section>
  );
};
