import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Heart, Plus, Minus, MessageCircle } from 'lucide-react';
import { ChocolateProduct } from '../../types/index.ts';
import { useApp } from '../../context/AppContext.tsx';
import { isProductPurchasable } from '../../utils/cartState.ts';

interface ProductCardProps {
  product: ChocolateProduct;
  priority?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, priority = false }) => {
  const {
    addToCart,
    updateOrdinaryQuantity,
    getOrdinaryProductQuantity,
    setSelectedProductForModal,
    businessConfig,
    toggleWishlist,
    isInWishlist,
  } = useApp();

  const prefersReducedMotion = useReducedMotion();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [glint, setGlint] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement | null>(null);

  const isOutOfStock = product.stockQuantity <= 0;
  const isEnquiryOnly =
    !product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0;
  const purchasable = isProductPurchasable(product);
  const isLowStock =
    purchasable &&
    product.stockQuantity > 0 &&
    product.stockQuantity <= (product.lowStockThreshold || 5);
  const isSaved = isInWishlist(product.id);
  const ordinaryQty = getOrdinaryProductQuantity(product.id);

  const handleAdd = () => {
    const ok = addToCart(product, 1);
    if (ok) {
      setGlint(true);
      window.setTimeout(() => setGlint(false), 360);
    }
  };

  const handleDecrement = () => {
    const nextQty = ordinaryQty - 1;
    updateOrdinaryQuantity(product, nextQty);
    if (nextQty <= 0) {
      window.requestAnimationFrame(() => {
        addButtonRef.current?.focus();
      });
    }
  };

  return (
    <article className="group relative flex flex-col bg-[#17100D] rounded-2xl border border-[rgba(215,189,150,0.14)] hover:border-[rgba(215,189,150,0.38)] overflow-hidden transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5">
      {/* Photo Frame + Separate Stationary Wishlist Target */}
      <div className="relative aspect-[4/3] w-full bg-[#120C0A] overflow-hidden">
        <button
          type="button"
          onClick={() => setSelectedProductForModal(product)}
          aria-label={`View details for ${product.name}`}
          className="block w-full h-full cursor-pointer text-left"
        >
          {!imgLoaded && <div className="absolute inset-0 bg-[#1B120E]" aria-hidden="true" />}
          <img
            src={product.image}
            alt={product.imageAlt}
            width={640}
            height={480}
            decoding="async"
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            onLoad={() => setImgLoaded(true)}
            className={`w-full h-full object-cover object-center transition-[transform,opacity] duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04] ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          className={`absolute top-2 right-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors duration-200 cursor-pointer touch-press ${
            isSaved
              ? 'bg-[#0D0907]/90 border-[#D4AF7A] text-[#D4AF7A]'
              : 'bg-[#0D0907]/72 border-[rgba(215,189,150,0.22)] text-[#F5ECE2] hover:border-[#D4AF7A]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#D4AF7A]' : ''}`} />
        </button>

        {isOutOfStock && (
          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-[#0D0907]/88 border border-[#E28B82]/40 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E28B82]">
            Sold out
          </span>
        )}
      </div>

      {/* Compact Scannable Card Body */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-2.5">
        <div className="min-w-0">
          <h2 className="font-serif-luxury font-medium text-[17px] sm:text-xl text-[#F5ECE2] leading-snug line-clamp-2">
            <button
              type="button"
              onClick={() => setSelectedProductForModal(product)}
              className="text-left hover:text-[#D4AF7A] transition-colors duration-200 cursor-pointer"
            >
              {product.name}
            </button>
          </h2>

          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-[11px] sm:text-xs text-[#B39F8D] truncate">
              {product.packLabel}
              {isLowStock ? ` · ${product.stockQuantity} left` : ''}
            </span>
            <span className="text-base sm:text-lg font-semibold text-[#D4AF7A] tabular-nums shrink-0">
              {businessConfig.currencySymbol}
              {product.customerPrice}
            </span>
          </div>
        </div>

        {/* Signature Inline Add pack <-> [- 1 pack +] Control (identical footprint) */}
        <div className="pt-1">
          {isOutOfStock ? (
            <button
              type="button"
              disabled
              className="w-full h-11 min-h-[44px] rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] text-xs font-medium text-[#B39F8D] opacity-65 cursor-not-allowed"
            >
              Sold out
            </button>
          ) : isEnquiryOnly || !purchasable ? (
            <a
              href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                `Hello Choco by Ammu! I would like to enquire about ${product.name} (${product.packLabel}).`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 min-h-[44px] rounded-xl bg-[#241812] hover:bg-[#2F2018] border border-[rgba(215,189,150,0.28)] text-xs font-semibold text-[#F5ECE2] inline-flex items-center justify-center gap-1.5 transition-colors duration-200 touch-press"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#D4AF7A]" />
              <span>Enquire</span>
            </a>
          ) : ordinaryQty > 0 ? (
            <div
              className={`w-full h-11 min-h-[44px] rounded-xl bg-[#1E1410] border border-[#D4AF7A] flex items-center justify-between overflow-hidden ${
                glint ? 'animate-gold-glint' : ''
              }`}
            >
              <button
                type="button"
                onClick={handleDecrement}
                aria-label={`Remove one pack of ${product.name}`}
                className="h-11 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#F5ECE2] hover:bg-[#2A1B14] cursor-pointer transition-colors duration-150 touch-press"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <motion.span
                key={ordinaryQty}
                initial={prefersReducedMotion ? false : { opacity: 0.6, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="text-xs font-semibold text-[#F5ECE2] tabular-nums px-1"
              >
                {ordinaryQty} {ordinaryQty === 1 ? 'pack' : 'packs'}
              </motion.span>
              <button
                type="button"
                onClick={handleAdd}
                aria-label={`Add one more pack of ${product.name}`}
                className="h-11 min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#D4AF7A] text-[#0D0907] hover:bg-[#DFBD8B] cursor-pointer transition-colors duration-150 touch-press"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              ref={addButtonRef}
              type="button"
              onClick={handleAdd}
              className="btn-gold w-full h-11 min-h-[44px] rounded-xl text-xs font-semibold tracking-[0.06em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add pack</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
