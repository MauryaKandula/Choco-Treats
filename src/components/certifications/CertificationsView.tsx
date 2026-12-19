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
    <section className="py-12 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="space-y-3 border-b border-[#C4A477]/35 pb-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#593829] font-semibold">
            <span>Choco by Ammu</span>
            <span aria-hidden="true">·</span>
            <span>Food Safety & Regulatory Transparency</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
            Certifications, Food Safety & Allergens
          </h1>
          <p className="text-sm sm:text-base text-[#382018]/80 max-w-2xl leading-relaxed">
            We publish only verified, owner-approved business and food-safety documentation. Private
            identity details are redacted prior to public display, and unverified credentials are never
            fabricated or displayed as active.
          </p>
        </div>

        {/* Certificate Cards */}
        <div className="space-y-4">
          <h2 className="text-xl font-serif-luxury font-bold text-[#21130F]">
            Business & Food Safety Licences
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {certificates.map((cert) => {
              const isVerified = cert.verificationStatus === 'verified';
              return (
                <div
                  key={cert.id}
                  className="soft-surface-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#382018] text-[#FAF5EC] flex items-center justify-center shrink-0">
                        <FileCheck2 className="w-5 h-5 text-[#C4A477]" />
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border ${
                          isVerified
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            : 'bg-[#FFFDF9] text-[#593829] border-[#C4A477]/50'
                        }`}
                      >
                        {isVerified
                          ? 'Verified & Published'
                          : cert.verificationStatus === 'pending_verification'
                          ? 'Pending Verification'
                          : 'Awaiting Owner Upload'}
                      </span>
                    </div>

                    <h3 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                      {cert.name}
                    </h3>
                    <p className="text-xs text-[#593829] font-medium">{cert.issuingAuthority}</p>

                    <dl className="pt-2 space-y-1.5 text-xs border-t border-[#C4A477]/30">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#593829]">Registration No.</dt>
                        <dd className="font-mono font-semibold text-[#21130F] text-right">
                          {cert.registrationNumber}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#593829]">Validity</dt>
                        <dd className="font-mono text-[#382018] text-right">
                          {cert.issueDate} — {cert.expiryDate}
                        </dd>
                      </div>
                    </dl>

                    <p className="text-[11px] text-[#382018]/75 leading-relaxed pt-1">
                      {cert.renewalNote}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#C4A477]/30 flex items-center justify-between text-xs">
                    <a
                      href={cert.verificationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#382018] hover:text-[#593829] underline underline-offset-2"
                    >
                      <span>Official Verification Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {cert.redactedForPublic && (
                      <span className="text-[10px] text-[#593829]">PII Redacted</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Allergen & Kitchen Hygiene Standards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="soft-surface-card rounded-2xl p-5 space-y-2.5">
            <AlertTriangle className="w-5 h-5 text-[#B98459]" />
            <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">
              Allergen & Cross-Contamination Disclosure
            </h3>
            <p className="text-xs text-[#382018]/85 leading-relaxed">
              Our small-batch kitchen in Visakhapatnam handles{' '}
              <strong>milk/dairy, tree nuts (including almonds), dried berries, coffee, and cocoa</strong>.
              Final ingredient and allergen labels are verified directly with the owner and printed
              prior to dispatch; trace cross-contact is possible across batches.
            </p>
          </div>

          <div className="soft-surface-card rounded-2xl p-5 space-y-2.5">
            <ThermometerSnowflake className="w-5 h-5 text-[#593829]" />
            <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">
              Temperature-Sensitive Handling
            </h3>
            <p className="text-xs text-[#382018]/85 leading-relaxed">
              Hand-tempered cocoa butter melts near 32°C. Local Visakhapatnam deliveries travel in
              insulated cool-pouches. Store your chocolates between <strong>16°C and 22°C</strong> away
              from humidity and direct sunlight; avoid deep freezing to prevent sugar bloom.
            </p>
          </div>

          <div className="soft-surface-card rounded-2xl p-5 space-y-2.5">
            <Clock className="w-5 h-5 text-[#593829]" />
            <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">
              Batch Traceability & Freshness
            </h3>
            <p className="text-xs text-[#382018]/85 leading-relaxed">
              Every order is tempered in fresh small batches with no synthetic preservatives. Batch
              date, net weight, ingredients, and allergen labels are printed on each commercial box
              prior to dispatch.
            </p>
          </div>
        </div>

        {/* Consumer Safety Footer Banner */}
        <div className="p-5 sm:p-6 rounded-2xl bg-[#382018] text-[#FAF5EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#C4A477] font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Food Safety Queries & Allergen Assistance</span>
            </div>
            <p className="text-xs sm:text-sm text-[#FAF5EC]/85">
              Need full ingredient sheets for an event or allergy check? Contact {businessConfig.ownerName}{' '}
              at <strong>{businessConfig.businessPhone}</strong> or submit a formal food safety query.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLegalPolicy('grievance')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C4A477] hover:bg-[#B98459] text-[#21130F] text-xs font-semibold shrink-0 cursor-pointer"
          >
            Open Grievance & Safety Desk
          </button>
        </div>
      </div>
    </section>
  );
};
