import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { PACK_PRICING_SUMMARY } from '../../data/chocolates.ts';
import {
  Store,
  Coffee,
  Gift,
  Briefcase,
  Send,
  CheckCircle2,
  Copy,
  MessageCircle,
  Phone,
  Sparkles,
  Info,
} from 'lucide-react';

export const BulkRetailView: React.FC = () => {
  const { businessConfig, showToast } = useApp();

  const [inquiryType, setInquiryType] = useState('Events & Return Gifts');
  const [contactName, setContactName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [estimatedPacks, setEstimatedPacks] = useState('10 - 25 packs');
  const [packInterests, setPackInterests] = useState(
    'Berry White (Pack of 3), Berry Dark (Pack of 3), Dry Fruit (Pack of 4)'
  );
  const [packagingReq, setPackagingReq] = useState('Individual Metallic Twist Wraps');
  const [deliveryLocation, setDeliveryLocation] = useState('Visakhapatnam');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const inquiryTypes = [
    {
      id: 'events',
      label: 'Events & Return Gifts',
      icon: Gift,
      desc: 'Bulk pack rates for birthdays, weddings, festive gifting, and celebration hampers.',
    },
    {
      id: 'cafe',
      label: 'Café & Coffee Shop Supply',
      icon: Coffee,
      desc: 'Coffee Chocolate 10-piece packages and 50-piece packs tailored for hospitality partners.',
    },
    {
      id: 'retail',
      label: 'Retail & Boutique Stocking',
      icon: Store,
      desc: 'Verified bulk pack rates for local Visakhapatnam stores and boutique gift counters.',
    },
    {
      id: 'corporate',
      label: 'Corporate & Custom Hampers',
      icon: Briefcase,
      desc: 'Assorted studio packs with bespoke gift cards and custom presentation on enquiry.',
    },
  ];

  const buildInquiryMessage = () => {
    return [
      `Hello ${businessConfig.ownerName} (${businessConfig.brandName}),`,
      `I would like to enquire about a Bulk / Event order:`,
      `Category: ${inquiryType}`,
      `Contact Name: ${contactName}`,
      businessName ? `Business / Event: ${businessName}` : null,
      `Phone: ${phone}`,
      `Estimated Quantity: ${estimatedPacks}`,
      `Interested Packs: ${packInterests}`,
      `Packaging Preference: ${packagingReq}`,
      deliveryLocation ? `Delivery Locality: ${deliveryLocation}` : null,
      notes ? `Additional Notes: ${notes}` : null,
      `Please confirm applicable bulk pack eligibility, lead time, and local delivery details.`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !phone.trim()) {
      showToast('Please enter your contact name and phone number.');
      return;
    }

    const fullMessage = buildInquiryMessage();
    setSubmittedMessage(fullMessage);
    setSubmitting(true);

    try {
      // Persist bulk enquiry to the studio admin dashboard via /api/grievances (bulk_enquiry category)
      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: contactName.trim(),
          email: customerEmail.trim() || 'bulk-enquiry@chocobyammu.local',
          phone: phone.trim(),
          category: 'bulk_enquiry',
          description: fullMessage,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setTicketId(data?.grievance?.ticketId || null);
        showToast('Bulk enquiry logged with the studio!');
      } else {
        showToast('Enquiry summary prepared below. Send via WhatsApp to connect immediately.');
      }
    } catch {
      showToast('Enquiry summary prepared below. Send via WhatsApp to connect immediately.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappShareUrl = submittedMessage
    ? `https://wa.me/${businessConfig.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        submittedMessage
      )}`
    : businessConfig.whatsappUrl;

  const copyToClipboard = () => {
    if (submittedMessage) {
      navigator.clipboard.writeText(submittedMessage);
      showToast('Enquiry summary copied to clipboard.');
    }
  };

  return (
    <div className="relative py-10 sm:py-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="max-w-3xl mb-8 sm:mb-12">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
            <span>Bulk, Events & Retail Partnerships</span>
            <span aria-hidden="true">·</span>
            <span>Visakhapatnam Studio</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
            Verified Pack Pricing for Events & Partners
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#382018]/80 leading-relaxed">
            Every price below matches our verified studio price sheet per specified pack. Minimum
            bulk pack eligibility and custom timelines are confirmed directly with{' '}
            <strong>{businessConfig.ownerName}</strong> on{' '}
            <span className="font-mono font-semibold">{businessConfig.businessPhone}</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Verified Bulk Enquiry Form */}
          <div className="lg:col-span-7 soft-surface-card p-5 sm:p-8 rounded-2xl">
            <h2 className="text-xl sm:text-2xl font-bold font-serif-luxury text-[#21130F] mb-6">
              Submit a Bulk or Retail Enquiry
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#382018] mb-3">
                  Enquiry Category
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {inquiryTypes.map((t) => {
                    const isSelected = inquiryType === t.label;
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setInquiryType(t.label)}
                        className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 touch-press ${
                          isSelected
                            ? 'border-[#382018] bg-[#F8EFE4] shadow-xs ring-1 ring-[#382018]'
                            : 'border-[#C4A477]/40 bg-[#FFFDF9]/85 hover:bg-[#FAF1E6]'
                        }`}
                      >
                        <Icon className="w-5 h-5 text-[#7D4C35] shrink-0 mt-0.5" />
                        <div>
                          <span className="block text-xs font-bold text-[#21130F]">{t.label}</span>
                          <span className="block text-[11px] text-[#382018]/75 mt-0.5 leading-snug">
                            {t.desc}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#382018] mb-1">
                    Contact Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#382018] mb-1">
                    Business / Event Name
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Café, Store, or Wedding"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#382018] mb-1">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#382018] mb-1">
                    Your Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#382018] mb-1">
                    Estimated Pack Quantity
                  </label>
                  <select
                    value={estimatedPacks}
                    onChange={(e) => setEstimatedPacks(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  >
                    <option>5 - 10 packs</option>
                    <option>10 - 25 packs</option>
                    <option>25 - 50 packs</option>
                    <option>50+ packs / Recurring Supply</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#382018] mb-1">
                    Packaging Preference
                  </label>
                  <select
                    value={packagingReq}
                    onChange={(e) => setPackagingReq(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  >
                    <option>Individual Metallic Twist Wraps</option>
                    <option>Standard Studio Pack Sealing</option>
                    <option>Gift Box Assortment (Quote on Enquiry)</option>
                    <option>Tray Packing with Pleated Liners</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#382018] mb-1">
                    Interested Packs
                  </label>
                  <input
                    type="text"
                    value={packInterests}
                    onChange={(e) => setPackInterests(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#382018] mb-1">
                    Delivery Locality
                  </label>
                  <input
                    type="text"
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    placeholder="Visakhapatnam locality"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#382018] mb-1">
                  Event Date or Specific Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Preferred delivery date, 50-pc Coffee/Coffee Crunch mix preference, or custom gift card request"
                  className="w-full p-3 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] py-3.5 px-5 bg-[#21130F] hover:bg-[#382018] disabled:opacity-60 text-[#FAF5EC] rounded-xl font-semibold text-xs uppercase tracking-wider transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer touch-press"
              >
                <Send className="w-4 h-4 text-[#C4A477]" />
                <span>{submitting ? 'Submitting Enquiry...' : 'Submit Bulk Enquiry'}</span>
              </button>
            </form>

            {submittedMessage && (
              <div className="mt-6 p-4 bg-[#FAF5EC] rounded-xl border border-[#C4A477]/45 text-xs space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-semibold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>
                      {ticketId
                        ? `Enquiry Logged (Ref: ${ticketId})`
                        : 'Enquiry Summary Prepared'}
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={copyToClipboard}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#C4A477]/45 rounded-lg text-xs font-semibold text-[#21130F] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#593829]" />
                      <span>Copy</span>
                    </button>
                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send via WhatsApp</span>
                    </a>
                  </div>
                </div>
                <pre className="p-3 bg-white rounded-lg border border-[#C4A477]/40 font-mono text-[11px] text-[#382018] whitespace-pre-wrap max-h-44 overflow-y-auto">
                  {submittedMessage}
                </pre>
              </div>
            )}
          </div>

          {/* Right: Official Verified Pack Pricing Table */}
          <div className="lg:col-span-5 space-y-6">
            <div className="soft-surface-card p-5 sm:p-6 rounded-2xl">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-[#7D4C35] mb-2">
                <Sparkles className="w-4 h-4 text-[#B98459]" />
                <span>Verified Studio Price Sheet</span>
              </div>
              <h3 className="font-serif-luxury font-bold text-2xl text-[#21130F] mb-4">
                Regular vs. Bulk Pack Rates
              </h3>

              <div className="space-y-2.5 text-xs">
                {PACK_PRICING_SUMMARY.map((row) => {
                  const hasBulk = row.bulkPrice.startsWith('₹');
                  return (
                    <div
                      key={row.product}
                      className="p-3 rounded-xl bg-[#FAF5EC] border border-[#C4A477]/35 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#21130F] block truncate">
                          {row.product}
                        </span>
                        <span className="text-[11px] text-[#593829]">{row.pack}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-mono">
                        <span className="text-[#382018] font-semibold">{row.regularPrice}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold ${
                            hasBulk
                              ? 'bg-[#21130F] text-[#FAF5EC]'
                              : 'bg-[#EFE4D4] text-[#593829]'
                          }`}
                        >
                          {hasBulk ? `Bulk ${row.bulkPrice}` : row.bulkPrice}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 p-3.5 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/45 text-[11px] text-[#382018] space-y-1.5 leading-relaxed">
                <div className="flex items-center gap-1.5 font-semibold text-[#21130F]">
                  <Info className="w-3.5 h-3.5 text-[#B98459]" />
                  <span>Bulk Qualification & Notes</span>
                </div>
                <p>
                  {businessConfig.bulkMinPacks
                    ? `Bulk pack pricing applies automatically on orders of ${businessConfig.bulkMinPacks}+ packs.`
                    : 'Minimum pack count for bulk pricing is confirmed directly by the studio when you enquire.'}
                </p>
                <p>
                  Coffee Chocolate & Coffee Crunch (Pack of 50) mix/SKU confirmation is finalized
                  with the chocolatier prior to order confirmation.
                </p>
              </div>
            </div>

            <div className="p-5 soft-surface-card rounded-2xl text-xs text-[#382018] space-y-2.5">
              <p className="font-semibold text-[#21130F]">
                Direct Wholesale Desk — {businessConfig.ownerName}
              </p>
              <p className="text-[#593829]">
                Call or WhatsApp directly for immediate bulk availability and delivery scheduling in
                Visakhapatnam:
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EFE4D4] text-[#21130F] font-mono font-semibold inline-flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{businessConfig.businessPhone}</span>
                </a>
                <a
                  href={businessConfig.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Studio</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
