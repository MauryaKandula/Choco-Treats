import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { LegalPolicySlug } from '../../types/index.ts';
import {
  FileText,
  Shield,
  Truck,
  RotateCcw,
  Ban,
  AlertTriangle,
  MessageSquareWarning,
  Cookie,
  Scale,
  CheckCircle2,
  Search,
} from 'lucide-react';

const POLICY_TABS: {
  slug: LegalPolicySlug;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { slug: 'terms', label: 'Terms & Conditions', icon: FileText },
  { slug: 'privacy', label: 'Privacy Policy (DPDP)', icon: Shield },
  { slug: 'shipping', label: 'Shipping & Delivery', icon: Truck },
  { slug: 'refunds', label: 'Returns & Refunds', icon: RotateCcw },
  { slug: 'cancellation', label: 'Cancellation Policy', icon: Ban },
  { slug: 'food-safety', label: 'Food Safety & Allergens', icon: AlertTriangle },
  { slug: 'grievance', label: 'Grievance Redressal', icon: MessageSquareWarning },
  { slug: 'cookies', label: 'Cookies & Storage', icon: Cookie },
  { slug: 'ip', label: 'Intellectual Property', icon: Scale },
];

export const LegalPagesView: React.FC = () => {
  const { activeLegalPolicy, openLegalPolicy, businessConfig, showToast } = useApp();

  // Grievance submission state
  const [gName, setGName] = useState('');
  const [gEmail, setGEmail] = useState('');
  const [gPhone, setGPhone] = useState('');
  const [gOrderId, setGOrderId] = useState('');
  const [gCategory, setGCategory] = useState<
    'order_issue' | 'quality_food_safety' | 'delivery' | 'privacy_data' | 'bulk_enquiry' | 'other'
  >('order_issue');
  const [gDesc, setGDesc] = useState('');
  const [gSubmitting, setGSubmitting] = useState(false);
  const [gError, setGError] = useState<string | null>(null);
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);

  // Ticket status lookup state
  const [lookupId, setLookupId] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    ticketId: string;
    status: string;
    category: string;
    createdAt: string;
    resolutionNote?: string;
  } | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const handleGrievanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGError(null);
    setGSubmitting(true);
    try {
      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: gName,
          email: gEmail,
          phone: gPhone,
          orderId: gOrderId,
          category: gCategory,
          description: gDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not submit grievance.');
      }
      setCreatedTicketId(data.grievance.ticketId);
      setGName('');
      setGEmail('');
      setGPhone('');
      setGOrderId('');
      setGDesc('');
      showToast(`Grievance ticket ${data.grievance.ticketId} registered.`);
    } catch (err) {
      setGError(err instanceof Error ? err.message : 'Unable to submit grievance.');
    } finally {
      setGSubmitting(false);
    }
  };

  const handleTicketLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    if (!lookupId.trim()) return;
    try {
      const res = await fetch(`/api/grievances/${encodeURIComponent(lookupId.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data?.error || 'Ticket not found.');
        return;
      }
      setLookupResult(data.grievance);
    } catch {
      setLookupError('Unable to check ticket right now.');
    }
  };

  const inputClass =
    'min-h-[44px] px-3.5 py-2 text-xs bg-[#120C0A] text-[#F5ECE2] placeholder:text-[#B39F8D]/55 rounded-xl border border-[rgba(215,189,150,0.2)] focus:border-[#D4AF7A] outline-none';

  return (
    <section className="py-10 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-[rgba(215,189,150,0.14)] pb-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium mb-2">
            Choco by Ammu · chocobyammu.com · Legal &amp; Consumer Rights
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium font-serif-luxury text-[#F5ECE2]">
            Policies, Compliance &amp; Grievance Desk
          </h1>
          <p className="text-xs sm:text-sm text-[#B39F8D] mt-2 max-w-2xl leading-relaxed">
            Prepared for Indian e-commerce operations (Consumer Protection E-Commerce Rules, 2020
            &amp; DPDP Act, 2023). Statutory consumer rights are never waived.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar Navigation */}
          <nav aria-label="Legal Policies" className="lg:col-span-4 space-y-1.5">
            {POLICY_TABS.map((item) => {
              const Icon = item.icon;
              const isActive = activeLegalPolicy === item.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => openLegalPolicy(item.slug)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1E1410] text-[#F5ECE2] border border-[#D4AF7A]/55'
                      : 'bg-[#17100D] text-[#B39F8D] border border-[rgba(215,189,150,0.12)] hover:text-[#F5ECE2] hover:border-[rgba(215,189,150,0.3)]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#D4AF7A]' : 'text-[#B39F8D]'}`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Policy Document Body */}
          <article className="lg:col-span-8 rounded-3xl p-6 sm:p-8 bg-[#17100D] border border-[rgba(215,189,150,0.16)] space-y-5 text-sm text-[#B39F8D] leading-relaxed">
            {activeLegalPolicy === 'terms' && (
              <>
                <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Terms and Conditions
                </h2>
                <p>
                  Welcome to <strong className="text-[#F5ECE2]">Choco by Ammu</strong> (
                  <code className="text-[#D4AF7A]">https://chocobyammu.com</code>), operated by{' '}
                  {businessConfig.ownerName} in Visakhapatnam, Andhra Pradesh, India. By placing an
                  order or enquiry, you agree to these transparent terms.
                </p>
                <ul className="list-disc pl-5 space-y-2.5 text-xs sm:text-sm">
                  <li>
                    <strong className="text-[#F5ECE2]">Pricing &amp; Verification:</strong> All
                    prices are displayed in Indian Rupees (INR) with delivery charges shown clearly
                    prior to checkout. Final totals are computed and verified server-side. Custom
                    mould or recipe requests are clearly marked as quotation-based until confirmed
                    by the chocolatier.
                  </li>
                  <li>
                    <strong className="text-[#F5ECE2]">Small-Batch Preparation:</strong> Every batch
                    is freshly tempered to order. Order acceptance is subject to daily production
                    capacity ({businessConfig.dailyCapacityUnits} pieces/day) and ingredient
                    availability.
                  </li>
                  <li>
                    <strong className="text-[#F5ECE2]">No Dark Patterns:</strong> We never use
                    pre-ticked marketing consent boxes, drip pricing, forced account creation, or
                    artificial scarcity timers.
                  </li>
                </ul>
              </>
            )}

            {activeLegalPolicy === 'privacy' && (
              <>
                <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Privacy Policy (India DPDP Act, 2023 Aligned)
                </h2>
                <p>
                  Choco by Ammu collects only the minimum personal data strictly required to
                  prepare, confirm, and deliver your chocolate order: your name, mobile number,
                  delivery locality, and optional email address.
                </p>
                <ul className="list-disc pl-5 space-y-2.5 text-xs sm:text-sm">
                  <li>
                    <strong className="text-[#F5ECE2]">Purpose Limitation:</strong> Your contact
                    details are used solely for order fulfilment, delivery coordination, and status
                    updates you explicitly request. We never sell or rent customer data to
                    third-party brokers.
                  </li>
                  <li>
                    <strong className="text-[#F5ECE2]">Your Rights:</strong> Under the Digital
                    Personal Data Protection Act, 2023, you may request access, correction, or
                    deletion of your order contact records at any time via our Grievance Desk or by
                    contacting {businessConfig.businessPhone}
                    {businessConfig.emailConfirmed && businessConfig.ownerEmail ? (
                      <>
                        {' '}
                        or{' '}
                        <a
                          href={`mailto:${businessConfig.ownerEmail}`}
                          className="underline text-[#D4AF7A] font-medium"
                        >
                          {businessConfig.ownerEmail}
                        </a>
                      </>
                    ) : null}
                    .
                  </li>
                  <li>
                    <strong className="text-[#F5ECE2]">Data Retention:</strong> Order records are
                    retained only as long as required for customer support, food-safety batch
                    traceability, and statutory compliance.
                  </li>
                </ul>
              </>
            )}

            {activeLegalPolicy === 'shipping' && (
              <>
                <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Shipping &amp; Local Delivery Policy
                </h2>
                <p>
                  Because handcrafted tempered chocolate is sensitive to heat, Choco by Ammu
                  currently offers{' '}
                  <strong className="text-[#F5ECE2]">
                    local delivery within Visakhapatnam, Andhra Pradesh
                  </strong>{' '}
                  and{' '}
                  <strong className="text-[#F5ECE2]">free kitchen studio self-pickup</strong>. We do
                  not promise unverified nationwide courier shipping until cold-chain packaging is
                  validated.
                </p>
                <ul className="list-disc pl-5 space-y-2.5 text-xs sm:text-sm">
                  <li>
                    <strong className="text-[#F5ECE2]">Serviceable Pincodes:</strong>{' '}
                    <span className="font-mono text-[#F5ECE2]">
                      {businessConfig.serviceablePincodes.join(', ')}
                    </span>
                    .
                  </li>
                  <li>
                    <strong className="text-[#F5ECE2]">Delivery Fee:</strong>{' '}
                    {businessConfig.localDeliveryFee !== null
                      ? `₹${businessConfig.localDeliveryFee} flat local delivery fee${
                          businessConfig.freeDeliveryThreshold
                            ? `; complimentary on orders of ₹${businessConfig.freeDeliveryThreshold} and above`
                            : ''
                        }, or ₹0 for studio self-pickup.`
                      : 'Confirmed transparently based on drop distance in Visakhapatnam prior to order confirmation; ₹0 for studio self-pickup.'}
                  </li>
                  <li>
                    <strong className="text-[#F5ECE2]">Lead Time:</strong> Standard flavours require
                    12–24 hours; custom boxes and themed moulds require 24–48 hours advance notice.
                  </li>
                </ul>
              </>
            )}

            {activeLegalPolicy === 'refunds' && (
              <>
                <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Returns &amp; Refunds Policy
                </h2>
                <p>
                  Chocolates are perishable artisan food items; therefore, opened or partially
                  consumed boxes cannot be resold. However,{' '}
                  <strong className="text-[#F5ECE2]">
                    nothing in this policy limits your statutory rights under Indian consumer
                    protection law
                  </strong>
                  .
                </p>
                <ul className="list-disc pl-5 space-y-2.5 text-xs sm:text-sm">
                  <li>
                    <strong className="text-[#F5ECE2]">
                      Damaged, Melted, Wrong, or Defective Orders:
                    </strong>{' '}
                    If your order arrives melted, physically damaged, incomplete, or materially
                    different from what you ordered, contact us within 24 hours with a photograph at{' '}
                    {businessConfig.businessPhone} or via our Grievance Desk for a{' '}
                    <strong className="text-[#F5ECE2]">full replacement or 100% refund</strong>.
                  </li>
                  <li>
                    <strong className="text-[#F5ECE2]">Refund Timeline:</strong> Approved refunds
                    are processed back to your original UPI/payment method within 5–7 working days.
                  </li>
                </ul>
              </>
            )}

            {activeLegalPolicy === 'cancellation' && (
              <>
                <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Cancellation Policy
                </h2>
                <ul className="list-disc pl-5 space-y-2.5 text-xs sm:text-sm">
                  <li>
                    <strong className="text-[#F5ECE2]">Before Tempering Begins:</strong> Orders may
                    be cancelled free of charge at any time before batch tempering begins (typically
                    up to 12 hours prior to the scheduled delivery window).
                  </li>
                  <li>
                    <strong className="text-[#F5ECE2]">Custom / Bulk Orders:</strong> Once custom
                    moulds are commissioned or fresh tempering has commenced, please contact{' '}
                    {businessConfig.ownerName} immediately on {businessConfig.businessPhone} so we
                    can accommodate rescheduling or partial refunds fairly.
                  </li>
                </ul>
              </>
            )}

            {activeLegalPolicy === 'food-safety' && (
              <>
                <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Food Safety &amp; Allergen Information
                </h2>
                <p>
                  All chocolates are handcrafted in small batches in Visakhapatnam. Visible
                  ingredients and potential allergens (Milk/Dairy, Tree Nuts including Almonds,
                  Dried Berries, Coffee/Caffeine) are disclosed on each product card, with final
                  ingredient declarations verified directly by the owner prior to commercial
                  dispatch.
                </p>
                <p className="text-xs text-[#D4AF7A]">
                  Unverified licence numbers are never displayed. Verified registrations are
                  published only after owner confirmation.
                </p>
              </>
            )}

            {activeLegalPolicy === 'cookies' && (
              <>
                <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Cookies &amp; Local Storage Notice
                </h2>
                <p>
                  Choco by Ammu does <strong className="text-[#F5ECE2]">not</strong> use invasive
                  third-party advertising trackers or cross-site behavioural cookies.
                </p>
                <ul className="list-disc pl-5 space-y-2.5 text-xs sm:text-sm">
                  <li>
                    <strong className="text-[#F5ECE2]">
                      Essential Browser Storage (<code>localStorage</code>):
                    </strong>{' '}
                    Used strictly on your device to remember your shopping bag items, saved
                    chocolates, and bespoke gift card draft between visits. No payment credentials
                    or sensitive personal tokens are stored in browser storage.
                  </li>
                </ul>
              </>
            )}

            {activeLegalPolicy === 'ip' && (
              <>
                <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Intellectual Property &amp; Brand Notice
                </h2>
                <p>
                  The <strong className="text-[#F5ECE2]">Choco by Ammu</strong> brand name, custom
                  wordmarks, product photography, packaging concepts, and original website copy
                  belong to the business owner ({businessConfig.ownerName}). The registered
                  trademark symbol (®) is intentionally not displayed pending formal trademark
                  registration clearance under Class 30 / Class 35.
                </p>
              </>
            )}

            {activeLegalPolicy === 'grievance' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-serif-luxury font-medium text-[#F5ECE2]">
                    Grievance Redressal Officer &amp; Live Ticket Desk
                  </h2>
                  <p className="text-xs sm:text-sm mt-2">
                    In accordance with India’s Consumer Protection (E-Commerce) Rules, 2020, all
                    grievances are acknowledged immediately with a unique tracking ticket and
                    targeted for resolution within 48 hours to 30 days.
                  </p>
                  <div className="mt-3 p-4 rounded-2xl bg-[#120C0A] border border-[rgba(215,189,150,0.16)] text-xs space-y-1.5">
                    <div>
                      <strong className="text-[#F5ECE2]">Grievance Officer:</strong>{' '}
                      {businessConfig.ownerName} (Founder, Choco by Ammu)
                    </div>
                    {businessConfig.emailConfirmed && businessConfig.ownerEmail && (
                      <div>
                        <strong className="text-[#F5ECE2]">Email:</strong>{' '}
                        <a
                          href={`mailto:${businessConfig.ownerEmail}`}
                          className="text-[#D4AF7A] underline underline-offset-4"
                        >
                          {businessConfig.ownerEmail}
                        </a>
                      </div>
                    )}
                    <div>
                      <strong className="text-[#F5ECE2]">Phone / WhatsApp:</strong>{' '}
                      <span className="font-mono text-[#F5ECE2]">
                        {businessConfig.businessPhone}
                      </span>
                    </div>
                    <div>
                      <strong className="text-[#F5ECE2]">Service Region:</strong> Visakhapatnam,
                      Andhra Pradesh, India
                    </div>
                  </div>
                </div>

                {/* Live Grievance Form */}
                <form
                  onSubmit={handleGrievanceSubmit}
                  className="space-y-3.5 pt-4 border-t border-[rgba(215,189,150,0.14)]"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF7A]">
                    Submit a Formal Grievance
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={gName}
                      onChange={(e) => setGName(e.target.value)}
                      placeholder="Your Full Name *"
                      className={inputClass}
                    />
                    <input
                      type="email"
                      required
                      value={gEmail}
                      onChange={(e) => setGEmail(e.target.value)}
                      placeholder="Email Address *"
                      className={inputClass}
                    />
                    <input
                      type="tel"
                      value={gPhone}
                      onChange={(e) => setGPhone(e.target.value)}
                      placeholder="Mobile Number"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={gOrderId}
                      onChange={(e) => setGOrderId(e.target.value)}
                      placeholder="Order ID (Optional, e.g. CBA-1024)"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <select
                    value={gCategory}
                    onChange={(e) =>
                      setGCategory(
                        e.target.value as
                          | 'order_issue'
                          | 'quality_food_safety'
                          | 'delivery'
                          | 'privacy_data'
                          | 'bulk_enquiry'
                          | 'other'
                      )
                    }
                    className={`w-full ${inputClass}`}
                  >
                    <option value="order_issue">Order Issue / Refund / Cancellation</option>
                    <option value="quality_food_safety">Quality / Food Safety / Allergen</option>
                    <option value="delivery">Delivery Delay or Damage</option>
                    <option value="privacy_data">Privacy / DPDP Data Request</option>
                    <option value="bulk_enquiry">Bulk / Event Enquiry</option>
                    <option value="other">Other Concern</option>
                  </select>
                  <textarea
                    rows={3}
                    required
                    value={gDesc}
                    onChange={(e) => setGDesc(e.target.value)}
                    placeholder="Please describe your concern clearly (minimum 10 characters)..."
                    className="w-full px-3.5 py-2.5 text-xs bg-[#120C0A] text-[#F5ECE2] placeholder:text-[#B39F8D]/55 rounded-xl border border-[rgba(215,189,150,0.2)] focus:border-[#D4AF7A] outline-none"
                  />
                  {gError && (
                    <p role="alert" className="text-xs text-rose-300 font-medium">
                      {gError}
                    </p>
                  )}
                  {createdTicketId && (
                    <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/35 text-xs text-emerald-200 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>
                        Grievance registered! Your Ticket ID is{' '}
                        <strong className="font-mono text-white">{createdTicketId}</strong>. Save
                        this code to check resolution status below.
                      </span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={gSubmitting}
                    className="btn-gold min-h-[46px] px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-60"
                  >
                    {gSubmitting ? 'Registering Ticket...' : 'Submit Grievance Ticket'}
                  </button>
                </form>

                {/* Ticket Lookup */}
                <form
                  onSubmit={handleTicketLookup}
                  className="pt-4 border-t border-[rgba(215,189,150,0.14)] space-y-2.5"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D4AF7A]">
                    Check Existing Grievance Ticket Status
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={lookupId}
                      onChange={(e) => setLookupId(e.target.value)}
                      placeholder="Enter Ticket ID (e.g. GRV-2026-XXXX)"
                      className={`flex-1 font-mono ${inputClass}`}
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1E1410] hover:bg-[#2A1B14] border border-[rgba(215,189,150,0.26)] text-[#F5ECE2] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Search className="w-3.5 h-3.5 text-[#D4AF7A]" />
                      <span>Check</span>
                    </button>
                  </div>
                  {lookupError && <p className="text-xs text-rose-300">{lookupError}</p>}
                  {lookupResult && (
                    <div className="p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.18)] text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="font-mono text-[#F5ECE2]">
                          {lookupResult.ticketId}
                        </strong>
                        <span className="uppercase font-semibold text-emerald-300">
                          {lookupResult.status}
                        </span>
                      </div>
                      {lookupResult.resolutionNote && (
                        <p className="text-[#B39F8D]">Note: {lookupResult.resolutionNote}</p>
                      )}
                    </div>
                  )}
                </form>
              </div>
            )}
          </article>
        </div>
      </div>
    </section>
  );
};
