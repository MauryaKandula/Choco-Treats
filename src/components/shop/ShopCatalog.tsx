import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { ChocolateCategory, ChocolateProduct } from '../../types/index.ts';
import {
  Search,
  Plus,
  Minus,
  Eye,
  ArrowUpDown,
  Heart,
  X,
  Check,
  MessageCircle,
} from 'lucide-react';
import { ProductDetailModal } from './ProductDetailModal.tsx';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name';

function scoreProductSearch(product: ChocolateProduct, rawQuery: string): number {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return 1;
  const tokens = query.split(/\s+/).filter(Boolean);
  const haystack = [
    product.name,
    product.packLabel,
    product.category,
    product.shortDescription,
    product.detailedDescription,
    product.flavorNotes.join(' '),
  ]
    .join(' ')
    .toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (product.name.toLowerCase().includes(token)) {
      score += 100;
    } else if (haystack.includes(token)) {
      score += 40;
    } else {
      return 0;
    }
  }
  return score;
}

export const ShopCatalog: React.FC = () => {
  const {
    products,
    addToCart,
    updateQuantity,
    getProductQuantity,
    selectedProductForModal,
    setSelectedProductForModal,
    businessConfig,
    setActiveTab,
    toggleWishlist,
    isInWishlist,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<ChocolateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const prefersReducedMotion = useReducedMotion();

  const categories: { id: ChocolateCategory; label: string }[] = [
    { id: 'all', label: 'All Packs' },
    { id: 'berries', label: 'Berries' },
    { id: 'nuts', label: 'Dry Fruits' },
    { id: 'white', label: 'White Chocolate' },
    { id: 'lollipops', label: 'Lollipops' },
    { id: 'coffee', label: 'Coffee' },
  ];

  const filteredProducts = useMemo(() => {
    const hasQuery = searchQuery.trim().length > 0;
    return products
      .filter((p) => selectedCategory === 'all' || p.category === selectedCategory)
      .map((product) => ({
        product,
        score: hasQuery ? scoreProductSearch(product, searchQuery) : 1,
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.product.customerPrice - b.product.customerPrice;
        if (sortBy === 'price-desc') return b.product.customerPrice - a.product.customerPrice;
        if (sortBy === 'name') return a.product.name.localeCompare(b.product.name);
        if (hasQuery && b.score !== a.score) return b.score - a.score;
        if (a.product.featured !== b.product.featured) return a.product.featured ? -1 : 1;
        return a.product.customerPrice - b.product.customerPrice;
      })
      .map((i) => i.product);
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.2em] text-[#593829] font-semibold mb-2">
              Handcrafted in Visakhapatnam · Verified Pack Menu
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
              Shop Artisan Chocolates
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#382018]/80 leading-relaxed">
              Choose from our verified chocolate packs below. Looking for event or retail bulk
              quantities? View our{' '}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('bulk');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="font-semibold text-[#21130F] underline underline-offset-4 cursor-pointer"
              >
                Bulk & Corporate Gifting
              </button>{' '}
              rate sheet.
            </p>
          </div>

          {businessConfig.bulkMinPacks && (
            <div className="px-4 py-3 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/50 text-xs text-[#382018]">
              Bulk pricing applies automatically on orders of{' '}
              <strong className="font-mono">{businessConfig.bulkMinPacks}+ packs</strong>.
            </div>
          )}
        </div>

        {/* Category Filter, Search & Sort Toolbar */}
        <div className="flex flex-col gap-4 pb-6 mb-8 border-b border-[#C4A477]/35">
          <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex items-center gap-1.5 p-1 bg-[#EFE4D4]/75 rounded-xl min-w-max border border-[#C4A477]/40">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[42px] px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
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

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#593829] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search chocolate packs"
                placeholder="Search berry, dry fruit, strips, lollipop, coffee..."
                className="w-full pl-10 pr-9 py-2.5 min-h-[46px] text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/55 text-[#21130F] placeholder:text-[#593829]/65"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#593829] hover:text-[#21130F] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#593829] absolute left-3.5 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="w-full sm:w-auto pl-9 pr-8 py-2.5 min-h-[46px] text-xs font-semibold bg-[#FFFDF9] rounded-xl border border-[#C4A477]/55 text-[#21130F] cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-[#FFFDF9] rounded-2xl border border-[#C4A477]/40 p-8">
            <p className="text-xl font-serif-luxury font-bold text-[#21130F] mb-2">
              No chocolate packs matched “{searchQuery.trim()}”
            </p>
            <p className="text-xs text-[#593829] mb-5">
              Try searching for Berry, Dry Fruit, White Chocolate Strips, Lollipop, or Coffee.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setSortBy('featured');
              }}
              className="min-h-[44px] px-5 py-2.5 bg-[#21130F] text-[#FAF5EC] rounded-xl text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            <AnimatePresence mode="popLayout">
              {filteredProducts.map((product) => {
                const isImgLoaded = loadedImages[product.id];
                const isEnquiryOnly =
                  !product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0;
                const isOutOfStock = product.stockQuantity <= 0;
                const isSaved = isInWishlist(product.id);
                const qtyInCart = getProductQuantity(product.id);

                return (
                  <motion.article
                    layout={!prefersReducedMotion}
                    key={product.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.22 }}
                    className="group flex flex-col bg-[#FFFDF9] rounded-2xl border border-[#C4A477]/40 overflow-hidden transition-shadow duration-300 hover:shadow-lg"
                  >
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
                        aria-label={isSaved ? `Remove ${product.name}` : `Save ${product.name}`}
                        className={`absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full shadow-xs cursor-pointer ${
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
                            ? 'Flavour mix TBC · Enquire'
                            : `${product.stockQuantity} packs ready`}
                        </span>
                      </div>

                      <h2
                        onClick={() => setSelectedProductForModal(product)}
                        className="text-xl sm:text-2xl font-bold font-serif-luxury text-[#21130F] group-hover:text-[#593829] transition-colors leading-snug cursor-pointer"
                      >
                        {product.name}
                      </h2>

                      <p className="mt-2 text-sm text-[#382018]/80 line-clamp-2 leading-relaxed flex-1">
                        {product.shortDescription}
                      </p>

                      {product.clarificationNote && (
                        <p className="mt-2.5 text-[11px] text-[#593829] bg-[#FAF5EC] border border-[#C4A477]/45 rounded-lg p-2.5 leading-relaxed">
                          {product.clarificationNote}
                        </p>
                      )}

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
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#C4A477]/50 text-[#382018] hover:bg-[#EFE4D4]/60 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {isEnquiryOnly || isOutOfStock ? (
                            <a
                              href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                                `Hello Choco by Ammu! I'd like to enquire about "${product.name}" (${product.packLabel}).`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold rounded-xl"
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
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold rounded-xl cursor-pointer"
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
            </AnimatePresence>
          </div>
        )}
      </div>

      {selectedProductForModal && (
        <ProductDetailModal
          product={selectedProductForModal}
          onClose={() => setSelectedProductForModal(null)}
        />
      )}
    </div>
  );
};
