import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext.tsx';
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
  Mail,
  Info,
} from 'lucide-react';

export const BulkRetailView: React.FC = () => {
  const { businessConfig, products, showToast } = useApp();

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
  const [formError, setFormError] = useState<string | null>(null);

  // Live pricing table derived directly from server/catalogue products so it always matches checkout
  const livePricingRows = useMemo(
    () => products.filter((p) => p.isActive && p.publishState === 'published'),
    [products]
  );

  const inquiryTypes = [
    {
      id: 'events',
      label: 'Events & Return Gifts',
      icon: Gift,
      desc: 'Bulk pack rates for birthdays, weddings, festive gifting, and hampers.',
    },
    {
      id: 'cafe',
      label: 'Café & Coffee Shop Supply',
      icon: Coffee,
      desc: 'Coffee chocolate packs tailored for hospitality and café counters.',
    },
    {
      id: 'retail',
      label: 'Retail & Boutique Stocking',
      icon: Store,
      desc: 'Bulk pack supply for Visakhapatnam boutiques and gift counters.',
    },
    {
      id: 'corporate',
      label: 'Corporate & Custom Hampers',
      icon: Briefcase,
      desc: 'Assorted packs with printed message cards and custom presentation.',
    },
  ];

  const buildInquiryMessage = () => {
    return [
      `Hello ${businessConfig.ownerName} (${businessConfig.brandName}),`,
      `I would like to enquire about a Bulk / Event order:`,
      `Category: ${inquiryType}`,
      `Contact Name: ${contactName.trim()}`,
      businessName.trim() ? `Business / Event: ${businessName.trim()}` : null,
      `Phone: ${phone.trim()}`,
      customerEmail.trim() ? `Email: ${customerEmail.trim()}` : null,
      `Estimated Quantity: ${estimatedPacks}`,
      `Interested Packs: ${packInterests}`,
      `Packaging Preference: ${packagingReq}`,
      deliveryLocation.trim() ? `Delivery Locality: ${deliveryLocation.trim()}` : null,
      notes.trim() ? `Additional Notes: ${notes.trim()}` : null,
      `Please confirm bulk pack eligibility, lead time, and delivery details.`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const digits = phone.replace(/[^0-9]/g, '');
    if (!contactName.trim() || contactName.trim().length < 2) {
      setFormError('Please enter your contact name.');
      return;
    }
    if (digits.length < 10) {
      setFormError('Please enter a valid 10-digit phone or WhatsApp number.');
      return;
    }
    if (
      customerEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
    ) {
      setFormError('Please enter a valid email address or leave the email field blank.');
      return;
    }

    const fullMessage = buildInquiryMessage();
    setSubmittedMessage(fullMessage);
    setSubmitting(true);

    try {
      const payload: Record<string, string> = {
        customerName: contactName.trim(),
        phone: phone.trim(),
        category: 'bulk_enquiry',
        description: fullMessage,
      };
      // Only include email when provided — never fabricate a placeholder .local email
      if (customerEmail.trim()) {
        payload.email = customerEmail.trim();
      }

      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setTicketId(data?.grievance?.ticketId || null);
        showToast('Bulk enquiry logged with our studio');
      } else {
        const errData = await res.json().catch(() => ({}));
        setFormError(
          errData?.error || 'Could not log enquiry right now — you can send the summary below via WhatsApp.'
        );
      }
    } catch {
      showToast('Summary prepared below — send via WhatsApp to reach the studio directly.');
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
      showToast('Enquiry summary copied');
    }
  };

  return (
    <div className="relative py-8 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mb-8 sm:mb-10">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4AF7A] font-medium mb-2">
            Bulk, Events &amp; Retail · Visakhapatnam
          </p>
          <h1 className="text-3xl sm:text-5xl font-serif-luxury font-medium text-[#F5ECE2] tracking-tight">
            Bulk pack rates for <em className="italic font-normal text-[#D4AF7A]">events &amp; partners.</em>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#B39F8D] leading-relaxed">
            Every rate below reflects our live studio catalogue per complete pack.{' '}
            {businessConfig.bulkMinPacks
              ? `Orders of ${businessConfig.bulkMinPacks} or more eligible packs automatically receive bulk pack pricing at checkout.`
              : `Minimum bulk pack quantities and custom lead times are confirmed directly with ${businessConfig.ownerName} before preparation.`}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
          {/* Left: Bulk Enquiry Form */}
          <div className="lg:col-span-7 bg-[#17100D] border border-[rgba(215,189,150,0.14)] p-5 sm:p-8 rounded-2xl">
            <h2 className="text-xl sm:text-2xl font-serif-luxury font-medium text-[#F5ECE2] mb-5">
              Request a Bulk or Event Quote
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF7A] mb-2.5">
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
                        className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                          isSelected
                            ? 'border-[#D4AF7A] bg-[#241812]'
                            : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] hover:border-[rgba(215,189,150,0.34)]'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#D4AF7A] shrink-0 mt-0.5" />
                        <div>
                          <span className="block text-xs font-semibold text-[#F5ECE2]">
                            {t.label}
                          </span>
                          <span className="block text-[11px] text-[#B39F8D] mt-0.5 leading-snug">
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
                  <label
                    htmlFor="bulk-contact-name"
                    className="block text-xs font-medium text-[#F5ECE2] mb-1"
                  >
                    Contact Name *
                  </label>
                  <input
                    id="bulk-contact-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bulk-business-name"
                    className="block text-xs font-medium text-[#F5ECE2] mb-1"
                  >
                    Business or Event Name
                  </label>
                  <input
                    id="bulk-business-name"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Café, Store, or Wedding"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="bulk-phone"
                    className="block text-xs font-medium text-[#F5ECE2] mb-1"
                  >
                    Mobile / WhatsApp *
                  </label>
                  <input
                    id="bulk-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bulk-email"
                    className="block text-xs font-medium text-[#F5ECE2] mb-1"
                  >
                    Email (Optional)
                  </label>
                  <input
                    id="bulk-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="bulk-qty"
                    className="block text-xs font-medium text-[#F5ECE2] mb-1"
                  >
                    Estimated Pack Quantity
                  </label>
                  <select
                    id="bulk-qty"
                    value={estimatedPacks}
                    onChange={(e) => setEstimatedPacks(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
                  >
                    <option>5 - 10 packs</option>
                    <option>10 - 25 packs</option>
                    <option>25 - 50 packs</option>
                    <option>50+ packs / Recurring Supply</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bulk-packaging"
                    className="block text-xs font-medium text-[#F5ECE2] mb-1"
                  >
                    Packaging Preference
                  </label>
                  <select
                    id="bulk-packaging"
                    value={packagingReq}
                    onChange={(e) => setPackagingReq(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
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
                  <label
                    htmlFor="bulk-packs"
                    className="block text-xs font-medium text-[#F5ECE2] mb-1"
                  >
                    Interested Packs
                  </label>
                  <input
                    id="bulk-packs"
                    type="text"
                    value={packInterests}
                    onChange={(e) => setPackInterests(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bulk-location"
                    className="block text-xs font-medium text-[#F5ECE2] mb-1"
                  >
                    Delivery Locality
                  </label>
                  <input
                    id="bulk-location"
                    type="text"
                    value={deliveryLocation}
                    onChange={(e) => setDeliveryLocation(e.target.value)}
                    placeholder="Visakhapatnam locality"
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="bulk-notes"
                  className="block text-xs font-medium text-[#F5ECE2] mb-1"
                >
                  Event Date or Specific Notes
                </label>
                <textarea
                  id="bulk-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Preferred delivery date, 50-pc Coffee mix preference, or custom card request"
                  className="w-full p-3 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#2A1412] border border-[#E28B82]/40 text-xs text-[#F5ECE2]"
                >
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-gold w-full min-h-[48px] py-3 px-5 rounded-xl font-semibold text-xs uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting enquiry...' : 'Submit bulk enquiry'}</span>
              </button>
            </form>

            {submittedMessage && (
              <div className="mt-6 p-4 bg-[#120C0A] rounded-xl border border-[#D4AF7A]/35 text-xs space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-medium text-[#D4AF7A] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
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
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#17100D] border border-[rgba(215,189,150,0.22)] rounded-lg text-xs text-[#F5ECE2] hover:border-[#D4AF7A] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#D4AF7A]" />
                      <span>Copy</span>
                    </button>
                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send via WhatsApp</span>
                    </a>
                  </div>
                </div>
                <pre className="p-3 bg-[#17100D] rounded-lg border border-[rgba(215,189,150,0.14)] font-mono text-[11px] text-[#B39F8D] whitespace-pre-wrap max-h-44 overflow-y-auto">
                  {submittedMessage}
                </pre>
              </div>
            )}
          </div>

          {/* Right: Live Catalogue Regular vs. Bulk Pack Rate Table */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#17100D] border border-[rgba(215,189,150,0.14)] p-5 sm:p-6 rounded-2xl">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#D4AF7A] font-medium mb-1">
                Live Studio Rate Sheet
              </p>
              <h3 className="font-serif-luxury font-medium text-2xl text-[#F5ECE2] mb-4">
                Regular vs. Bulk Pack Rates
              </h3>

              <div className="divide-y divide-[rgba(215,189,150,0.12)] border border-[rgba(215,189,150,0.14)] rounded-xl bg-[#120C0A]">
                {livePricingRows.map((product) => {
                  const hasBulk =
                    typeof product.bulkRetailPrice === 'number' && !product.bulkPriceUnspecified;
                  const isQuoteOnly = !product.priceConfirmed || product.requiresClarification;
                  return (
                    <div
                      key={product.id}
                      className="p-3.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-[#F5ECE2] block truncate">
                          {product.name}
                        </span>
                        <span className="text-[11px] text-[#B39F8D] block mt-0.5">
                          {product.packLabel}
                          {isQuoteOnly ? ' · Quote on enquiry' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-[#B39F8D]">
                          {businessConfig.currencySymbol}
                          {product.customerPrice}
                        </span>
                        <span
                          className={`px-2 py-1 rounded-md font-medium ${
                            hasBulk
                              ? 'bg-[#241812] text-[#D4AF7A] border border-[#D4AF7A]/35'
                              : 'bg-[#17100D] text-[#B39F8D] border border-[rgba(215,189,150,0.14)]'
                          }`}
                        >
                          {hasBulk
                            ? `Bulk ${businessConfig.currencySymbol}${product.bulkRetailPrice}`
                            : 'On enquiry'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] text-xs text-[#B39F8D] space-y-1.5 leading-relaxed">
                <div className="flex items-center gap-1.5 font-medium text-[#F5ECE2]">
                  <Info className="w-3.5 h-3.5 text-[#D4AF7A]" />
                  <span>Bulk Qualification Rules</span>
                </div>
                <p>
                  {businessConfig.bulkMinPacks
                    ? `Automatic bulk pricing applies when your bag has ${businessConfig.bulkMinPacks} or more packs. Products without a published bulk rate remain at regular pack pricing.`
                    : 'Minimum pack counts for bulk rates are confirmed directly with the studio when you submit an enquiry.'}
                </p>
                <p>
                  Packs marked “Quote on enquiry” (such as 50-piece Coffee assortments) require
                  flavour-mix confirmation with our chocolatier before production.
                </p>
              </div>
            </div>

            <div className="p-5 bg-[#17100D] border border-[rgba(215,189,150,0.14)] rounded-2xl text-xs text-[#B39F8D] space-y-2.5">
              <p className="font-medium text-[#F5ECE2]">
                Direct Wholesale Desk · {businessConfig.ownerName}
              </p>
              <p className="leading-relaxed">
                Speak directly with our Visakhapatnam studio for availability and event timelines:
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.22)] hover:border-[#D4AF7A] text-[#F5ECE2] tabular-nums font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#D4AF7A]" />
                  <span>{businessConfig.businessPhone}</span>
                </a>
                <a
                  href={businessConfig.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#241812] border border-[#D4AF7A]/40 hover:border-[#D4AF7A] text-[#F5ECE2] font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#D4AF7A]" />
                  <span>WhatsApp</span>
                </a>
                {businessConfig.emailConfirmed && businessConfig.ownerEmail && (
                  <a
                    href={`mailto:${businessConfig.ownerEmail}`}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.22)] hover:border-[#D4AF7A] text-[#F5ECE2] font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#D4AF7A]" />
                    <span>{businessConfig.ownerEmail}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
