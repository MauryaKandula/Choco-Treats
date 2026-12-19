import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const HomeFAQ: React.FC = () => {
  const { businessConfig } = useApp();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: 'What are the verified pack prices across your collection?',
      a: 'All prices are per specified pack: Berry White Chocolate (Pack of 3) ₹100 regular / ₹80 bulk; Berry Dark Chocolate (Pack of 3) ₹100 regular / ₹80 bulk; Dry Fruit Chocolate (Pack of 4) ₹60 regular / ₹50 bulk; White Chocolate Strips (Pack of 6) ₹120 regular / ₹100 bulk; Plain Chocolate Lollipop (Pack of 5) ₹100 regular / ₹80 bulk; Coffee Chocolate Package (Pack of 10) ₹150 regular (bulk on enquiry); and Coffee Chocolate / Coffee Crunch (Pack of 50) ₹700 regular / ₹600 bulk (enquire to confirm mix).',
    },
    {
      q: 'How does bulk pack pricing work?',
      a: businessConfig.bulkMinPacks
        ? `Bulk pack pricing applies automatically when you order ${businessConfig.bulkMinPacks} or more eligible packs. You can also submit an event or retailer enquiry on our Bulk Orders page.`
        : `Bulk pack rates are available for events, cafés, return gifts, and retail stockists. Minimum pack thresholds are confirmed directly with the studio via our Bulk Orders page or WhatsApp (${businessConfig.businessPhone}).`,
    },
    {
      q: 'How do local delivery and studio pickup work in Visakhapatnam?',
      a: 'Because small-batch handcrafted chocolate is heat-sensitive, we prioritize local delivery within Visakhapatnam and complimentary studio self-pickup. Delivery fees and exact dispatch windows are confirmed transparently before your batch is prepared.',
    },
    {
      q: 'How should handcrafted chocolates be stored?',
      a: 'Keep your chocolates in a cool, dry place away from direct sunlight and strong odours. In warm weather, store them in an airtight container in the refrigerator and let them rest sealed at room temperature for 10 minutes before unwrapping.',
    },
    {
      q: 'How do I place or track an order?',
      a: `Add your preferred packs to your bag, optionally attach a personalized gift card note, and either place an order directly when live checkout is active or send your prepared order via WhatsApp (${businessConfig.businessPhone}). You can track confirmed orders on the Track Order page using your Order Reference and the last 4 digits of your phone number.`,
    },
  ];

  return (
    <section className="relative py-14 sm:py-20 border-b border-[#C4A477]/30 overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
            <span>Customer & Bulk Guidance</span>
            <span aria-hidden="true">·</span>
            <span>Pack Pricing & Care</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-[#382018]/80">
            Clear answers on verified pack pricing, bulk enquiries, gifting, and local Visakhapatnam
            delivery.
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
                  <span className="font-serif-luxury font-bold text-base sm:text-lg text-[#21130F] leading-snug">
                    {faq.q}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-[#FAF5EC] flex items-center justify-center text-[#593829] shrink-0">
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-250 ${
                        isOpen ? 'rotate-180 text-[#21130F]' : ''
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
                      <div className="px-4 sm:px-5 pb-5 pt-2 text-xs sm:text-sm text-[#382018]/85 leading-relaxed border-t border-[#C4A477]/35">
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
