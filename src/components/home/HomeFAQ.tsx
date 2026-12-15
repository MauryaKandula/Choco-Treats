import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const HomeFAQ: React.FC = () => {
  const { businessConfig } = useApp();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: 'What is the complete Single vs. Bulk / Retailer pricing matrix?',
      a: 'Coffee & Classic Milk Chocolates are ₹15 single (₹12 bulk). Roasted Dry Fruits (Badam, Pista, Cashew) are ₹20 single (₹15 bulk). Fruit Infusions (Raspberry, Blueberry) are ₹25 single (₹20 bulk). Signature Kunafa Chocolates (Classic, Blueberry, Raspberry) are ₹30 single (₹25 bulk). Bespoke 6-Piece Packs are ₹100 (₹80 bulk), and Curated 12-Piece Celebration Gift Boxes are ₹240 (₹180 bulk).',
    },
    {
      q: 'How do I unlock Bulk / Retailer pricing?',
      a: 'When you add 12 or more pieces to your bag, our Smart Cart automatically switches to the Bulk Rate and calculates your exact rupee savings! You can also toggle between Individual and Bulk rates with one click at any time.',
    },
    {
      q: 'Can I request custom one-time-use moulds or a custom general recipe?',
      a: `Yes! ${businessConfig.ownerName} offers both custom general recipe adjustments (tailoring sweetness, roast intensity, or nut ratios) and one-time-use specialty moulds for events, celebrations, and return favors. Choose our Bespoke 6-Pack (₹100 single / ₹80 bulk) or build a Custom Gift Box.`,
    },
    {
      q: 'How should handcrafted chocolates be stored?',
      a: 'Keep your chocolates in a cool, dry place away from direct sunlight, ideally between 16°C and 20°C. In warm weather, store them in an airtight container in the lower compartment of your refrigerator and let them rest at room temperature for 10 minutes before enjoying.',
    },
    {
      q: 'How do I place an order via WhatsApp or Email?',
      a: `Tap the + button on any chocolate card to build your bag, then click "View Order / WhatsApp" on the sticky bottom bar. Fill in your name, phone, and locality to launch a formatted WhatsApp order or email ${businessConfig.ownerEmail} in one tap.`,
    },
  ];

  return (
    <section className="relative py-14 sm:py-20 border-b border-[#D7BD96]/30 overflow-hidden">
      <div
        className="smudge-blob-rose absolute top-12 right-8 w-80 h-80 rounded-full"
        aria-hidden="true"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
            <span>Customer & Bulk Guidance</span>
            <span aria-hidden="true">·</span>
            <span>7-Tier Pricing, Moulds & Care</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#362016] tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-[#4A2C1E]/80">
            Everything you need to know about our tiered pricing matrix, automatic bulk savings,
            custom moulds, and fresh local delivery.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="soft-surface-card rounded-2xl overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full min-h-[56px] p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer focus:outline-hidden touch-press"
                  aria-expanded={isOpen}
                >
                  <span className="font-serif-luxury font-bold text-base sm:text-lg text-[#362016] leading-snug">
                    {faq.q}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-[#F8EFE4] flex items-center justify-center text-[#7D4C35] shrink-0">
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-250 ${
                        isOpen ? 'rotate-180 text-[#362016]' : ''
                      }`}
                    />
                  </div>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 sm:px-5 pb-5 pt-2 text-xs sm:text-sm text-[#4A2C1E]/85 leading-relaxed border-t border-[#D7BD96]/35">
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
