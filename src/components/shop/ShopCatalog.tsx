import React, { useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { ChocolateCategory, ChocolateProduct } from '../../types/index.ts';
import { Search, ArrowUpDown, X, RefreshCw } from 'lucide-react';
import { ProductDetailModal } from './ProductDetailModal.tsx';
import { ProductCard } from './ProductCard.tsx';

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
    catalogStatus,
    catalogError,
    refreshServerData,
    selectedProductForModal,
    setSelectedProductForModal,
    businessConfig,
    setActiveTab,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<ChocolateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const prefersReducedMotion = useReducedMotion();

  const categories: { id: ChocolateCategory; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'berries', label: 'Berries' },
    { id: 'nuts', label: 'Dry Fruits' },
    { id: 'white', label: 'White' },
    { id: 'lollipops', label: 'Lollipops' },
    { id: 'coffee', label: 'Coffee' },
  ];

  const publishedProducts = useMemo(
    () => products.filter((p) => p.isActive && p.publishState === 'published'),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const hasQuery = searchQuery.trim().length > 0;
    return publishedProducts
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
  }, [publishedProducts, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="pt-4 pb-14 sm:pt-6 sm:pb-20">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        {/* Compact Above-the-Fold Header so first card + Add pack sit visible immediately */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-3 sm:mb-4">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl sm:text-4xl font-serif-luxury font-medium text-[#F5ECE2] tracking-tight">
              Shop Chocolates
            </h1>
            <span className="text-xs text-[#B39F8D] hidden sm:inline">
              Whole-pack pricing · Visakhapatnam
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('bulk');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-xs font-medium text-[#D4AF7A] hover:underline cursor-pointer min-h-[36px] inline-flex items-center"
          >
            {businessConfig.bulkMinPacks
              ? `Bulk rates (${businessConfig.bulkMinPacks}+ packs)`
              : 'Bulk & event rates'}
          </button>
        </div>

        {/* Compact Single-Band Category + Search + Sort Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 pb-4 mb-4 sm:mb-6 border-b border-[rgba(215,189,150,0.14)]">
          {/* Category Chips with scoped layoutId */}
          <div className="overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
            <div className="inline-flex items-center gap-1 p-1 bg-[#17100D] rounded-xl border border-[rgba(215,189,150,0.14)] min-w-max">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    aria-pressed={isSelected}
                    className={`relative min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected ? 'text-[#0D0907]' : 'text-[#B39F8D] hover:text-[#F5ECE2]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="shop-category-indicator"
                        className="absolute inset-0 bg-[#D4AF7A] rounded-lg"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.01 }
                            : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
                        }
                      />
                    )}
                    <span className="relative z-10">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search + Sort */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 lg:w-64">
              <Search className="w-4 h-4 text-[#B39F8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search chocolate packs"
                placeholder="Search flavours..."
                className="w-full pl-9 pr-8 py-2 min-h-[42px] text-xs sm:text-sm bg-[#17100D] rounded-xl border border-[rgba(215,189,150,0.18)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-[#B39F8D] hover:text-[#F5ECE2] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#B39F8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="pl-8 pr-6 py-2 min-h-[42px] text-xs font-medium bg-[#17100D] rounded-xl border border-[rgba(215,189,150,0.18)] text-[#F5ECE2] cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low</option>
                <option value="price-desc">Price: High</option>
                <option value="name">Name: A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Quiet Live Connection Retry Notice if offline */}
        {catalogStatus === 'error' && catalogError && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-[#1E1410] border border-[rgba(215,189,150,0.24)] flex flex-wrap items-center justify-between gap-3 text-xs text-[#B39F8D]">
            <span>{catalogError}</span>
            <button
              type="button"
              onClick={() => refreshServerData()}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[rgba(215,189,150,0.3)] text-[#D4AF7A] hover:bg-[#241812] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {catalogStatus === 'loading' && publishedProducts.length === 0 ? (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.12)] overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[#1E1410] animate-pulse" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 w-3/4 bg-[#241812] rounded animate-pulse" />
                  <div className="h-3 w-1/2 bg-[#241812] rounded animate-pulse" />
                  <div className="h-11 w-full bg-[#241812] rounded-xl animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-14 bg-[#17100D] rounded-2xl border border-[rgba(215,189,150,0.14)] p-6">
            <p className="text-xl font-serif-luxury font-medium text-[#F5ECE2] mb-2">
              {publishedProducts.length === 0
                ? 'Our chocolate menu is currently refreshing.'
                : `No packs matched “${searchQuery.trim() || selectedCategory}”`}
            </p>
            <p className="text-xs text-[#B39F8D] mb-5">
              {publishedProducts.length === 0
                ? 'Please check back shortly or message our studio directly.'
                : 'Try searching for Berry, Dry Fruit, Strips, Lollipop, or Coffee.'}
            </p>
            {publishedProducts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setSortBy('featured');
                }}
                className="btn-gold min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
            {filteredProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 4} />
            ))}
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
