import React from 'react';
import { motion } from 'motion/react';
import { MessageCircle, Gift, Truck } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const OrderingSteps: React.FC = () => {
  const { businessConfig } = useApp();

  const steps = [
    {
      num: '01',
      title: 'Choose Your Verified Studio Packs',
      desc: 'Browse Berry White & Dark Packs (3 pcs), Dry Fruit Cups (4 pcs), White Chocolate Strips (6 pcs), Plain Lollipops (5 pcs), and Coffee Packages (10 pcs) with transparent pack pricing.',
      icon: Gift,
    },
    {
      num: '02',
      title: 'Personalize & Submit Your Order',
      desc: `Add an optional bespoke gift message card in your bag and confirm your order directly or via WhatsApp (${businessConfig.businessPhone}) with ${businessConfig.ownerName}.`,
      icon: MessageCircle,
    },
    {
      num: '03',
      title: 'Freshly Prepared & Delivered Locally',
      desc: 'We confirm your local Visakhapatnam delivery slot or complimentary studio pickup and share a verified order reference for live stage tracking.',
      icon: Truck,
    },
  ];

  return (
    <section className="relative py-16 sm:py-20 border-b border-[#C4A477]/30 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
            <span>Simple & Personal</span>
            <span aria-hidden="true">·</span>
            <span>Direct Kitchen Service</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
            How Studio Ordering Works
          </h2>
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
                  <div className="w-12 h-12 rounded-xl bg-[#FAF5EC] border border-[#C4A477]/40 flex items-center justify-center text-[#7D4C35]">
                    <Icon className="w-5 h-5 text-[#7D4C35]" />
                  </div>
                  <span className="font-serif-luxury text-3xl font-bold text-[#C4A477]/60">
                    {step.num}
                  </span>
                </div>

                <h3 className="text-xl font-bold font-serif-luxury text-[#21130F] mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-[#382018]/80 leading-relaxed">{step.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
