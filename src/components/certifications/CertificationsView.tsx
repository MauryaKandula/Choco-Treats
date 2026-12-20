import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import {
  ShieldCheck,
  ExternalLink,
  AlertTriangle,
  ThermometerSnowflake,
  FileCheck2,
  Clock,
} from 'lucide-react';

export const CertificationsView: React.FC = () => {
  const { certificates, businessConfig, openLegalPolicy } = useApp();

  return (
    <section className="py-10 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="space-y-3 border-b border-[rgba(215,189,150,0.14)] pb-6">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium">
            <span>Choco by Ammu</span>
            <span aria-hidden="true">·</span>
            <span>Food Safety &amp; Regulatory Transparency</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium font-serif-luxury text-[#F5ECE2] tracking-tight">
            Certifications, Food Safety &amp; Allergens
          </h1>
          <p className="text-sm sm:text-base text-[#B39F8D] max-w-2xl leading-relaxed">
            We publish only verified, owner-approved business and food-safety documentation. Private
            identity details are redacted prior to public display, and unverified credentials are
            never fabricated or displayed as active.
          </p>
        </div>

        {/* Certificate Cards */}
        <div className="space-y-4">
          <h2 className="text-2xl font-serif-luxury font-medium text-[#F5ECE2]">
            Business &amp; Food Safety Licences
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {certificates.map((cert) => {
              const isVerified = cert.verificationStatus === 'verified';
              return (
                <div
                  key={cert.id}
                  className="rounded-2xl p-5 sm:p-6 bg-[#17100D] border border-[rgba(215,189,150,0.16)] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.2)] flex items-center justify-center shrink-0">
                        <FileCheck2 className="w-5 h-5 text-[#D4AF7A]" />
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2.5 py-1 rounded-md border ${
                          isVerified
                            ? 'bg-emerald-950/50 text-emerald-200 border-emerald-500/35'
                            : 'bg-[#120C0A] text-[#D4AF7A] border-[rgba(215,189,150,0.22)]'
                        }`}
                      >
                        {isVerified
                          ? 'Verified & Published'
                          : cert.verificationStatus === 'pending_verification'
                            ? 'Pending Verification'
                            : 'Awaiting Owner Upload'}
                      </span>
                    </div>

                    <h3 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                      {cert.name}
                    </h3>
                    <p className="text-xs text-[#D4AF7A]">{cert.issuingAuthority}</p>

                    <dl className="pt-2.5 space-y-1.5 text-xs border-t border-[rgba(215,189,150,0.12)]">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#B39F8D]">Registration No.</dt>
                        <dd className="font-mono font-medium text-[#F5ECE2] text-right">
                          {cert.registrationNumber}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#B39F8D]">Validity</dt>
                        <dd className="font-mono text-[#F5ECE2] text-right">
                          {cert.issueDate} — {cert.expiryDate}
                        </dd>
                      </div>
                    </dl>

                    <p className="text-[11px] text-[#B39F8D] leading-relaxed pt-1">
                      {cert.renewalNote}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[rgba(215,189,150,0.12)] flex items-center justify-between text-xs">
                    <a
                      href={cert.verificationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-[#D4AF7A] hover:text-[#F5ECE2] underline underline-offset-4 transition-colors"
                    >
                      <span>Official Verification Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {cert.redactedForPublic && (
                      <span className="text-[10px] text-[#B39F8D]">PII Redacted</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Allergen & Kitchen Hygiene Standards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl p-5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] space-y-2.5">
            <AlertTriangle className="w-5 h-5 text-[#D4AF7A]" />
            <h3 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">
              Allergen &amp; Cross-Contamination Disclosure
            </h3>
            <p className="text-xs text-[#B39F8D] leading-relaxed">
              Our small-batch kitchen in Visakhapatnam handles{' '}
              <strong className="text-[#F5ECE2]">
                milk/dairy, tree nuts (including almonds), dried berries, coffee, and cocoa
              </strong>
              . Final ingredient and allergen labels are verified directly with the owner and
              printed prior to dispatch; trace cross-contact is possible across batches.
            </p>
          </div>

          <div className="rounded-2xl p-5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] space-y-2.5">
            <ThermometerSnowflake className="w-5 h-5 text-[#D4AF7A]" />
            <h3 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">
              Temperature-Sensitive Handling
            </h3>
            <p className="text-xs text-[#B39F8D] leading-relaxed">
              Hand-tempered chocolate is sensitive to warmth. Store your chocolates between{' '}
              <strong className="text-[#F5ECE2]">16°C and 22°C</strong> away from humidity and
              direct sunlight; avoid deep freezing to prevent condensation bloom.
            </p>
          </div>

          <div className="rounded-2xl p-5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] space-y-2.5">
            <Clock className="w-5 h-5 text-[#D4AF7A]" />
            <h3 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">
              Batch Traceability &amp; Freshness
            </h3>
            <p className="text-xs text-[#B39F8D] leading-relaxed">
              Every order is tempered in small batches to order. Batch date, net weight,
              ingredients, and allergen labels are verified by the studio prior to commercial
              dispatch.
            </p>
          </div>
        </div>

        {/* Consumer Safety Footer Banner */}
        <div className="p-6 rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.22)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] text-[#D4AF7A] font-medium uppercase tracking-[0.18em]">
              <ShieldCheck className="w-4 h-4" />
              <span>Food Safety Queries &amp; Allergen Assistance</span>
            </div>
            <p className="text-xs sm:text-sm text-[#B39F8D]">
              Need ingredient details for an event or allergy check? Contact{' '}
              {businessConfig.ownerName} at{' '}
              <strong className="text-[#F5ECE2] font-mono">{businessConfig.businessPhone}</strong>{' '}
              or submit a formal food safety query.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLegalPolicy('grievance')}
            className="btn-gold min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
          >
            Open Grievance &amp; Safety Desk
          </button>
        </div>
      </div>
    </section>
  );
};
