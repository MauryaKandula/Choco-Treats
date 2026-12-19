import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { ChocolateCategory } from '../../types/index.ts';
import { Plus, Minus, Eye, Heart, Check, MessageCircle, ArrowRight } from 'lucide-react';

export const FlavorShowcase: React.FC = () => {
  const {
    products,
    addToCart,
    updateQuantity,
    getProductQuantity,
    setSelectedProductForModal,
    businessConfig,
    setActiveTab,
    toggleWishlist,
    isInWishlist,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<ChocolateCategory>('all');
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});

  const categories: { id: ChocolateCategory; label: string }[] = [
    { id: 'all', label: 'All Packs' },
    { id: 'berries', label: 'Berries' },
    { id: 'nuts', label: 'Dry Fruits' },
    { id: 'white', label: 'White Chocolate' },
    { id: 'lollipops', label: 'Lollipops' },
    { id: 'coffee', label: 'Coffee' },
  ];

  const filteredProducts = products.filter(
    (p) => selectedCategory === 'all' || p.category === selectedCategory
  );

  return (
    <section className="relative py-16 sm:py-22 border-b border-[#C4A477]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Category Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#593829] font-semibold mb-2">
              Verified Pack Menu
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
              Featured Chocolates & Categories
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#382018]/80 max-w-xl">
              Every chocolate pack is crafted fresh in small batches. Browse by category or view
              regular and bulk pack pricing below.
            </p>
          </div>

          <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex items-center gap-1.5 p-1 bg-[#EFE4D4]/75 rounded-xl min-w-max border border-[#C4A477]/40">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    aria-pressed={isActive}
                    className={`min-h-[42px] px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#21130F] text-[#FAF5EC]'
                        : 'text-[#382018] hover:text-[#21130F]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Consistent Product Card Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredProducts.map((product) => {
            const isEnquiryOnly =
              !product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0;
            const isOutOfStock = product.stockQuantity <= 0;
            const isSaved = isInWishlist(product.id);
            const qtyInCart = getProductQuantity(product.id);
            const isImgLoaded = loadedImages[product.id];

            return (
              <motion.article
                key={product.id}
                layout
                className="group flex flex-col bg-[#FFFDF9] rounded-2xl border border-[#C4A477]/40 overflow-hidden transition-shadow duration-300 hover:shadow-lg"
              >
                {/* Authentic Product Photo */}
                <div
                  className="relative aspect-[4/3] w-full bg-[#EFE4D4] overflow-hidden cursor-pointer"
                  onClick={() => setSelectedProductForModal(product)}
                >
                  {!isImgLoaded && (
                    <div className="absolute inset-0 bg-[#EFE4D4] animate-pulse" aria-hidden="true" />
                  )}
                  <img
                    src={product.image}
                    alt={product.imageAlt}
                    width={800}
                    height={600}
                    decoding="async"
                    loading="lazy"
                    onLoad={() => setLoadedImages((prev) => ({ ...prev, [product.id]: true }))}
                    className={`w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-103 ${
                      isImgLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(product.id);
                    }}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
                    className={`absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full shadow-xs transition-colors cursor-pointer ${
                      isSaved
                        ? 'bg-[#21130F] text-[#C4A477]'
                        : 'bg-[#FAF5EC]/95 text-[#382018] hover:bg-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#C4A477]' : ''}`} />
                  </button>

                  {qtyInCart > 0 && (
                    <div className="absolute bottom-3 left-3 bg-[#21130F]/92 text-[#FAF5EC] text-[11px] font-semibold font-mono px-2.5 py-1 rounded-md flex items-center gap-1 tabular-nums">
                      <Check className="w-3.5 h-3.5 text-[#C4A477]" />
                      <span>{qtyInCart} in Bag</span>
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#593829] font-medium mb-1.5">
                    <span>{product.packLabel}</span>
                    <span
                      className={
                        isOutOfStock
                          ? 'text-rose-800 font-semibold'
                          : isEnquiryOnly
                          ? 'text-[#593829]'
                          : 'text-emerald-800'
                      }
                    >
                      {isOutOfStock
                        ? 'Out of stock'
                        : isEnquiryOnly
                        ? 'Enquire for mix'
                        : 'Fresh batch available'}
                    </span>
                  </div>

                  <h3
                    onClick={() => setSelectedProductForModal(product)}
                    className="text-xl sm:text-2xl font-bold font-serif-luxury text-[#21130F] group-hover:text-[#593829] transition-colors leading-snug cursor-pointer"
                  >
                    {product.name}
                  </h3>

                  <p className="mt-2 text-sm text-[#382018]/80 line-clamp-2 leading-relaxed flex-1">
                    {product.shortDescription}
                  </p>

                  {/* Pricing & Action Footer */}
                  <div className="mt-5 pt-4 border-t border-[#C4A477]/35 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-bold font-mono text-[#21130F] tabular-nums">
                          {businessConfig.currencySymbol}
                          {product.customerPrice}
                        </span>
                        <span className="text-xs text-[#593829]">/ {product.packLabel}</span>
                      </div>
                      <p className="text-[11px] text-[#593829] font-mono tabular-nums mt-0.5">
                        {typeof product.bulkRetailPrice === 'number' && !product.bulkPriceUnspecified
                          ? `Bulk: ₹${product.bulkRetailPrice}`
                          : 'Bulk: Enquire'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedProductForModal(product)}
                        aria-label={`View details for ${product.name}`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#C4A477]/50 text-[#382018] hover:bg-[#EFE4D4]/60 transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {isEnquiryOnly || isOutOfStock ? (
                        <a
                          href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                            `Hello Choco by Ammu! I would like to enquire about ${product.name} (${product.packLabel}).`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold rounded-xl transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#C4A477]" />
                          <span>Enquire</span>
                        </a>
                      ) : qtyInCart > 0 ? (
                        <div className="flex items-center border border-[#21130F] rounded-xl bg-white overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, qtyInCart - 1)}
                            className="min-h-[44px] min-w-[38px] flex items-center justify-center text-[#21130F] hover:bg-[#EFE4D4] cursor-pointer"
                            aria-label={`Decrease ${product.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-sm font-bold font-mono text-[#21130F] tabular-nums">
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(product, 1)}
                            className="min-h-[44px] min-w-[38px] flex items-center justify-center bg-[#21130F] text-[#FAF5EC] hover:bg-[#382018] cursor-pointer"
                            aria-label={`Increase ${product.name}`}
                          >
                            <Plus className="w-3.5 h-3.5 text-[#C4A477]" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(product, 1)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#C4A477]" />
                          <span>Add Pack</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* View Full Catalogue CTA */}
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE4D4]/70 border border-[#C4A477]/60 text-[#21130F] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <span>Explore Full Shop Catalogue</span>
            <ArrowRight className="w-4 h-4 text-[#593829]" />
          </button>
        </div>
      </div>
    </section>
  );
};
