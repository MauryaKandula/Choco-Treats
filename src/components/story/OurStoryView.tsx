import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { BrandLogo } from '../brand/Logo.tsx';
import { Heart, Sparkles, ArrowRight, Phone, MessageCircle, Mail } from 'lucide-react';
import { PRODUCT_IMAGES } from '../../data/chocolates.ts';

export const OurStoryView: React.FC = () => {
  const { businessConfig, setActiveTab } = useApp();
  const showEmail = Boolean(businessConfig.emailConfirmed && businessConfig.ownerEmail);

  return (
    <div className="relative py-10 sm:py-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="max-w-3xl mb-14">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium mb-2.5">
            <span>Crafted by {businessConfig.ownerName}</span>
            <span aria-hidden="true">·</span>
            <span>Visakhapatnam Small-Batch Studio</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-medium font-serif-luxury text-[#F5ECE2] tracking-tight leading-[1.08]">
            Handmade Moments of Happiness
          </h1>
          <p className="mt-3 text-xl font-serif-luxury italic text-[#D4AF7A]">
            “{businessConfig.tagline}”
          </p>
        </div>

        {/* Narrative & Craftsmanship Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-16">
          <div className="lg:col-span-7 space-y-6 text-sm text-[#B39F8D] leading-relaxed">
            <p className="text-base sm:text-xl text-[#F5ECE2] font-serif-luxury leading-relaxed">
              Founded and handcrafted by{' '}
              <strong className="font-medium text-[#D4AF7A]">{businessConfig.ownerName}</strong> in
              Visakhapatnam, {businessConfig.brandName} started with a simple belief: chocolate
              should feel like a warm pause in the day—a thoughtful bite prepared with personal
              care and presented beautifully.
            </p>

            <p>
              Every pack is moulded and wrapped in small batches by hand. Our studio collection
              includes{' '}
              <strong className="text-[#F5ECE2]">
                Berry White &amp; Berry Dark Chocolate Packs
              </strong>
              , <strong className="text-[#F5ECE2]">Dry Fruit Chocolate Cups</strong>,{' '}
              <strong className="text-[#F5ECE2]">White Chocolate Strips</strong>,{' '}
              <strong className="text-[#F5ECE2]">Heart-Shaped Plain Chocolate Lollipops</strong>,
              and <strong className="text-[#F5ECE2]">Moulded Coffee Chocolate Packages</strong> for
              daily indulgence, gifting, and events.
            </p>

            <p>
              Whether you are ordering a single pack for family, curating a personalized gift box
              with a bespoke message card, or coordinating bulk packs for celebrations and cafés,
              you communicate directly with the chocolatier behind every batch.
            </p>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.14)]">
                <Sparkles className="w-5 h-5 text-[#D4AF7A] mb-2.5" />
                <h3 className="font-serif-luxury font-medium text-lg text-[#F5ECE2] mb-1">
                  Thoughtful Presentation
                </h3>
                <p className="text-xs text-[#B39F8D] leading-relaxed">
                  From festive metallic foil wraps to pleated presentation trays and personalized
                  gift cards, every pack arrives gift-ready.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.14)]">
                <Heart className="w-5 h-5 text-[#D4AF7A] mb-2.5" />
                <h3 className="font-serif-luxury font-medium text-lg text-[#F5ECE2] mb-1">
                  Direct Maker Communication
                </h3>
                <p className="text-xs text-[#B39F8D] leading-relaxed">
                  Speak directly with {businessConfig.ownerName} via phone or WhatsApp (
                  {businessConfig.businessPhone}) for every custom and bulk order.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Visual Brand Seal & Contact Card */}
          <div className="lg:col-span-5 relative space-y-6">
            <div className="relative rounded-3xl overflow-hidden bg-[#17100D] border border-[rgba(215,189,150,0.18)] p-7 flex flex-col items-center text-center editorial-grain">
              <BrandLogo
                variant="seal"
                brandName={businessConfig.brandName}
                size="lg"
                theme="dark"
              />

              <div className="mt-6 pt-5 border-t border-[rgba(215,189,150,0.14)] w-full text-center space-y-2.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#D4AF7A] block">
                  Artisan Seal · {businessConfig.ownerName}
                </span>
                <p className="text-xs text-[#B39F8D]">
                  Handcrafted in Visakhapatnam, Andhra Pradesh.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
                  <a
                    href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F5ECE2] hover:text-[#D4AF7A] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#D4AF7A]" />
                    <span>{businessConfig.businessPhone}</span>
                  </a>
                  <a
                    href={businessConfig.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF7A] hover:text-[#F5ECE2] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  {showEmail && (
                    <a
                      href={`mailto:${businessConfig.ownerEmail}`}
                      className="inline-flex items-center gap-1.5 text-xs text-[#F5ECE2] hover:text-[#D4AF7A] transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#D4AF7A]" />
                      <span>{businessConfig.ownerEmail}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Authentic Studio Photography Showcase */}
        <div className="mt-12 pt-12 border-t border-[rgba(215,189,150,0.14)]">
          <div className="max-w-2xl mb-8">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium mb-2">
              <span>From Our Kitchen</span>
              <span aria-hidden="true">·</span>
              <span>Authentic Studio Craft</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-medium font-serif-luxury text-[#F5ECE2]">
              Real Chocolates, Honest Craftsmanship
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-5 rounded-3xl bg-[#17100D] border border-[rgba(215,189,150,0.14)]">
              <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#120C0A] border border-[rgba(215,189,150,0.12)] mb-4">
                <img
                  src={PRODUCT_IMAGES.berryWhiteChocolate}
                  alt="Choco by Ammu Berry White Chocolate handcrafted bars studded with dried berries and nuts"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">
                Hand-Finished Berry &amp; Nut Bars
              </h3>
              <p className="text-xs text-[#B39F8D] mt-1 leading-relaxed">
                Rich cocoa and creamy white chocolate finished by hand with dried berries and
                toasted nut pieces.
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-[#17100D] border border-[rgba(215,189,150,0.14)]">
              <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#120C0A] border border-[rgba(215,189,150,0.12)] mb-4">
                <img
                  src={PRODUCT_IMAGES.coffeeChocolatePacking}
                  alt="Choco by Ammu moulded coffee chocolates presented in black tray with pleated paper liners"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">
                Gift-Ready Tray &amp; Foil Presentation
              </h3>
              <p className="text-xs text-[#B39F8D] mt-1 leading-relaxed">
                Intricately moulded coffee chocolates arranged in pleated paper liners and metallic
                foil wraps.
              </p>
            </div>
          </div>
        </div>

        {/* CTA to Explore */}
        <div className="mt-16 p-7 sm:p-8 rounded-3xl bg-[#17100D] border border-[rgba(215,189,150,0.18)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="text-2xl font-medium font-serif-luxury text-[#F5ECE2]">
              Ready to explore {businessConfig.ownerName}’s studio menu?
            </h3>
            <p className="text-xs sm:text-sm text-[#B39F8D] mt-1">
              Browse handcrafted chocolate packs, curate a custom gift box, or enquire for bulk
              event orders.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="btn-gold inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-xs font-semibold uppercase tracking-[0.12em] rounded-xl cursor-pointer whitespace-nowrap"
          >
            <span>Explore Collection</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
