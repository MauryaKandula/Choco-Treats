import React from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight, Gift, Phone, MessageCircle } from 'lucide-react';
import { PRODUCT_IMAGES } from '../../data/chocolates.ts';

export const Hero: React.FC = () => {
  const { setActiveTab, businessConfig } = useApp();

  return (
    <section className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-24 border-b border-[#C4A477]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left Column: Refined Editorial Typography & 2 Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col items-start text-left"
          >
            <p className="text-xs uppercase tracking-[0.2em] text-[#593829] font-semibold mb-4">
              Visakhapatnam · Small-Batch Artisan Chocolates
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[60px] font-bold tracking-tight text-[#21130F] font-serif-luxury leading-[1.06] text-balance mb-4">
              {businessConfig.brandName}
            </h1>

            <p className="text-xl sm:text-2xl italic font-serif-luxury text-[#593829] mb-5">
              “{businessConfig.tagline}”
            </p>

            <p className="text-base sm:text-lg text-[#382018]/85 leading-relaxed max-w-lg mb-8">
              Handcrafted chocolate packs made fresh to order—from Berry White and Berry Dark to
              Dry Fruit medallions, White Chocolate Strips, heart lollipops, and aromatic coffee
              collections.
            </p>

            {/* Two Clear Primary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('shop');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[50px] bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] rounded-xl font-semibold text-sm tracking-wide transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <span>Shop Chocolates</span>
                <ArrowRight className="w-4 h-4 text-[#C4A477]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('customize');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[50px] bg-[#FFFDF9] hover:bg-[#EFE4D4]/70 text-[#21130F] border border-[#C4A477]/65 rounded-xl font-semibold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-4 h-4 text-[#593829]" />
                <span>Build a Gift Box</span>
              </button>
            </div>

            {/* Quiet Verified Contact Strip */}
            <div className="mt-8 pt-6 border-t border-[#C4A477]/35 w-full max-w-lg flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#593829]">
              <a
                href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 font-medium text-[#21130F] hover:underline"
              >
                <Phone className="w-3.5 h-3.5 text-[#B98459]" />
                <span className="font-mono">{businessConfig.businessPhone}</span>
              </a>
              <a
                href={businessConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#21130F] hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                <span>WhatsApp Desk</span>
              </a>
              <span className="text-[#593829]/90">Packs from ₹60</span>
            </div>
          </motion.div>

          {/* Right Column: Clean Focal Studio Photograph */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.06 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl overflow-hidden bg-[#EFE4D4] border border-[#C4A477]/45 shadow-lg aspect-[4/3]">
              <img
                src={PRODUCT_IMAGES.hero}
                alt="Handcrafted Choco by Ammu fluted Dry Fruit chocolates topped with whole almonds, cashews, and raisins"
                width={1200}
                height={900}
                decoding="async"
                loading="eager"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#21130F]/55 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 text-[#FAF5EC] flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#C4A477] font-semibold">
                    Signature Small-Batch Craft
                  </p>
                  <p className="font-serif-luxury text-xl sm:text-2xl font-bold leading-snug">
                    Handcrafted Dry Fruit & Berry Packs
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
