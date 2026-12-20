import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { computeStartingPackPrice } from '../../utils/cartState.ts';

export const HomeFAQ: React.FC = () => {
  const { businessConfig, products } = useApp();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const prefersReducedMotion = useReducedMotion();

  const minPrice = computeStartingPackPrice(products);
  const deliveryFeeText =
    businessConfig.localDeliveryFee === null
      ? 'Delivery charge is confirmed by our studio based on your Visakhapatnam locality; studio pickup is always free.'
      : businessConfig.localDeliveryFee > 0
        ? `Local Visakhapatnam delivery is ${businessConfig.currencySymbol}${businessConfig.localDeliveryFee}${
            businessConfig.freeDeliveryThreshold
              ? ` (free on orders of ${businessConfig.currencySymbol}${businessConfig.freeDeliveryThreshold} or more)`
              : ''
          }, and studio pickup is always free.`
        : 'Both Visakhapatnam delivery and studio pickup are currently complimentary.';

  const faqs = [
    {
      q: 'How are your chocolate packs priced?',
      a: `Every price shown in our shop is for the complete pack listed (for example, Pack of 3, Pack of 4, or Pack of 6)${
        minPrice !== null ? `, starting from ${businessConfig.currencySymbol}${minPrice} per pack` : ''
      }. Standard foils and printed gift message cards are included at no extra charge.`,
    },
    {
      q: 'How do bulk and event rates work?',
      a: businessConfig.bulkMinPacks
        ? `Bulk pack rates apply automatically at checkout on eligible packs when your bag has ${businessConfig.bulkMinPacks} or more packs. Products without a published bulk rate remain at regular pack pricing or can be quoted via our Bulk Orders page.`
        : `Published bulk pack rates are shown on our Bulk Orders page for events, cafés, return gifts, and retail stockists. Minimum pack quantities are confirmed directly with our studio on ${businessConfig.businessPhone} before preparation.`,
    },
    {
      q: 'How do delivery and pickup work in Visakhapatnam?',
      a: `Because small-batch handcrafted chocolate is heat-sensitive, we fulfil locally within Visakhapatnam. ${deliveryFeeText}`,
    },
    {
      q: 'How should I store handcrafted chocolates?',
      a: 'Store in a cool, dry place away from direct sunlight and strong odours. In warm weather, refrigerate in an airtight container and let the sealed pack rest at room temperature for 10 minutes before unwrapping.',
    },
    {
      q: 'How do I track my order after placing it?',
      a: 'Use the Order Reference shown on your confirmation screen together with the last 4 digits of your mobile number on the Track Order page. You can also opt into automated status email updates there.',
    },
  ];

  return (
    <section className="relative py-14 sm:py-20 border-b border-[rgba(215,189,150,0.14)]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-10">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium mb-1.5">
            Essentials
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif-luxury font-medium text-[#F5ECE2] tracking-tight">
            Frequently asked <em className="italic font-normal text-[#D4AF7A]">questions.</em>
          </h2>
        </div>

        <div className="divide-y divide-[rgba(215,189,150,0.14)] border-y border-[rgba(215,189,150,0.14)]">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full min-h-[56px] py-4 sm:py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="font-serif-luxury font-medium text-lg sm:text-xl text-[#F5ECE2] leading-snug">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#D4AF7A] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-5 text-sm text-[#B39F8D] leading-relaxed pr-8">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
