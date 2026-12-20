import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { HomeFAQ } from '../home/HomeFAQ.tsx';
import { Phone, Mail, MapPin, Clock, MessageCircle, ShieldCheck } from 'lucide-react';

export const ContactView: React.FC = () => {
  const { businessConfig, openLegalPolicy } = useApp();
  const showEmail = Boolean(businessConfig.emailConfirmed && businessConfig.ownerEmail);

  return (
    <div className="py-10 sm:py-16 space-y-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2.5 border-b border-[rgba(215,189,150,0.14)] pb-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium">
            Choco by Ammu · Direct Support
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium font-serif-luxury text-[#F5ECE2]">
            Contact & Customer Care
          </h1>
          <p className="text-sm sm:text-base text-[#B39F8D] max-w-2xl leading-relaxed">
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
          <div className="rounded-2xl p-5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] space-y-2">
            <Phone className="w-5 h-5 text-[#D4AF7A]" />
            <h2 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">Order Desk</h2>
            <a
              href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
              className="text-xs font-mono font-medium text-[#F5ECE2] hover:text-[#D4AF7A] transition-colors block"
            >
              {businessConfig.businessPhone}
            </a>
            <a
              href={businessConfig.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF7A] hover:text-[#F5ECE2] pt-1 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          {showEmail && (
            <div className="rounded-2xl p-5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] space-y-2">
              <Mail className="w-5 h-5 text-[#D4AF7A]" />
              <h2 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">Email</h2>
              <a
                href={`mailto:${businessConfig.ownerEmail}`}
                className="text-xs font-medium text-[#F5ECE2] hover:text-[#D4AF7A] break-all block transition-colors"
              >
                {businessConfig.ownerEmail}
              </a>
              <p className="text-[11px] text-[#B39F8D]">For bulk quotes & order summaries</p>
            </div>
          )}

          <div className="rounded-2xl p-5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] space-y-2">
            <MapPin className="w-5 h-5 text-[#D4AF7A]" />
            <h2 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">Service Region</h2>
            <p className="text-xs font-medium text-[#F5ECE2]">{businessConfig.serviceableCity}</p>
            <p className="text-[11px] text-[#B39F8D]">Local delivery & studio self-pickup</p>
          </div>

          <div className="rounded-2xl p-5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] space-y-2">
            <Clock className="w-5 h-5 text-[#D4AF7A]" />
            <h2 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">Studio Hours</h2>
            <p className="text-xs font-medium text-[#F5ECE2]">{businessConfig.openingHours}</p>
            <button
              type="button"
              onClick={() => openLegalPolicy('grievance')}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D4AF7A] hover:text-[#F5ECE2] cursor-pointer pt-1 transition-colors"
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
