import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { HomeFAQ } from '../home/HomeFAQ.tsx';
import { Phone, Mail, MapPin, Clock, MessageCircle, ShieldCheck } from 'lucide-react';

export const ContactView: React.FC = () => {
  const { businessConfig, openLegalPolicy } = useApp();
  const showEmail = Boolean(businessConfig.emailConfirmed && businessConfig.ownerEmail);

  return (
    <div className="py-12 sm:py-16 space-y-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2.5 border-b border-[#C4A477]/35 pb-6">
          <div className="text-xs uppercase tracking-widest text-[#593829] font-semibold">
            Choco by Ammu · Direct Support
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#21130F]">
            Contact & Customer Care
          </h1>
          <p className="text-sm sm:text-base text-[#382018]/80 max-w-2xl">
            Speak directly with {businessConfig.ownerName} for handcrafted chocolate packs, custom
            gift boxes, bespoke gift message cards, bulk event quotes, or Visakhapatnam delivery
            coordination.
          </p>
        </div>

        <div
          className={`grid grid-cols-1 md:grid-cols-2 ${
            showEmail ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          } gap-4`}
        >
          <div className="soft-surface-card rounded-2xl p-5 space-y-2">
            <Phone className="w-5 h-5 text-[#593829]" />
            <h2 className="font-serif-luxury font-bold text-lg text-[#21130F]">Order Desk</h2>
            <a
              href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
              className="text-xs font-mono font-semibold text-[#382018] hover:underline block"
            >
              {businessConfig.businessPhone}
            </a>
            <a
              href={businessConfig.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline pt-1"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          {showEmail && (
            <div className="soft-surface-card rounded-2xl p-5 space-y-2">
              <Mail className="w-5 h-5 text-[#593829]" />
              <h2 className="font-serif-luxury font-bold text-lg text-[#21130F]">Email</h2>
              <a
                href={`mailto:${businessConfig.ownerEmail}`}
                className="text-xs font-semibold text-[#382018] hover:underline break-all block"
              >
                {businessConfig.ownerEmail}
              </a>
              <p className="text-[11px] text-[#593829]">For bulk quotes & invoices</p>
            </div>
          )}

          <div className="soft-surface-card rounded-2xl p-5 space-y-2">
            <MapPin className="w-5 h-5 text-[#593829]" />
            <h2 className="font-serif-luxury font-bold text-lg text-[#21130F]">Service Region</h2>
            <p className="text-xs font-semibold text-[#382018]">{businessConfig.serviceableCity}</p>
            <p className="text-[11px] text-[#593829]">Local delivery & studio self-pickup</p>
          </div>

          <div className="soft-surface-card rounded-2xl p-5 space-y-2">
            <Clock className="w-5 h-5 text-[#593829]" />
            <h2 className="font-serif-luxury font-bold text-lg text-[#21130F]">Studio Hours</h2>
            <p className="text-xs font-semibold text-[#382018]">{businessConfig.openingHours}</p>
            <button
              type="button"
              onClick={() => openLegalPolicy('grievance')}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#593829] hover:underline cursor-pointer pt-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Grievance Redressal</span>
            </button>
          </div>
        </div>
      </div>

      <HomeFAQ />
    </div>
  );
};
