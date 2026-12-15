import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { ChocolateCategory, ChocolateProduct } from '../../types/index.ts';
import {
  Search,
  Plus,
  Minus,
  Eye,
  Sparkles,
  ArrowUpDown,
  Heart,
  X,
  Check,
  MessageCircle,
} from 'lucide-react';
import { ProductDetailModal } from './ProductDetailModal.tsx';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name';

/**
 * Bounded Levenshtein edit distance for typo-tolerant word matching
 */
function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 99;

  const matrix: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + cost);
      }
    }
  }
  return matrix[a.length][b.length];
}

function subsequenceScore(token: string, target: string): number {
  if (token.length < 2 || token.length > target.length) return 0;
  let tIdx = 0;
  let firstMatch = -1;
  let lastMatch = -1;

  for (let i = 0; i < target.length && tIdx < token.length; i++) {
    if (target[i] === token[tIdx]) {
      if (firstMatch === -1) firstMatch = i;
      lastMatch = i;
      tIdx++;
    }
  }

  if (tIdx < token.length) return 0;
  const span = lastMatch - firstMatch + 1;
  const density = token.length / span;
  return density >= 0.5 ? Math.round(density * 35) : 0;
}

function scoreTokenInField(token: string, fieldText: string): number {
  const normalizedField = fieldText.toLowerCase();
  if (!normalizedField) return 0;

  const exactIndex = normalizedField.indexOf(token);
  if (exactIndex !== -1) {
    const isWordStart = exactIndex === 0 || /[\s\-/,(&]/.test(normalizedField[exactIndex - 1]);
    return isWordStart ? 100 : 75;
  }

  const words = normalizedField.split(/[\s\-/,(&).]+/).filter(Boolean);
  let bestWordScore = 0;

  for (const word of words) {
    if (word.startsWith(token)) {
      bestWordScore = Math.max(bestWordScore, 90);
      continue;
    }

    if (token.length >= 3 && word.length >= 3) {
      const maxAllowedDist = token.length >= 6 ? 2 : 1;
      const candidate = word.length > token.length + 1 ? word.slice(0, token.length + 1) : word;
      const dist = levenshteinDistance(token, candidate);
      if (dist <= maxAllowedDist) {
        bestWordScore = Math.max(bestWordScore, dist === 1 ? 65 : 48);
        continue;
      }
    }

    if (token.length >= 3) {
      const subScore = subsequenceScore(token, word);
      if (subScore > 0) {
        bestWordScore = Math.max(bestWordScore, subScore);
      }
    }
  }

  return bestWordScore;
}

function computeProductFuzzyScore(product: ChocolateProduct, rawQuery: string): number {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return 1;

  const tokens = query.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 1;

  const nameText = product.name;
  const shortDescText = product.shortDescription;
  const detailedDescText = product.detailedDescription;
  const notesText = product.flavorNotes.join(' ');
  const extraText = `${product.category} ${product.tierLabel || ''} ${product.ingredientsSummary} ${product.unit}`;

  let totalScore = 0;

  for (const token of tokens) {
    const nameScore = scoreTokenInField(token, nameText) * 3.0;
    const shortDescScore = scoreTokenInField(token, shortDescText) * 1.8;
    const detailedDescScore = scoreTokenInField(token, detailedDescText) * 1.3;
    const notesScore = scoreTokenInField(token, notesText) * 2.2;
    const extraScore = scoreTokenInField(token, extraText) * 1.0;

    const bestTokenScore = Math.max(
      nameScore,
      shortDescScore,
      detailedDescScore,
      notesScore,
      extraScore
    );

    if (bestTokenScore === 0) {
      return 0;
    }

    totalScore += bestTokenScore;
  }

  return totalScore;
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
    wishlistIds,
    toggleWishlist,
    isInWishlist,
    openWishlist,
    pricingTier,
    setPricingTier,
    cartSavings,
    cartCount,
    openCart,
  } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<ChocolateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [loadedImages, setLoadedImages] = useState<{ [id: string]: boolean }>({});
  const prefersReducedMotion = useReducedMotion();

  const bulkProgress = Math.min(100, Math.round((cartCount / 12) * 100));
  const piecesRemainingForBulk = Math.max(0, 12 - cartCount);

  const categories: { id: ChocolateCategory; label: string; badge?: string }[] = [
    { id: 'all', label: 'All Creations' },
    { id: 'coffee', label: 'Coffee Tier', badge: '₹15 / ₹12' },
    { id: 'nuts', label: 'Roasted Dry Fruits', badge: '₹20 / ₹15' },
    { id: 'fruits', label: 'Fruit Infusions', badge: '₹25 / ₹20' },
    { id: 'kunafa', label: 'Signature Kunafa', badge: '₹30 / ₹25' },
    { id: 'classic', label: 'Classic Heritage', badge: '₹15 / ₹12' },
    { id: 'gifts', label: 'Gift Boxes & Custom', badge: '₹100+' },
  ];

  const filteredProducts = useMemo(() => {
    const hasQuery = searchQuery.trim().length > 0;

    const scored = products
      .filter((p) => selectedCategory === 'all' || p.category === selectedCategory)
      .map((product) => ({
        product,
        score: hasQuery ? computeProductFuzzyScore(product, searchQuery) : 1,
      }))
      .filter((item) => item.score > 0);

    return scored
      .sort((itemA, itemB) => {
        const a = itemA.product;
        const b = itemB.product;
        const aInquiry = !a.priceConfirmed || a.customerPrice <= 0;
        const bInquiry = !b.priceConfirmed || b.customerPrice <= 0;
        const priceA =
          pricingTier === 'bulk' ? a.bulkRetailPrice ?? 15 : a.customerPrice ?? 20;
        const priceB =
          pricingTier === 'bulk' ? b.bulkRetailPrice ?? 15 : b.customerPrice ?? 20;

        if (sortBy === 'price-asc') {
          if (aInquiry !== bInquiry) return aInquiry ? 1 : -1;
          return priceA - priceB || itemB.score - itemA.score || a.name.localeCompare(b.name);
        }
        if (sortBy === 'price-desc') {
          if (aInquiry !== bInquiry) return aInquiry ? 1 : -1;
          return priceB - priceA || itemB.score - itemA.score || a.name.localeCompare(b.name);
        }
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        }
        if (hasQuery && itemB.score !== itemA.score) {
          return itemB.score - itemA.score;
        }
        if (a.isExperimental !== b.isExperimental) return a.isExperimental ? 1 : -1;
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return 0;
      })
      .map((item) => item.product);
  }, [products, selectedCategory, searchQuery, sortBy, pricingTier]);

  return (
    <div className="relative py-10 sm:py-16 overflow-hidden">
      {/* Soft ambient colour smudges for blended warmth */}
      <div className="smudge-blob-caramel absolute -top-24 -left-24 w-96 h-96 rounded-full" aria-hidden="true" />
      <div className="smudge-blob-rose absolute top-1/3 -right-24 w-96 h-96 rounded-full" aria-hidden="true" />
      <div className="smudge-blob-cocoa absolute bottom-12 left-1/4 w-96 h-96 rounded-full" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Page Header + Live Pricing Tier Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
              <span>Bespoke Confectionery by {businessConfig.ownerName}</span>
              <span aria-hidden="true">·</span>
              <span>Smart Tiered Pricing</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold font-serif-luxury text-[#362016] tracking-tight">
              Our Chocolate Collection
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#4A2C1E]/80 leading-relaxed">
              Handcrafted in small batches with pure cocoa butter, roasted dry fruits, berry
              infusions, and crispy kataifi kunafa pastry. Tap <strong className="text-[#362016]">+</strong> on any card to build your bag instantly.
            </p>
          </div>

          {/* Interactive Single vs Bulk Tier Switcher + Progress Tracker */}
          <div className="soft-surface-card p-3 rounded-2xl border border-[#D7BD96]/55 flex flex-col gap-2.5 shrink-0 min-w-[290px] sm:min-w-[340px]">
            <div className="grid grid-cols-2 gap-1.5 bg-[#EAD8C3]/50 p-1 rounded-xl">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setPricingTier('customer')}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  pricingTier === 'customer'
                    ? 'bg-[#4A2C1E] text-[#FAF1E6] shadow-xs'
                    : 'text-[#4A2C1E] hover:text-[#7D4C35]'
                }`}
              >
                Individual / Customer Rate
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setPricingTier('bulk')}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  pricingTier === 'bulk'
                    ? 'bg-emerald-800 text-[#FAF1E6] shadow-xs'
                    : 'text-[#4A2C1E] hover:text-[#7D4C35]'
                }`}
              >
                Bulk / Retailer (12+ pcs)
              </motion.button>
            </div>

            {/* Live 12-Piece Bulk Unlock Progress Bar */}
            <div className="px-1">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-medium text-[#4A2C1E]">
                  {piecesRemainingForBulk === 0 ? (
                    <span className="text-emerald-800 font-semibold">
                      Bulk Tier Unlocked ({cartCount} items)!
                    </span>
                  ) : (
                    <span>
                      Add <strong className="font-mono text-[#362016]">{piecesRemainingForBulk}</strong> more for auto Bulk Rate
                    </span>
                  )}
                </span>
                {cartSavings > 0 && (
                  <button
                    type="button"
                    onClick={openCart}
                    className="font-mono font-bold text-emerald-800 hover:underline cursor-pointer"
                  >
                    Save ₹{cartSavings} →
                  </button>
                )}
              </div>
              <div className="w-full h-1.5 bg-[#EAD8C3] rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${bulkProgress}%` }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className={`h-full rounded-full ${
                    piecesRemainingForBulk === 0 ? 'bg-emerald-600' : 'bg-[#885137]'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar: Category Filters (Swipeable 48px pills), Real-Time Fuzzy Search Bar & Sort Dropdown */}
        <div className="flex flex-col gap-4 pb-6 mb-6 border-b border-[#D7BD96]/40">
          {/* Category Filter Buttons with smooth touch scroll & min-h-[48px] */}
          <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="flex items-center gap-2 p-1.5 bg-[#EAD8C3]/50 backdrop-blur-xs rounded-2xl min-w-max border border-[#D7BD96]/30">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <motion.button
                    key={cat.id}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setSelectedCategory(cat.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[48px] px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      isSelected
                        ? 'bg-[#4A2C1E] text-[#FAF1E6] shadow-xs'
                        : 'text-[#4A2C1E] hover:text-[#7D4C35]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    {cat.badge && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                          isSelected
                            ? 'bg-[#FAF1E6]/15 text-[#D7BD96]'
                            : 'bg-[#FFFDF9]/80 text-[#7D4C35]'
                        }`}
                      >
                        {cat.badge}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Search, Sort & Saved Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Real-Time Fuzzy Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#7D4C35] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchQuery) {
                    setSearchQuery('');
                  }
                }}
                aria-label="Fuzzy search chocolates by name, description, or flavor notes"
                placeholder="Search flavors (e.g. coffee, badam, raspberry, kunafa)..."
                className="w-full pl-10 pr-9 py-2.5 min-h-[48px] text-xs sm:text-sm bg-[#FFFDF9]/90 backdrop-blur-xs rounded-xl border border-[#D7BD96]/50 text-[#362016] placeholder:text-[#7D4C35]/65 focus:ring-2 focus:ring-[#885137]/40 focus:border-[#885137] transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#7D4C35] hover:text-[#362016] hover:bg-[#EAD8C3]/50 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {/* Sort Dropdown */}
              <div className="relative flex items-center flex-1 sm:flex-initial">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#7D4C35] absolute left-3.5 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort products by price or name"
                  className="w-full sm:w-auto pl-9 pr-8 py-2.5 min-h-[48px] text-xs font-semibold bg-[#FFFDF9]/90 backdrop-blur-xs rounded-xl border border-[#D7BD96]/50 text-[#362016] focus:ring-1 focus:ring-[#885137] cursor-pointer"
                >
                  <option value="featured">Sort by: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="name">Name</option>
                </select>
              </div>

              {/* Open Saved Drawer Button */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={openWishlist}
                className="min-h-[48px] px-4 py-2.5 inline-flex items-center justify-center gap-2 bg-[#FFFDF9]/90 hover:bg-[#EAD8C3]/60 text-[#362016] rounded-xl border border-[#D7BD96]/50 text-xs font-semibold transition-all cursor-pointer shrink-0"
                aria-label={`Open saved wishlist (${wishlistIds.length} items)`}
              >
                <Heart
                  className={`w-4 h-4 transition-colors ${
                    wishlistIds.length > 0 ? 'text-[#885137] fill-[#885137]' : 'text-[#7D4C35]'
                  }`}
                />
                <span>Saved ({wishlistIds.length})</span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Active Fuzzy Search Status Bar */}
        {searchQuery.trim() && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#EAD8C3]/45 border border-[#D7BD96]/40 text-xs text-[#4A2C1E]"
          >
            <span>
              Found <strong className="font-mono text-[#362016]">{filteredProducts.length}</strong>{' '}
              {filteredProducts.length === 1 ? 'creation' : 'creations'} matching{' '}
              <strong className="text-[#362016]">"{searchQuery.trim()}"</strong>
              <span className="text-[#7D4C35] ml-1.5">(real-time fuzzy match)</span>
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="font-semibold text-[#7D4C35] hover:text-[#362016] underline underline-offset-4 cursor-pointer"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Tiered Pricing Matrix Overview Strip */}
        <div className="mb-8 p-4 sm:p-5 soft-surface-card rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs text-[#4A2C1E]">
          <div className="flex items-start sm:items-center gap-3">
            <Sparkles className="w-4 h-4 text-[#C99C76] shrink-0 mt-0.5 sm:mt-0" />
            <div className="leading-relaxed">
              <strong className="text-[#21130F]">Choco by Ammu Pricing Matrix:</strong>{' '}
              Coffee & Classic Milk <strong className="font-mono">₹15</strong> (Bulk ₹12) ·
              Dry Fruits <strong className="font-mono">₹20</strong> (Bulk ₹15) ·
              Berry Infusions <strong className="font-mono">₹25</strong> (Bulk ₹20) ·
              Signature Kunafa <strong className="font-mono">₹30</strong> (Bulk ₹25) ·
              6-Pc Pack <strong className="font-mono">₹100</strong> (Bulk ₹80) ·
              12-Pc Gift Box <strong className="font-mono">₹240</strong> (Bulk ₹180).
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('bulk');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-xs font-semibold text-[#7D4C35] hover:text-[#362016] underline underline-offset-4 whitespace-nowrap cursor-pointer self-start lg:self-center"
          >
            View Bulk & Retailer Desk →
          </button>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 soft-surface-card rounded-2xl p-8">
            <p className="text-xl font-serif-luxury font-bold text-[#362016] mb-2">
              No chocolates matched "{searchQuery.trim()}"
            </p>
            <p className="text-xs text-[#7D4C35] mb-5">
              Try searching by name or description — e.g. coffee, badam, pista, raspberry, blueberry, or kunafa.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
              {['Coffee', 'Badam', 'Pista', 'Raspberry', 'Blueberry', 'Kunafa'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery(term);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EAD8C3]/60 hover:bg-[#EAD8C3] text-[#362016] text-xs font-medium transition-colors cursor-pointer"
                >
                  Search "{term}"
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
                setSortBy('featured');
              }}
              className="min-h-[48px] px-5 py-2.5 bg-[#4A2C1E] text-[#FAF1E6] rounded-xl text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            <AnimatePresence mode="popLayout">
              {filteredProducts.map((product) => {
                const isImgLoaded = loadedImages[product.id];
                const isInquiryOnly = !product.priceConfirmed || product.customerPrice <= 0;
                const custPrice = product.customerPrice ?? 20;
                const bulkPrice = product.bulkRetailPrice ?? 15;
                const activePrice = pricingTier === 'bulk' ? bulkPrice : custPrice;
                const savingsPerUnit = isInquiryOnly ? 0 : custPrice - bulkPrice;
                const isSaved = isInWishlist(product.id);
                const qtyInCart = getProductQuantity(product.id);

                return (
                  <motion.div
                    layout={!prefersReducedMotion}
                    key={product.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="group flex flex-col soft-surface-card rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 transform-gpu"
                  >
                    {/* Product Image Slot with explicit 4/3 aspect ratio (CLS = 0) & warm caramel skeleton */}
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

                      {/* Soft gradient blend at bottom of image */}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#362016]/45 via-transparent to-transparent opacity-65" />

                      {/* Tier Badge & Unit */}
                      <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
                        <span className="bg-[#362016]/90 text-[#FAF1E6] text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-md backdrop-blur-xs">
                          {product.tierLabel || product.category}
                        </span>
                        {savingsPerUnit > 0 && (
                          <span className="bg-emerald-800/90 text-emerald-100 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md backdrop-blur-xs">
                            Save ₹{savingsPerUnit} in Bulk
                          </span>
                        )}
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

                      {/* Quick View Button with >=48px touch hitbox */}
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

                      {/* Quantity in Bag Badge on Image */}
                      {qtyInCart > 0 && (
                        <div className="absolute bottom-3 left-3 bg-emerald-700 text-white text-[11px] font-bold font-mono px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>{qtyInCart} in Bag</span>
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-5 sm:p-6 flex flex-col flex-1">
                      <div className="flex items-center gap-2 text-xs text-[#7D4C35] font-medium uppercase tracking-wider mb-1.5">
                        <span>{product.unit}</span>
                        <span aria-hidden="true">·</span>
                        <span>Handmade</span>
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

                      {/* Price & Inline Quick-Add Stepper Row */}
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

                            {/* Instant Inline Stepper when qtyInCart > 0, or 1-Tap Add Button */}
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
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Modal for Product Detail View */}
      {selectedProductForModal && (
        <ProductDetailModal
          product={selectedProductForModal}
          onClose={() => setSelectedProductForModal(null)}
        />
      )}
    </div>
  );
};
