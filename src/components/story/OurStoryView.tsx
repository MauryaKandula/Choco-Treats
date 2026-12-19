import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { BrandLogo } from '../brand/Logo.tsx';
import { Heart, Sparkles, ArrowRight, Phone, MessageCircle, Mail } from 'lucide-react';
import { PRODUCT_IMAGES } from '../../data/chocolates.ts';

export const OurStoryView: React.FC = () => {
  const { businessConfig, setActiveTab } = useApp();
  const showEmail = Boolean(businessConfig.emailConfirmed && businessConfig.ownerEmail);

  return (
    <div className="relative py-12 sm:py-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
            <span>Crafted by {businessConfig.ownerName}</span>
            <span aria-hidden="true">·</span>
            <span>Visakhapatnam Small-Batch Studio</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
            Handmade Moments of Happiness
          </h1>
          <p className="mt-3 text-lg font-serif-luxury italic text-[#7D4C35]">
            “{businessConfig.tagline}”
          </p>
        </div>

        {/* Narrative & Craftsmanship Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-16">
          <div className="lg:col-span-7 space-y-6 text-sm text-[#382018]/85 leading-relaxed">
            <p className="text-base sm:text-lg text-[#21130F] font-serif-luxury leading-relaxed">
              Founded and handcrafted by <strong>{businessConfig.ownerName}</strong> in
              Visakhapatnam, {businessConfig.brandName} started with a simple belief: chocolate
              should feel like a warm pause in the day—a thoughtful bite prepared with personal
              care and presented beautifully.
            </p>

            <p>
              Every pack is moulded and wrapped in small batches by hand. Our verified studio
              collection includes <strong>Berry White & Berry Dark Chocolate Packs</strong>,{' '}
              <strong>Dry Fruit Chocolate Cups</strong>, <strong>White Chocolate Strips</strong>,{' '}
              <strong>Heart-Shaped Plain Chocolate Lollipops</strong>, and{' '}
              <strong>Moulded Coffee Chocolate Packages</strong> for daily indulgence, gifting,
              and events.
            </p>

            <p>
              Whether you are ordering a single pack for family, curating a personalized gift box
              with a bespoke message card, or coordinating bulk packs for celebrations and cafés,
              you communicate directly with the chocolatier behind every batch.
            </p>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 soft-surface-card rounded-xl">
                <Sparkles className="w-5 h-5 text-[#7D4C35] mb-2" />
                <h3 className="font-serif-luxury font-bold text-base text-[#21130F] mb-1">
                  Thoughtful Presentation
                </h3>
                <p className="text-xs text-[#382018]/80">
                  From festive metallic foil wraps to pleated presentation trays and personalized
                  gift cards, every pack arrives gift-ready.
                </p>
              </div>

              <div className="p-4 soft-surface-card rounded-xl">
                <Heart className="w-5 h-5 text-[#7D4C35] mb-2" />
                <h3 className="font-serif-luxury font-bold text-base text-[#21130F] mb-1">
                  Direct Maker Communication
                </h3>
                <p className="text-xs text-[#382018]/80">
                  Speak directly with {businessConfig.ownerName} via phone or WhatsApp (
                  {businessConfig.businessPhone}) for every custom and bulk order.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Visual Brand Seal & Contact Card */}
          <div className="lg:col-span-5 relative space-y-6">
            <div className="relative rounded-2xl overflow-hidden soft-surface-card p-6 flex flex-col items-center text-center">
              <BrandLogo variant="seal" brandName={businessConfig.brandName} size="lg" />

              <div className="mt-6 pt-4 border-t border-[#C4A477]/40 w-full text-center space-y-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#7D4C35] block">
                  Artisan Seal · {businessConfig.ownerName}
                </span>
                <p className="text-xs text-[#382018]/80">
                  Handcrafted in Visakhapatnam, Andhra Pradesh.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#21130F] hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#7D4C35]" />
                    <span>{businessConfig.businessPhone}</span>
                  </a>
                  <a
                    href={businessConfig.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  {showEmail && (
                    <a
                      href={`mailto:${businessConfig.ownerEmail}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#382018] hover:underline"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#7D4C35]" />
                      <span>{businessConfig.ownerEmail}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Authentic Studio Photography Showcase */}
        <div className="mt-12 pt-12 border-t border-[#C4A477]/40">
          <div className="max-w-2xl mb-8">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
              <span>From Our Kitchen</span>
              <span aria-hidden="true">·</span>
              <span>Authentic Studio Craft</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-serif-luxury text-[#21130F]">
              Real Chocolates, Honest Craftsmanship
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="soft-surface-card p-5 rounded-2xl">
              <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#FAF5EC] border border-[#C4A477]/40 mb-4">
                <img
                  src={PRODUCT_IMAGES.berryWhiteChocolate}
                  alt="Choco by Ammu Berry White Chocolate handcrafted bars studded with dried berries and nuts"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">
                Hand-Finished Berry & Nut Bars
              </h3>
              <p className="text-xs text-[#593829] mt-1">
                Rich cocoa and creamy white chocolate finished by hand with dried berries and toasted nut pieces.
              </p>
            </div>

            <div className="soft-surface-card p-5 rounded-2xl">
              <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#FAF5EC] border border-[#C4A477]/40 mb-4">
                <img
                  src={PRODUCT_IMAGES.coffeeChocolatePacking}
                  alt="Choco by Ammu moulded coffee chocolates presented in black tray with pleated paper liners"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">
                Gift-Ready Tray & Foil Presentation
              </h3>
              <p className="text-xs text-[#593829] mt-1">
                Intricately moulded coffee chocolates arranged in pleated paper liners and metallic foil wraps.
              </p>
            </div>
          </div>
        </div>

        {/* CTA to Explore */}
        <div className="mt-16 p-8 soft-surface-card rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-xl font-bold font-serif-luxury text-[#21130F]">
              Ready to explore {businessConfig.ownerName}’s studio menu?
            </h3>
            <p className="text-xs sm:text-sm text-[#382018]/80 mt-1">
              Browse verified handcrafted chocolate packs, curate a custom gift box, or enquire for
              bulk event orders.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shadow-xs touch-press"
          >
            <span>Explore Collection</span>
            <ArrowRight className="w-4 h-4 text-[#C4A477]" />
          </button>
        </div>
      </div>
    </div>
  );
};
