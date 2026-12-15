import React from 'react';
import { motion } from 'motion/react';
import { MessageCircle, Gift, Truck } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const OrderingSteps: React.FC = () => {
  const { businessConfig } = useApp();

  const steps = [
    {
      num: '01',
      title: 'Tap + on Any Flavor or Gift Box',
      desc: 'Add Coffee & Milk (₹15), Dry Fruits (₹20), Berry Infusions (₹25), Kunafa (₹30), or 6/12-Piece Gift Boxes directly from the catalog cards. Order 12+ pieces to unlock Bulk pricing automatically!',
      icon: Gift,
    },
    {
      num: '02',
      title: '1-Tap WhatsApp or Email Checkout',
      desc: `Review your live bulk savings in the Smart Order Drawer and launch a pre-formatted WhatsApp message or email to ${businessConfig.ownerName} (${businessConfig.ownerEmail}) with zero mandatory signups.`,
      icon: MessageCircle,
    },
    {
      num: '03',
      title: 'Freshly Tempered & Delivered',
      desc: 'We confirm your custom recipe, one-time-use mould preference, and local doorstep delivery or free kitchen pickup before hand-tempering your batch.',
      icon: Truck,
    },
  ];

  return (
    <section className="relative py-16 sm:py-20 border-b border-[#D7BD96]/30 overflow-hidden">
      <div
        className="smudge-blob-caramel absolute -bottom-16 left-1/3 w-96 h-96 rounded-full"
        aria-hidden="true"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
            <span>Simple & Personal</span>
            <span aria-hidden="true">·</span>
            <span>Direct Kitchen Service</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#362016] tracking-tight">
            How Smart Ordering Works
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#4A2C1E]/80">
            Because our chocolates are made in small handmade batches without artificial
            preservatives, we connect directly to ensure peak freshness for every single and bulk
            order.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 relative">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="relative soft-surface-card p-7 sm:p-8 rounded-2xl flex flex-col items-start transition-shadow duration-300 hover:shadow-lg"
              >
                <div className="flex items-center justify-between w-full mb-6">
                  <div className="w-12 h-12 rounded-xl bg-[#F8EFE4] border border-[#D7BD96]/40 flex items-center justify-center text-[#7D4C35]">
                    <Icon className="w-5 h-5 text-[#7D4C35]" />
                  </div>
                  <span className="font-serif-luxury text-3xl font-bold text-[#C99C76]/60">
                    {step.num}
                  </span>
                </div>

                <h3 className="text-xl font-bold font-serif-luxury text-[#362016] mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-[#4A2C1E]/80 leading-relaxed">{step.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
