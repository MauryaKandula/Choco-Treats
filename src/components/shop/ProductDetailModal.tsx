import React, { useState, useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { ChocolateProduct } from '../../types/index.ts';
import { WRAPPER_OPTIONS } from '../../data/chocolates.ts';
import { X, Plus, Minus, ShoppingBag, ShieldAlert, Sparkles, Heart, MessageCircle } from 'lucide-react';

interface Props {
  product: ChocolateProduct;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<Props> = ({ product, onClose }) => {
  const { addToCart, businessConfig, toggleWishlist, isInWishlist } = useApp();
  const prefersReducedMotion = useReducedMotion();
  const [quantity, setQuantity] = useState(1);
  const [selectedWrapper, setSelectedWrapper] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  // Show gallery thumbnails ONLY when multiple distinct verified photos exist
  const distinctGallery = Array.from(
    new Set(
      (product.galleryImages && product.galleryImages.length > 0
        ? product.galleryImages
        : [product.image]
      ).filter(Boolean)
    )
  );

  useEffect(() => {
    setActiveImageIndex(0);
    setQuantity(1);
    setSelectedWrapper('');
    setCustomNote('');
  }, [product.id]);

  // Body scroll lock, Escape to close, and focus restoration
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const activeImageSrc = distinctGallery[activeImageIndex] || product.image;
  const isInquiryOnly =
    !product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0;
  const isOutOfStock = product.stockQuantity <= 0;
  const isSaved = isInWishlist(product.id);

  const inquiryHref = `${businessConfig.whatsappUrl}?text=${encodeURIComponent(
    `Hello Choco by Ammu! I saw "${product.name}" (${product.packLabel}) on chocobyammu.com and would like to enquire about ordering and availability.`
  )}`;

  const handleAdd = () => {
    if (isInquiryOnly || isOutOfStock) return;
    const ok = addToCart(
      product,
      quantity,
      selectedWrapper || undefined,
      customNote.trim() || undefined
    );
    if (ok) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-[50] overflow-y-auto bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="relative bg-[#17100D] rounded-t-3xl sm:rounded-2xl max-w-2xl w-full border border-[rgba(215,189,150,0.22)] shadow-2xl overflow-hidden my-0 sm:my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[rgba(215,189,150,0.3)] rounded-full mx-auto my-2.5 sm:hidden" />

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0D0907]/85 border border-[rgba(215,189,150,0.24)] text-[#F5ECE2] hover:border-[#D4AF7A] cursor-pointer"
          aria-label="Close product details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left Column: Clean Studio Photo & Optional Multi-Photo Strip */}
          <div className="flex flex-col bg-[#120C0A]">
            <div className="relative aspect-[4/3] md:aspect-auto md:flex-1 min-h-[240px] overflow-hidden">
              <img
                src={activeImageSrc}
                alt={product.imageAlt}
                width={1000}
                height={750}
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </div>

            {distinctGallery.length > 1 && (
              <div className="flex items-center gap-2 p-3 bg-[#120C0A] border-t border-[rgba(215,189,150,0.14)]">
                {distinctGallery.map((imgSrc, idx) => (
                  <button
                    key={`${product.id}-gal-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View photo ${idx + 1} of ${product.name}`}
                    className={`w-16 h-12 rounded-lg overflow-hidden border-2 cursor-pointer shrink-0 ${
                      activeImageIndex === idx
                        ? 'border-[#D4AF7A] opacity-100'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt={`${product.name} photo ${idx + 1}`}
                      width={120}
                      height={90}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Verified Pack Details */}
          <div className="p-5 sm:p-6 flex flex-col justify-between max-h-[75vh] md:max-h-[85vh] overflow-y-auto">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#B39F8D] mb-1.5">
                <span>{product.packLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{product.sku}</span>
                <span aria-hidden="true">·</span>
                <span className={isOutOfStock ? 'text-[#E28B82]' : 'text-[#D4AF7A]'}>
                  {isOutOfStock
                    ? 'Sold out'
                    : isInquiryOnly
                      ? 'Enquiry only'
                      : `${product.stockQuantity} packs ready`}
                </span>
              </div>

              <h2
                id="product-modal-title"
                className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2] leading-tight"
              >
                {product.name}
              </h2>

              {/* Pricing Card */}
              <div className="mt-3 mb-4 p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.16)] flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#B39F8D] block">
                    Whole Pack ({product.packLabel})
                  </span>
                  <span className="text-xl font-semibold text-[#D4AF7A] tabular-nums">
                    {businessConfig.currencySymbol}
                    {product.customerPrice}
                  </span>
                </div>
                <div className="h-8 w-px bg-[rgba(215,189,150,0.16)]" />
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#B39F8D] block">
                    Bulk Pack Rate
                  </span>
                  {typeof product.bulkRetailPrice === 'number' && !product.bulkPriceUnspecified ? (
                    <span className="text-lg font-medium text-[#F5ECE2] tabular-nums">
                      {businessConfig.currencySymbol}
                      {product.bulkRetailPrice}
                    </span>
                  ) : (
                    <span className="text-xs text-[#B39F8D]">On enquiry</span>
                  )}
                </div>
              </div>

              {product.clarificationNote && (
                <div className="mb-4 p-3 rounded-xl bg-[#241812] border border-[#D4AF7A]/35 text-xs text-[#F5ECE2] leading-relaxed">
                  {product.clarificationNote}
                </div>
              )}

              <p className="text-sm text-[#B39F8D] leading-relaxed mb-4">
                {product.detailedDescription}
              </p>

              {/* Ingredients & Allergens */}
              <div className="mb-5 p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] text-xs space-y-2">
                <div className="flex items-start gap-2 text-[#F5ECE2]">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF7A] shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-medium text-[#D4AF7A]">Ingredients:</strong>{' '}
                    {product.ingredientsSummary}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-[#B39F8D]">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#C99C76] shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-medium text-[#F5ECE2]">Allergens:</strong>{' '}
                    {product.allergens.join(', ')}
                  </span>
                </div>
              </div>

              {!isInquiryOnly && !isOutOfStock && (
                <div className="space-y-3 mb-4">
                  <div>
                    <label
                      htmlFor="modal-wrapper-select"
                      className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF7A] mb-1.5"
                    >
                      Wrapper Preference (Optional · ₹0)
                    </label>
                    <select
                      id="modal-wrapper-select"
                      value={selectedWrapper}
                      onChange={(e) => setSelectedWrapper(e.target.value)}
                      className="w-full px-3 py-2.5 min-h-[44px] text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
                    >
                      <option value="">Standard studio packaging</option>
                      {WRAPPER_OPTIONS.map((w) => (
                        <option key={w.id} value={w.name}>
                          {w.name} ({w.foilType})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="modal-custom-note"
                      className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF7A] mb-1.5"
                    >
                      Note for this pack (Optional)
                    </label>
                    <input
                      id="modal-custom-note"
                      type="text"
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      maxLength={120}
                      placeholder="e.g. Ribbon colour or allergy note"
                      className="w-full px-3 py-2.5 min-h-[44px] text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-[rgba(215,189,150,0.14)] flex items-center gap-2.5">
              {!isInquiryOnly && !isOutOfStock && (
                <div className="flex items-center border border-[rgba(215,189,150,0.24)] rounded-xl bg-[#120C0A]">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#F5ECE2] hover:bg-[#1E1410] rounded-l-xl cursor-pointer touch-press"
                    aria-label="Decrease packs"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <motion.span
                    key={quantity}
                    initial={prefersReducedMotion ? false : { opacity: 0.65, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="px-2.5 text-sm font-semibold text-[#F5ECE2] tabular-nums"
                  >
                    {quantity}
                  </motion.span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(product.stockQuantity, quantity + 1))}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#F5ECE2] hover:bg-[#1E1410] rounded-r-xl cursor-pointer touch-press"
                    aria-label="Increase packs"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Remove from saved' : 'Save pack'}
                className={`min-h-[46px] min-w-[46px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                  isSaved
                    ? 'bg-[#241812] border-[#D4AF7A] text-[#D4AF7A]'
                    : 'bg-[#120C0A] border-[rgba(215,189,150,0.22)] text-[#F5ECE2] hover:border-[#D4AF7A]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#D4AF7A]' : ''}`} />
              </button>

              {isOutOfStock ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 min-h-[46px] py-3 px-4 bg-[#120C0A] border border-[rgba(215,189,150,0.14)] text-[#B39F8D] text-xs font-medium rounded-xl opacity-65 cursor-not-allowed"
                >
                  Sold out
                </button>
              ) : isInquiryOnly ? (
                <a
                  href={inquiryHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold flex-1 min-h-[46px] py-3 px-4 text-xs font-semibold rounded-xl flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Enquire via WhatsApp</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleAdd}
                  className="btn-gold flex-1 min-h-[46px] py-3 px-4 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span className="tabular-nums">
                    Add {quantity} {quantity === 1 ? 'pack' : 'packs'} ·{' '}
                    {businessConfig.currencySymbol}
                    {product.customerPrice * quantity}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
