import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { BrandLogo } from '../brand/Logo.tsx';
import { MessageCircle, Mail, Phone, MapPin, ShieldCheck, Lock } from 'lucide-react';
import { ActiveTab, LegalPolicySlug } from '../../types/index.ts';

export const Footer: React.FC = () => {
  const { setActiveTab, openLegalPolicy, businessConfig } = useApp();

  const handleNav = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const legalLinks: { slug: LegalPolicySlug; label: string }[] = [
    { slug: 'terms', label: 'Terms & Conditions' },
    { slug: 'privacy', label: 'Privacy Policy (DPDP)' },
    { slug: 'shipping', label: 'Shipping & Delivery' },
    { slug: 'refunds', label: 'Returns & Refunds' },
    { slug: 'cancellation', label: 'Cancellation Policy' },
    { slug: 'food-safety', label: 'Food Safety & Allergens' },
    { slug: 'grievance', label: 'Grievance Redressal' },
    { slug: 'cookies', label: 'Cookies & Storage' },
    { slug: 'ip', label: 'Intellectual Property' },
  ];

  return (
    <footer className="relative bg-gradient-to-b from-[#2E1A13] to-[#21130F] text-[#FAF5EC] pt-16 pb-24 md:pb-12 border-t border-[#C4A477]/25 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#C4A477]/20">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo variant="compact" brandName={businessConfig.brandName} theme="dark" />
            <p className="text-sm font-serif-luxury italic text-[#C4A477]">
              “{businessConfig.tagline}”
            </p>
            <p className="text-xs text-[#EFE4D4]/80 leading-relaxed max-w-sm">
              Handcrafted small-batch artisan chocolates in Visakhapatnam. Curated chocolate packs,
              custom gift boxes, complimentary bespoke gift cards, and celebration bulk orders.
            </p>

            <div className="pt-1 space-y-2 text-xs text-[#EFE4D4]/90">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#C4A477] shrink-0" />
                <a href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`} className="hover:text-white font-mono">
                  {businessConfig.businessPhone}
                </a>
              </div>
              {businessConfig.emailConfirmed && businessConfig.ownerEmail && (
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#C4A477] shrink-0" />
                  <a
                    href={`mailto:${businessConfig.ownerEmail}`}
                    className="hover:text-white underline underline-offset-2 transition-colors"
                  >
                    {businessConfig.ownerEmail}
                  </a>
                </div>
              )}
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#C4A477] shrink-0" />
                <span>{businessConfig.serviceableCity}</span>
              </div>
            </div>
          </div>

          {/* Boutique Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C4A477]">
              Boutique
            </h4>
            <ul className="space-y-2 text-xs text-[#FAF5EC]/80">
              {[
                { id: 'home' as ActiveTab, label: 'Home' },
                { id: 'shop' as ActiveTab, label: 'Shop Chocolates' },
                { id: 'customize' as ActiveTab, label: 'Custom Gift Box' },
                { id: 'bulk' as ActiveTab, label: 'Bulk & Corporate' },
                { id: 'track' as ActiveTab, label: 'Track Order' },
                { id: 'story' as ActiveTab, label: 'Our Story' },
                { id: 'contact' as ActiveTab, label: 'Contact & FAQ' },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleNav(link.id)}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Statutory Legal & Consumer Rights */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C4A477]">
              Legal & Consumer Care
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-y-2 text-xs text-[#FAF5EC]/80">
              {legalLinks.map((item) => (
                <li key={item.slug}>
                  <button
                    type="button"
                    onClick={() => openLegalPolicy(item.slug)}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct WhatsApp & Support Column */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C4A477]">
              Direct Ordering Desk
            </h4>
            <p className="text-xs text-[#EFE4D4]/80 leading-relaxed">
              Need custom occasion hampers, wedding favours, or bulk pricing? Reach our
              Visakhapatnam studio directly by phone or WhatsApp.
            </p>
            <div className="pt-1 flex flex-col gap-2.5">
              <a
                href={businessConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs text-white font-semibold transition-colors w-fit"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp {businessConfig.businessPhone}</span>
              </a>

              {businessConfig.featureFlags.enablePublicCertificates && (
                <button
                  type="button"
                  onClick={() => handleNav('certifications')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#382018] hover:bg-[#593829] text-xs text-[#C4A477] font-medium transition-colors w-fit border border-[#C4A477]/25 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Food Safety & Certifications</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Discreet Admin Portal Link */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#EFE4D4]/65">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span>
              © {new Date().getFullYear()} {businessConfig.brandName} · chocobyammu.com · Visakhapatnam, India.
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Built by{' '}
              <a
                href="https://mauryakandula.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#C4A477] hover:text-[#FAF5EC] underline underline-offset-2 transition-colors"
              >
                Maurya Kandula
              </a>
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="inline-flex items-center gap-1.5 text-[11px] text-[#C4A477]/75 hover:text-[#FAF5EC] transition-colors cursor-pointer"
            title="Restricted Staff & Owner Administration Portal"
          >
            <Lock className="w-3 h-3" />
            <span>Staff Portal</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
