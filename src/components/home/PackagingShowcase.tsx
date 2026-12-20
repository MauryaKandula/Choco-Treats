import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { WRAPPER_OPTIONS, PRODUCT_IMAGES } from '../../data/chocolates.ts';
import { Check, ArrowRight } from 'lucide-react';

export const PackagingShowcase: React.FC = () => {
  const { setActiveTab } = useApp();
  const [selectedWrapperId, setSelectedWrapperId] = useState(WRAPPER_OPTIONS[0].id);

  const activeWrapper =
    WRAPPER_OPTIONS.find((w) => w.id === selectedWrapperId) || WRAPPER_OPTIONS[0];

  return (
    <section className="py-14 sm:py-20 bg-[#110B09] border-b border-[rgba(215,189,150,0.14)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left: Authentic Packaging Photography */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-3.5 sm:gap-4">
            <div className="rounded-2xl overflow-hidden border border-[rgba(215,189,150,0.16)] bg-[#17100D] aspect-[4/5] relative group">
              <img
                src={PRODUCT_IMAGES.coffeeChocolates}
                alt="Handcrafted Choco by Ammu chocolates wrapped in metallic twist foils"
                width={900}
                height={1125}
                decoding="async"
                loading="lazy"
                className="w-full h-full object-cover object-center transition-transform duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
              />
              <span className="absolute bottom-3 left-3 bg-[#0D0907]/85 border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] text-[10px] font-medium tracking-[0.14em] uppercase px-2.5 py-1 rounded-md">
                Metallic Foil Wraps
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[rgba(215,189,150,0.16)] bg-[#17100D] aspect-[4/5] relative group mt-5 sm:mt-8">
              <img
                src={PRODUCT_IMAGES.coffeeChocolatePacking}
                alt="Moulded Choco by Ammu coffee chocolates presented in tray with pleated paper liners"
                width={900}
                height={1125}
                decoding="async"
                loading="lazy"
                className="w-full h-full object-cover object-center transition-transform duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
              />
              <span className="absolute bottom-3 left-3 bg-[#0D0907]/85 border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] text-[10px] font-medium tracking-[0.14em] uppercase px-2.5 py-1 rounded-md">
                Moulded Tray Packing
              </span>
            </div>
          </div>

          {/* Right: Quiet Editorial Gifting Copy & Swatch Selector */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium mb-2">
                Custom Gifting
              </p>
              <h2 className="text-3xl sm:text-4xl font-serif-luxury font-medium text-[#F5ECE2] tracking-tight">
                Hand-wrapped for <em className="italic font-normal text-[#D4AF7A]">every occasion.</em>
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#B39F8D] leading-relaxed max-w-lg">
                Combine any chocolate packs into a personal gift box with food-grade metallic twist
                foils, satin ribbon finishes, and a complimentary printed message card.
              </p>
            </div>

            {/* Quiet Swatch Preview */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.14)] space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.14em] text-[#D4AF7A] font-medium">
                  Studio Finishes
                </span>
                <span className="text-[#B39F8D]">{activeWrapper.name}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {WRAPPER_OPTIONS.map((wrapper) => {
                  const isSelected = selectedWrapperId === wrapper.id;
                  return (
                    <button
                      key={wrapper.id}
                      type="button"
                      onClick={() => setSelectedWrapperId(wrapper.id)}
                      aria-pressed={isSelected}
                      className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'border-[#D4AF7A] bg-[#241812] text-[#F5ECE2]'
                          : 'border-[rgba(215,189,150,0.14)] bg-[#120C0A] text-[#B39F8D] hover:border-[rgba(215,189,150,0.32)]'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center border border-white/20"
                        style={{ backgroundColor: wrapper.previewColor }}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </span>
                      <span className="text-[11px] font-medium truncate">
                        {wrapper.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#B39F8D]">{activeWrapper.foilType} · Included at ₹0</p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('customize');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="btn-gold min-h-[48px] px-6 py-3 rounded-xl font-semibold text-xs uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Build a gift box</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
