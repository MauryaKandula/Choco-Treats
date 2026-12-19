import React, { useState, useEffect } from 'react';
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
  const [quantity, setQuantity] = useState(1);
  const [selectedWrapper, setSelectedWrapper] = useState(WRAPPER_OPTIONS[0].name);
  const [customNote, setCustomNote] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const gallery =
    product.galleryImages && product.galleryImages.length > 0
      ? product.galleryImages
      : [product.image];

  useEffect(() => {
    setActiveImageIndex(0);
  }, [product.id]);

  const activeImageSrc = gallery[activeImageIndex] || product.image;
  const isInquiryOnly =
    !product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0;
  const isOutOfStock = product.stockQuantity <= 0;
  const isSaved = isInWishlist(product.id);

  const inquiryHref = `${businessConfig.whatsappUrl}?text=${encodeURIComponent(
    `Hello Choco by Ammu! I saw "${product.name}" (${product.packLabel}) on chocobyammu.com and would like to enquire about ordering, bulk pricing, and availability.`
  )}`;

  const handleAdd = () => {
    if (isInquiryOnly || isOutOfStock) return;
    addToCart(product, quantity, selectedWrapper, customNote);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#21130F]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative bg-[#FAF5EC] rounded-t-3xl sm:rounded-2xl max-w-2xl w-full border border-[#C4A477]/50 shadow-2xl overflow-hidden my-0 sm:my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1.5 bg-[#C4A477]/55 rounded-full mx-auto my-2.5 sm:hidden" />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full bg-[#FAF5EC]/95 text-[#21130F] hover:bg-[#EFE4D4] shadow-xs cursor-pointer"
          aria-label="Close product details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left Column: Authentic Studio Photo & Gallery */}
          <div className="flex flex-col bg-[#EFE4D4]">
            <div className="relative h-64 sm:h-72 md:flex-1 min-h-[260px] overflow-hidden">
              <img
                src={activeImageSrc}
                alt={product.imageAlt}
                width={1200}
                height={900}
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-2 p-3 bg-[#EFE4D4] border-t border-[#C4A477]/40">
                {gallery.map((imgSrc, idx) => (
                  <button
                    key={`${product.id}-gal-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View photo ${idx + 1} of ${product.name}`}
                    className={`w-16 h-12 rounded-lg overflow-hidden border-2 cursor-pointer shrink-0 ${
                      activeImageIndex === idx
                        ? 'border-[#21130F] opacity-100'
                        : 'border-transparent opacity-70 hover:opacity-100'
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
          <div className="p-5 sm:p-7 flex flex-col justify-between max-h-[75vh] md:max-h-[85vh] overflow-y-auto">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#593829] font-semibold mb-1.5">
                <span>{product.packLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{product.sku}</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold font-serif-luxury text-[#21130F] leading-tight">
                {product.name}
              </h2>

              {/* Verified Regular & Bulk Pack Pricing */}
              <div className="mt-3 mb-4 p-3.5 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/45 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#593829] block font-semibold">
                    Regular ({product.packLabel})
                  </span>
                  <span className="text-xl font-bold font-mono text-[#21130F] tabular-nums">
                    {businessConfig.currencySymbol}
                    {product.customerPrice}
                  </span>
                </div>
                <div className="h-8 w-px bg-[#C4A477]/40" />
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-[#593829] block font-semibold">
                    Bulk Pack Price
                  </span>
                  {typeof product.bulkRetailPrice === 'number' && !product.bulkPriceUnspecified ? (
                    <span className="text-lg font-bold font-mono text-[#593829] tabular-nums">
                      {businessConfig.currencySymbol}
                      {product.bulkRetailPrice}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[#593829]">Enquire on WhatsApp</span>
                  )}
                </div>
              </div>

              {product.clarificationNote && (
                <div className="mb-4 p-3 rounded-xl bg-[#FFFDF9] border border-[#B98459]/60 text-xs text-[#382018] leading-relaxed">
                  <strong>Clarification Note:</strong> {product.clarificationNote}
                </div>
              )}

              <p className="text-sm text-[#382018]/85 leading-relaxed mb-4">
                {product.detailedDescription}
              </p>

              {/* Honest Ingredients & Allergen Notice */}
              <div className="mb-5 p-3.5 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/35 text-xs space-y-1.5">
                <div className="flex items-start gap-2 text-[#382018]">
                  <Sparkles className="w-3.5 h-3.5 text-[#593829] shrink-0 mt-0.5" />
                  <span>
                    <strong>Ingredients:</strong> {product.ingredientsSummary}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-[#593829]">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#593829] shrink-0 mt-0.5" />
                  <span>
                    <strong>Allergens:</strong> {product.allergens.join(', ')}
                  </span>
                </div>
              </div>

              {!isInquiryOnly && (
                <>
                  <div className="mb-3.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#382018] mb-1.5">
                      Packaging / Wrapper Preference
                    </label>
                    <select
                      value={selectedWrapper}
                      onChange={(e) => setSelectedWrapper(e.target.value)}
                      className="w-full px-3 py-2.5 min-h-[44px] text-xs bg-white rounded-xl border border-[#C4A477]/55 text-[#21130F]"
                    >
                      {WRAPPER_OPTIONS.map((w) => (
                        <option key={w.id} value={w.name}>
                          {w.name} ({w.foilType})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs font-semibold text-[#382018] mb-1">
                      Special Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      placeholder="e.g. Gift ribbon colour or allergen note"
                      className="w-full px-3 py-2.5 min-h-[44px] text-xs bg-white rounded-xl border border-[#C4A477]/55 text-[#21130F]"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Footer Action Row */}
            <div className="pt-4 border-t border-[#C4A477]/35 flex items-center gap-2.5">
              {!isInquiryOnly && !isOutOfStock && (
                <div className="flex items-center border border-[#C4A477]/55 rounded-xl bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="min-h-[44px] min-w-[38px] flex items-center justify-center hover:bg-[#FAF5EC] text-[#21130F] cursor-pointer"
                    aria-label="Decrease packs"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-2.5 text-sm font-bold font-mono text-[#21130F] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(product.stockQuantity, quantity + 1))}
                    className="min-h-[44px] min-w-[38px] flex items-center justify-center hover:bg-[#FAF5EC] text-[#21130F] cursor-pointer"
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
                className={`min-h-[46px] min-w-[46px] rounded-xl border flex items-center justify-center cursor-pointer ${
                  isSaved
                    ? 'bg-[#21130F] border-[#21130F] text-[#C4A477]'
                    : 'bg-white border-[#C4A477]/55 text-[#21130F] hover:bg-[#EFE4D4]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#C4A477]' : ''}`} />
              </button>

              {isInquiryOnly || isOutOfStock ? (
                <a
                  href={inquiryHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[46px] py-3 px-4 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold rounded-xl flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4 text-[#C4A477]" />
                  <span>Enquire via WhatsApp</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 min-h-[46px] py-3 px-4 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#C4A477]" />
                  <span>
                    Add {quantity} {quantity === 1 ? 'Pack' : 'Packs'} ({businessConfig.currencySymbol}
                    {product.customerPrice * quantity})
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
