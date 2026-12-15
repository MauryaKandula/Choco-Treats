import React from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { BrandLogo } from '../brand/Logo.tsx';
import { Sparkles, ArrowRight, Gift, Mail, CheckCircle2 } from 'lucide-react';
import { PRODUCT_IMAGES } from '../../data/chocolates.ts';

export const Hero: React.FC = () => {
  const { setActiveTab, businessConfig, pricingTier, setPricingTier } = useApp();

  const quickTiers = [
    { name: 'Coffee & Milk', single: '₹15', bulk: '₹12' },
    { name: 'Badam, Pista, Cashew', single: '₹20', bulk: '₹15' },
    { name: 'Raspberry & Blueberry', single: '₹25', bulk: '₹20' },
    { name: 'Signature Kunafa', single: '₹30', bulk: '₹25' },
    { name: '6-Pack / 12-Box', single: '₹100 / ₹240', bulk: '₹80 / ₹180' },
  ];

  return (
    <section className="relative overflow-hidden pt-6 pb-14 sm:pt-10 sm:pb-20 border-b border-[#D7BD96]/35">
      {/* Blended soft radial colour smudges so background feels creamy and organic */}
      <div
        className="smudge-blob-caramel absolute -top-16 left-8 w-80 h-80 sm:w-[440px] sm:h-[440px] rounded-full"
        aria-hidden="true"
      />
      <div
        className="smudge-blob-rose absolute top-20 right-4 w-72 h-72 sm:w-[400px] sm:h-[400px] rounded-full"
        aria-hidden="true"
      />
      <div
        className="smudge-blob-cocoa absolute -bottom-20 left-1/3 w-96 h-96 rounded-full"
        aria-hidden="true"
      />

      {/* Background chocolate swirl lines (subtle SVG) */}
      <div
        className="absolute inset-0 pointer-events-none opacity-15 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          className="w-full h-full"
          viewBox="0 0 1200 800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M-100 200C200 150 400 450 700 350C1000 250 1100 500 1300 400"
            stroke="#885137"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />
          <path
            d="M-50 450C250 350 450 650 850 500C1150 380 1200 700 1350 600"
            stroke="#C99C76"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 items-center">
          {/* Left Column: Brand Typography & Calls to Action */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col items-start text-left"
          >
            {/* Quiet Unboxed Metadata Kicker */}
            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-3 sm:mb-4 flex-wrap">
              <span>Handcrafted by {businessConfig.ownerName}</span>
              <span aria-hidden="true">·</span>
              <span>From ₹15 Single / ₹12 Bulk</span>
              <span aria-hidden="true">·</span>
              <span>Kunafa, Berry & Dry Fruit Tiers</span>
            </div>

            {/* Main Brand Title & Tagline in Cormorant Garamond */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#362016] font-serif-luxury leading-[1.08] text-balance mb-3 sm:mb-4">
              {businessConfig.brandName}
            </h1>

            <p className="text-xl sm:text-2xl lg:text-3xl italic font-serif-luxury text-[#7D4C35] tracking-wide mb-4 sm:mb-5">
              "{businessConfig.tagline}"
            </p>

            <p className="text-sm sm:text-lg text-[#4A2C1E]/85 leading-relaxed max-w-xl mb-6">
              Little moments deserve something delicious. Discover thoughtfully handmade{' '}
              <strong className="text-[#362016]">Milk & Coffee (₹15)</strong>,{' '}
              <strong className="text-[#362016]">Roasted Dry Fruits (₹20)</strong>,{' '}
              <strong className="text-[#362016]">Raspberry & Blueberry Infusions (₹25)</strong>, and{' '}
              <strong className="text-[#362016]">Signature Kunafa Pastry Chocolates (₹30)</strong>—with
              instant Bulk savings on 12+ pieces.
            </p>

            {/* Interactive Single vs Bulk Rate Preview Pill */}
            <div className="w-full max-w-xl mb-7 p-3.5 soft-surface-card rounded-2xl border border-[#D7BD96]/50">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-[#D7BD96]/35">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7D4C35] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#C99C76]" />
                  <span>Live Boutique Rate Card</span>
                </span>
                <div className="inline-flex items-center gap-1 bg-[#EAD8C3]/60 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPricingTier('customer')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                      pricingTier === 'customer'
                        ? 'bg-[#4A2C1E] text-[#FAF1E6] shadow-2xs'
                        : 'text-[#4A2C1E] hover:text-[#7D4C35]'
                    }`}
                  >
                    Single Rate
                  </button>
                  <button
                    type="button"
                    onClick={() => setPricingTier('bulk')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                      pricingTier === 'bulk'
                        ? 'bg-emerald-800 text-[#FAF1E6] shadow-2xs'
                        : 'text-[#4A2C1E] hover:text-[#7D4C35]'
                    }`}
                  >
                    Bulk Rate (12+ pcs)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-left">
                {quickTiers.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => {
                      setActiveTab('shop');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="p-2 rounded-xl bg-[#FFFDF9]/85 hover:bg-white border border-[#D7BD96]/35 transition-all text-left cursor-pointer group"
                  >
                    <span className="block text-[10px] text-[#7D4C35] truncate group-hover:text-[#362016]">
                      {t.name}
                    </span>
                    <span className="block text-xs sm:text-sm font-bold font-mono text-[#362016] mt-0.5">
                      {pricingTier === 'bulk' ? t.bulk : t.single}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons with comfortable >=48px touch targets */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto flex-wrap">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setActiveTab('shop');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] bg-[#4A2C1E] hover:bg-[#7D4C35] text-[#FAF1E6] rounded-xl font-semibold text-xs sm:text-sm tracking-wide transition-all shadow-sm cursor-pointer whitespace-nowrap"
              >
                <span>Order Chocolates Now</span>
                <ArrowRight className="w-4 h-4 text-[#D7BD96]" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setActiveTab('customize');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] soft-surface-card hover:bg-[#FFFDF9] text-[#4A2C1E] rounded-xl font-semibold text-xs sm:text-sm tracking-wide transition-all cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-4 h-4 text-[#7D4C35]" />
                <span>Build Custom Gift Box</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setActiveTab('track');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[48px] bg-[#EAD8C3]/65 hover:bg-[#EAD8C3] text-[#362016] border border-[#D7BD96]/60 rounded-xl font-semibold text-xs sm:text-sm tracking-wide transition-all cursor-pointer whitespace-nowrap"
              >
                <span>Track Order</span>
              </motion.button>
            </div>

            {/* Direct Owner Contact Strip */}
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#7D4C35]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#362016]">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                Fresh Small-Batch Tempering
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#C99C76] shrink-0" />
                <span>Direct Maker Desk ({businessConfig.ownerName}):</span>
                <a
                  href={`mailto:${businessConfig.ownerEmail}`}
                  className="font-semibold text-[#4A2C1E] hover:underline"
                >
                  {businessConfig.ownerEmail}
                </a>
              </span>
            </div>
          </motion.div>

          {/* Right Column: Visual Composition with Hero Photography & Brand Seal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
            className="lg:col-span-5 relative mt-4 lg:mt-0"
          >
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#C99C76]/25 via-[#D8BBB1]/25 to-transparent blur-xl pointer-events-none" />

              {/* Main Photo Card with explicit aspect ratio to prevent layout shift */}
              <div className="relative rounded-2xl overflow-hidden soft-surface-card group aspect-[4/3] sm:aspect-[16/11]">
                <img
                  src={PRODUCT_IMAGES.hero}
                  alt="Authentic handcrafted Choco by Ammu fluted dry fruits chocolates with whole almonds, cashews, and raisins"
                  width={1200}
                  height={900}
                  decoding="async"
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-103"
                  loading="eager"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#362016]/75 via-[#362016]/15 to-transparent pointer-events-none" />

                <div className="absolute bottom-4 left-4 right-4 text-[#FAF1E6]">
                  <p className="text-[10px] sm:text-xs tracking-widest uppercase font-semibold text-[#D7BD96]">
                    Freshly Tempered by {businessConfig.ownerName}
                  </p>
                  <p className="font-serif-luxury text-base sm:text-xl font-bold">
                    Coffee · Dry Fruits · Berry Infusions · Signature Kunafa
                  </p>
                </div>
              </div>

              {/* Floating Vintage Circular Stamp */}
              <div className="absolute -bottom-4 -left-4 sm:-bottom-8 sm:-left-8 bg-[#FAF1E6]/95 backdrop-blur-xs p-1 sm:p-1.5 rounded-full shadow-md border border-[#D7BD96]/40 transition-transform hover:rotate-6 duration-300">
                <BrandLogo variant="seal" brandName={businessConfig.brandName} size="sm" />
              </div>

              {/* Small floating craft badge */}
              <div className="absolute -top-3 -right-3 sm:-top-4 sm:-right-4 soft-surface-card px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[#362016]">
                <Sparkles className="w-3.5 h-3.5 text-[#C99C76]" />
                <span>Auto Bulk Savings on 12+ Pcs</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
