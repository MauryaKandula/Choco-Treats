import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight } from 'lucide-react';
import { PRODUCT_IMAGES } from '../../data/chocolates.ts';
import { computeStartingPackPrice } from '../../utils/cartState.ts';
import { OfficialLogoImage } from '../brand/Logo.tsx';

const HERO_SEEN_SESSION_KEY = 'cba_hero_entrance_seen';

export const Hero: React.FC = () => {
  const { setActiveTab, products, businessConfig } = useApp();
  const prefersReducedMotion = useReducedMotion();

  const [skipEntrance] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(HERO_SEEN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(HERO_SEEN_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const minPackPrice = computeStartingPackPrice(products);
  const shouldAnimate = !prefersReducedMotion && !skipEntrance;

  const reveal = (delay: number) =>
    shouldAnimate
      ? {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.42, delay, ease: [0.16, 1, 0.3, 1] as const },
        }
      : { initial: false };

  return (
    <section className="relative -mt-[68px] sm:-mt-[76px] border-b border-[rgba(215,189,150,0.14)] overflow-hidden bg-[#0D0907]">
      {/* Full-bleed editorial photograph canvas */}
      <div className="relative min-h-[78svh] sm:min-h-[82svh] max-h-[860px] w-full flex items-end sm:items-center pt-24 pb-10 sm:py-24">
        {/* Background chocolate photography — crisp, tactile, zero distracting parallax */}
        <div className="absolute inset-0 overflow-hidden bg-[#120B08]">
          <img
            src={PRODUCT_IMAGES.hero}
            alt="Handcrafted Choco by Ammu fluted Dry Fruit chocolates topped with whole almonds, cashews, and raisins"
            width={1600}
            height={1100}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover object-[62%_38%] sm:object-[68%_48%]"
          />
          {/* Measured directional scrim behind typography so chocolate stays bright */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0D0907] via-[#0D0907]/64 to-[#0D0907]/22 sm:bg-gradient-to-r sm:from-[#0D0907]/96 sm:via-[#0D0907]/68 sm:to-transparent"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-0 bg-gradient-to-t from-[#0D0907]/72 via-transparent to-[#0D0907]/32"
          />
        </div>

        {/* Foreground Editorial Lockup with Official Logo */}
        <div className="relative z-[10] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-2xl">
            {/* Official Brand Logo to the left of Choco by Ammu heading (stacks gracefully on narrow screens) */}
            <motion.div
              {...reveal(0)}
              className="flex flex-col items-start sm:flex-row sm:items-center gap-3.5 sm:gap-5 mb-5 sm:mb-6"
            >
              <OfficialLogoImage
                alt={`${businessConfig.brandName} official logo`}
                priority
                animateEntrance={shouldAnimate}
                className="h-16 sm:h-[74px] md:h-[84px] lg:h-[92px] w-auto rounded-xl"
              />
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium">
                  Visakhapatnam Small-Batch Studio
                </p>
                <p className="font-serif-luxury font-semibold tracking-tight text-[#F5ECE2] text-2xl sm:text-3xl md:text-[34px] leading-none">
                  {businessConfig.brandName}
                </p>
              </div>
            </motion.div>

            <h1 className="font-serif-luxury font-medium tracking-[-0.02em] text-[#F5ECE2] leading-[1.03] text-[clamp(2.25rem,5.4vw,4.75rem)] text-balance">
              <span className="block overflow-hidden">
                <motion.span className="block" {...reveal(0.06)}>
                  A little luxury
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  className="block italic font-normal text-[#D4AF7A]"
                  {...reveal(0.11)}
                >
                  in every bite.
                </motion.span>
              </span>
            </h1>

            <motion.div
              {...reveal(0.16)}
              className="mt-4 sm:mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#F5ECE2]/90"
            >
              {minPackPrice !== null && (
                <>
                  <span className="font-medium text-[#D4AF7A] tabular-nums">
                    Packs from ₹{minPackPrice}
                  </span>
                  <span aria-hidden="true" className="text-[#B39F8D]/60">
                    ·
                  </span>
                </>
              )}
              <span className="text-[#B39F8D]">Fresh in Visakhapatnam · Free pickup</span>
            </motion.div>

            {/* Primary CTA + Quiet Secondary Link */}
            <motion.div
              {...reveal(0.21)}
              className="mt-7 sm:mt-8 flex flex-wrap items-center gap-4 sm:gap-6"
            >
              <button
                type="button"
                onClick={() => {
                  setActiveTab('shop');
                  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
                }}
                className="btn-gold min-h-[48px] px-7 py-3 rounded-xl font-semibold text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2.5 cursor-pointer"
              >
                <span>Shop chocolates</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('customize');
                  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
                }}
                className="min-h-[44px] py-2 text-sm font-medium text-[#F5ECE2] hover:text-[#D4AF7A] border-b border-[rgba(215,189,150,0.38)] hover:border-[#D4AF7A] transition-colors duration-200 cursor-pointer"
              >
                Build a gift box
              </button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Quiet static hairline strip of verified service facts */}
      <div className="bg-[#120C0A] border-t border-[rgba(215,189,150,0.12)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] sm:text-xs text-[#B39F8D]">
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[#D4AF7A] shrink-0" aria-hidden="true" />
              <span>Small-batch handcrafted</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[#D4AF7A] shrink-0" aria-hidden="true" />
              <span>Whole-pack INR pricing</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[#D4AF7A] shrink-0" aria-hidden="true" />
              <span>Free Visakhapatnam pickup</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[#D4AF7A] shrink-0" aria-hidden="true" />
              <span>Complimentary gift cards</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};
