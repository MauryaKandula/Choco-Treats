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
    <footer className="relative bg-[#090605] text-[#F5ECE2] pt-16 pb-28 md:pb-12 border-t border-[rgba(215,189,150,0.14)] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[rgba(215,189,150,0.12)]">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="inline-flex items-center text-left cursor-pointer touch-press"
              aria-label={`${businessConfig.brandName} Home`}
            >
              <BrandLogo variant="compact" brandName={businessConfig.brandName} theme="dark" />
            </button>
            <p className="text-base font-serif-luxury italic text-[#D4AF7A]">
              “{businessConfig.tagline}”
            </p>
            <p className="text-xs text-[#B39F8D] leading-relaxed max-w-sm">
              Small-batch handcrafted chocolates in Visakhapatnam. Signature packs, custom gift
              boxes with complimentary bespoke message cards, and celebration bulk orders.
            </p>

            <div className="pt-1 space-y-2.5 text-xs text-[#F5ECE2]/90">
              <div className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-[#D4AF7A] shrink-0" />
                <a
                  href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
                  className="hover:text-[#D4AF7A] font-mono transition-colors"
                >
                  {businessConfig.businessPhone}
                </a>
              </div>
              {businessConfig.emailConfirmed && businessConfig.ownerEmail && (
                <div className="flex items-center gap-2.5">
                  <Mail className="w-3.5 h-3.5 text-[#D4AF7A] shrink-0" />
                  <a
                    href={`mailto:${businessConfig.ownerEmail}`}
                    className="hover:text-[#D4AF7A] underline underline-offset-4 decoration-[rgba(215,189,150,0.3)] transition-colors"
                  >
                    {businessConfig.ownerEmail}
                  </a>
                </div>
              )}
              <div className="flex items-center gap-2.5 text-[#B39F8D]">
                <MapPin className="w-3.5 h-3.5 text-[#D4AF7A] shrink-0" />
                <span>{businessConfig.serviceableCity}</span>
              </div>
            </div>
          </div>

          {/* Boutique Navigation */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF7A]">
              Boutique
            </h4>
            <ul className="space-y-2 text-xs text-[#B39F8D]">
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
                    className="py-0.5 hover:text-[#F5ECE2] transition-colors cursor-pointer text-left"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Statutory Legal & Consumer Rights */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF7A]">
              Legal & Consumer Care
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-y-2 text-xs text-[#B39F8D]">
              {legalLinks.map((item) => (
                <li key={item.slug}>
                  <button
                    type="button"
                    onClick={() => openLegalPolicy(item.slug)}
                    className="py-0.5 hover:text-[#F5ECE2] transition-colors cursor-pointer text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct WhatsApp & Support Column */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF7A]">
              Direct Ordering Desk
            </h4>
            <p className="text-xs text-[#B39F8D] leading-relaxed">
              Need custom occasion hampers, wedding favours, or bulk pricing? Reach our
              Visakhapatnam studio directly by phone or WhatsApp.
            </p>
            <div className="pt-1 flex flex-col gap-2.5">
              <a
                href={businessConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[#17100D] hover:bg-[#1E1410] border border-[rgba(215,189,150,0.28)] hover:border-[#D4AF7A] text-xs text-[#F5ECE2] font-medium transition-colors w-fit"
              >
                <MessageCircle className="w-4 h-4 text-[#D4AF7A]" />
                <span>WhatsApp {businessConfig.businessPhone}</span>
              </a>

              {businessConfig.featureFlags.enablePublicCertificates && (
                <button
                  type="button"
                  onClick={() => handleNav('certifications')}
                  className="inline-flex items-center gap-2 px-4 min-h-[40px] rounded-xl bg-[#120C0A] hover:bg-[#1E1410] text-xs text-[#D4AF7A] font-medium transition-colors w-fit border border-[rgba(215,189,150,0.16)] cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Food Safety & Certifications</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Discreet Admin Portal Link */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B39F8D]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span>
              © {new Date().getFullYear()} {businessConfig.brandName} · chocobyammu.com ·
              Visakhapatnam, India.
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Built by{' '}
              <a
                href="https://mauryakandula.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D4AF7A] hover:text-[#F5ECE2] underline underline-offset-4 decoration-[rgba(215,189,150,0.3)] transition-colors"
              >
                Maurya Kandula
              </a>
            </span>
          </div>

          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-2 text-[11px] text-[#B39F8D] hover:text-[#D4AF7A] transition-colors cursor-pointer"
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
