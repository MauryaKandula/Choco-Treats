import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { Plus, Minus, Eye, Sparkles, Heart, Check, MessageCircle } from 'lucide-react';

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
    pricingTier,
  } = useApp();
  const [selectedFilter, setSelectedFilter] = useState<
    'all' | 'coffee' | 'nuts' | 'fruits' | 'kunafa' | 'classic' | 'gifts'
  >('all');
  const [loadedImages, setLoadedImages] = useState<{ [id: string]: boolean }>({});

  const filteredProducts = products.filter((p) => {
    if (selectedFilter === 'all') return true;
    return p.category === selectedFilter;
  });

  const filterTabs: {
    id: 'all' | 'coffee' | 'nuts' | 'fruits' | 'kunafa' | 'classic' | 'gifts';
    label: string;
  }[] = [
    { id: 'all', label: 'All Creations' },
    { id: 'coffee', label: 'Coffee Tier (₹15/₹12)' },
    { id: 'nuts', label: 'Dry Fruits (₹20/₹15)' },
    { id: 'fruits', label: 'Berry Infusions (₹25/₹20)' },
    { id: 'kunafa', label: 'Kunafa Pastry (₹30/₹25)' },
    { id: 'classic', label: 'Classic Milk (₹15/₹12)' },
    { id: 'gifts', label: 'Gift Boxes (₹100+)' },
  ];

  return (
    <section className="relative py-14 sm:py-20 border-b border-[#D7BD96]/30 overflow-hidden">
      {/* Soft radial colour smudges */}
      <div
        className="smudge-blob-rose absolute top-10 -left-20 w-80 h-80 rounded-full"
        aria-hidden="true"
      />
      <div
        className="smudge-blob-caramel absolute bottom-10 -right-20 w-80 h-80 rounded-full"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-12 gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
              <span>The Handcrafted Collection</span>
              <span aria-hidden="true">·</span>
              <span>From ₹15 Single / ₹12 Bulk</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#362016] tracking-tight">
              Flavors & Tiered Confectionery Matrix
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4A2C1E]/80 max-w-2xl">
              Explore our Coffee Tier (₹15), Roasted Dry Fruits (₹20), Berry Infusions (₹25),
              Signature Kunafa Pastry (₹30), Classic Milk (₹15), and Curated Gift Boxes.
            </p>
          </div>

          {/* Touch-Friendly Horizontal Swipeable Filter Tabs (min-h 48px) */}
          <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex items-center gap-2 p-1.5 bg-[#EAD8C3]/50 backdrop-blur-xs rounded-2xl min-w-max border border-[#D7BD96]/30">
              {filterTabs.map((tab) => {
                const isActive = selectedFilter === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setSelectedFilter(tab.id)}
                    className={`min-h-[48px] px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#4A2C1E] text-[#FAF1E6] shadow-xs'
                        : 'text-[#4A2C1E] hover:text-[#7D4C35]'
                    }`}
                  >
                    {tab.label}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredProducts.map((product) => {
            const isInquiryOnly = !product.priceConfirmed || product.customerPrice <= 0;
            const custPrice = product.customerPrice ?? 20;
            const bulkPrice = product.bulkRetailPrice ?? 15;
            const activePrice = pricingTier === 'bulk' ? bulkPrice : custPrice;
            const isSaved = isInWishlist(product.id);
            const qtyInCart = getProductQuantity(product.id);
            const isImgLoaded = loadedImages[product.id];

            return (
              <div
                key={product.id}
                className="group flex flex-col soft-surface-card rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 transform-gpu"
              >
                {/* Product Image Slot with explicit aspect-[4/3] (CLS = 0) & warm caramel skeleton */}
                <div
                  className="relative aspect-[4/3] w-full bg-[#F5E9DA] overflow-hidden cursor-pointer"
                  onClick={() => setSelectedProductForModal(product)}
                >
                  {!isImgLoaded && (
                    <div
                      className="absolute inset-0 bg-[#E8D7C3]/40 animate-pulse"
                      aria-hidden="true"
                    />
                  )}
                  <img
                    src={product.image}
                    alt={product.imageAlt}
                    width={600}
                    height={450}
                    decoding="async"
                    onLoad={() => setLoadedImages((prev) => ({ ...prev, [product.id]: true }))}
                    className={`w-full h-full object-cover object-center transition-all duration-500 group-hover:scale-103 ${
                      isImgLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                    loading="lazy"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-[#362016]/45 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                  {/* Tier Indicator */}
                  <div className="absolute top-3 left-3 bg-[#362016]/90 text-[#FAF1E6] text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-md backdrop-blur-xs">
                    {product.tierLabel || product.unit}
                  </div>

                  {/* Wishlist Heart Button (Top Right, >=48px touch target) */}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(product.id);
                    }}
                    aria-pressed={isSaved}
                    aria-label={
                      isSaved
                        ? `Remove ${product.name} from wishlist`
                        : `Save ${product.name} to wishlist`
                    }
                    className={`absolute top-3 right-3 min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full shadow-md transition-all cursor-pointer ${
                      isSaved
                        ? 'bg-[#362016] text-[#D8BBB1] hover:bg-[#4A2C1E]'
                        : 'bg-[#FDF8F2]/95 hover:bg-white text-[#4A2C1E]'
                    }`}
                  >
                    <Heart
                      className={`w-5 h-5 transition-transform duration-200 ${
                        isSaved ? 'fill-[#D8BBB1] text-[#D8BBB1] scale-110' : ''
                      }`}
                    />
                  </motion.button>

                  {/* Quick View Button */}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProductForModal(product);
                    }}
                    className="absolute bottom-3 right-3 min-h-[48px] min-w-[48px] flex items-center justify-center bg-[#FDF8F2]/95 hover:bg-white text-[#4A2C1E] rounded-full shadow-md transition-all cursor-pointer"
                    aria-label={`View details for ${product.name}`}
                  >
                    <Eye className="w-5 h-5" />
                  </motion.button>

                  {qtyInCart > 0 && (
                    <div className="absolute bottom-3 left-3 bg-emerald-700 text-white text-[11px] font-bold font-mono px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>{qtyInCart} in Bag</span>
                    </div>
                  )}
                </div>

                {/* Card Content */}
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#7D4C35] font-medium uppercase tracking-wider mb-1.5">
                    <span>{product.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.unit}</span>
                  </div>

                  <h3
                    onClick={() => setSelectedProductForModal(product)}
                    className="text-xl sm:text-2xl font-bold font-serif-luxury text-[#362016] group-hover:text-[#7D4C35] transition-colors leading-snug cursor-pointer"
                  >
                    {product.name}
                  </h3>

                  <p className="mt-2 text-sm text-[#4A2C1E]/80 line-clamp-2 leading-relaxed flex-1">
                    {product.shortDescription}
                  </p>

                  {/* Flavor Notes */}
                  <div className="mt-4 pt-3 border-t border-[#D7BD96]/35 text-xs text-[#7D4C35] flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-[#4A2C1E]">Notes:</span>
                    {product.flavorNotes.map((note, idx) => (
                      <React.Fragment key={idx}>
                        <span>{note}</span>
                        {idx < product.flavorNotes.length - 1 && (
                          <span aria-hidden="true">·</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Price & Inline Stepper Row */}
                  <div className="mt-5 pt-3.5 border-t border-[#D7BD96]/35 flex items-center justify-between gap-3">
                    {isInquiryOnly ? (
                      <>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-[#362016]">
                            Price Pending
                          </span>
                          <span className="text-[11px] text-[#7D4C35]/90">
                            Inquiry only · Owner approval
                          </span>
                        </div>
                        <a
                          href={`https://wa.me/${businessConfig.whatsappNumber}?text=${encodeURIComponent(
                            `Hello ${businessConfig.ownerName}! I'd like to inquire about "${product.name}" on ${businessConfig.brandName}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[48px] inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold rounded-xl transition-all shadow-xs"
                        >
                          <MessageCircle className="w-4 h-4 text-[#C4A477]" />
                          <span>Inquire</span>
                        </a>
                      </>
                    ) : (
                      <>
                        <div className="flex flex-col">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-xl font-bold font-mono text-[#362016] tabular-nums">
                              {businessConfig.currencySymbol}{activePrice}
                            </span>
                            <span className="text-[11px] text-[#7D4C35] font-semibold">
                              {pricingTier === 'bulk' ? 'Bulk' : 'Single'}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#7D4C35]/90 font-mono tabular-nums">
                            {pricingTier === 'bulk'
                              ? `Single MRP: ₹${custPrice}`
                              : `Bulk / Retailer: ₹${bulkPrice}`}
                          </span>
                        </div>

                        {qtyInCart > 0 ? (
                          <div className="flex items-center border-2 border-[#4A2C1E] rounded-xl bg-[#FFFDF9] shadow-xs overflow-hidden">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.9 }}
                              onClick={() => updateQuantity(product.id, qtyInCart - 1)}
                              className="min-h-[48px] min-w-[44px] flex items-center justify-center text-[#4A2C1E] hover:bg-[#EAD8C3]/60 transition-colors cursor-pointer"
                              aria-label={`Decrease ${product.name} quantity`}
                            >
                              <Minus className="w-4 h-4" />
                            </motion.button>
                            <span className="px-2.5 text-sm font-bold font-mono text-[#362016] min-w-[28px] text-center tabular-nums">
                              {qtyInCart}
                            </span>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.9 }}
                              onClick={() => addToCart(product, 1)}
                              className="min-h-[48px] min-w-[44px] flex items-center justify-center bg-[#4A2C1E] text-[#FAF1E6] hover:bg-[#7D4C35] transition-colors cursor-pointer"
                              aria-label={`Increase ${product.name} quantity`}
                            >
                              <Plus className="w-4 h-4 text-[#D7BD96]" />
                            </motion.button>
                          </div>
                        ) : (
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => addToCart(product, 1)}
                            className="min-h-[48px] inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#4A2C1E] hover:bg-[#7D4C35] text-[#FAF1E6] text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-xs"
                          >
                            <Plus className="w-4 h-4 text-[#D7BD96]" />
                            <span>Add to Order</span>
                          </motion.button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom Moulds, Custom Recipes & Box Banner */}
        <div className="mt-12 sm:mt-16 p-6 sm:p-8 soft-surface-card rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#7D4C35] flex items-center justify-center text-[#FAF1E6] shrink-0">
              <Sparkles className="w-6 h-6 text-[#D7BD96]" />
            </div>
            <div>
              <h4 className="text-xl font-bold font-serif-luxury text-[#362016]">
                Bespoke 6-Pack (₹100 / ₹80 Bulk) & 12-Piece Gift Box (₹240 / ₹180 Bulk)
              </h4>
              <p className="text-xs sm:text-sm text-[#4A2C1E]/80 mt-0.5">
                Design a custom 6, 12, or 24-piece box, request one-time-use themed moulds, or tailor
                a custom chocolate recipe for your event.
              </p>
            </div>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setActiveTab('customize');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 bg-[#4A2C1E] hover:bg-[#7D4C35] text-[#FAF1E6] rounded-xl font-semibold text-xs uppercase tracking-wider transition-colors shrink-0 cursor-pointer shadow-xs flex items-center justify-center"
          >
            Open Custom Service Studio
          </motion.button>
        </div>
      </div>
    </section>
  );
};
