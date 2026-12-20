import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { WRAPPER_OPTIONS, OCCASION_OPTIONS } from '../../data/chocolates.ts';
import { CustomBoxOrder } from '../../types/index.ts';
import { isProductPurchasable } from '../../utils/cartState.ts';
import {
  Check,
  Gift,
  Calendar,
  Plus,
  Minus,
  MessageCircle,
  Phone,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

type BuilderStep = 1 | 2 | 3;

const MOULD_STANDARD = 'Standard Studio Moulds';
const MOULD_CUSTOM_QUOTE = 'Custom Event Mould (Quote on Enquiry)';

export const CustomBoxBuilder: React.FC = () => {
  const { addCustomBoxToCart, products, businessConfig, getProductQuantity } = useApp();

  const [step, setStep] = useState<BuilderStep>(1);
  // Start empty; customers choose packs explicitly or click an optional suggestion
  const [packCounts, setPackCounts] = useState<Record<string, number>>({});
  const [occasion, setOccasion] = useState<string>(OCCASION_OPTIONS[0]);
  const [wrapperStyle, setWrapperStyle] = useState<string>(WRAPPER_OPTIONS[0].name);
  const [mouldPreference, setMouldPreference] = useState<string>(MOULD_STANDARD);
  const [customText, setCustomText] = useState('');
  const [desiredDate, setDesiredDate] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);

  const verifiedPacks = useMemo(
    () => products.filter((p) => isProductPurchasable(p)),
    [products]
  );

  const isQuoteOnly = mouldPreference === MOULD_CUSTOM_QUOTE;

  const handlePackAdjust = (productId: string, delta: number) => {
    setInlineError(null);
    const target = verifiedPacks.find((p) => p.id === productId);
    if (!target) return;

    const alreadyInBag = getProductQuantity(productId);
    const maxForBox = Math.max(0, Math.min(20, target.stockQuantity - alreadyInBag));

    setPackCounts((prev) => {
      const current = prev[productId] || 0;
      const desired = Math.max(0, current + delta);
      if (delta > 0 && desired > maxForBox) {
        setInlineError(
          maxForBox === 0
            ? `All ${target.stockQuantity} available packs of ${target.name} are already in your bag.`
            : `Only ${maxForBox} more pack${maxForBox === 1 ? '' : 's'} of ${target.name} available.`
        );
        return prev;
      }
      const next = { ...prev, [productId]: desired };
      if (desired === 0) delete next[productId];
      return next;
    });
  };

  const applySuggestion = (presetIds: string[]) => {
    setInlineError(null);
    const next: Record<string, number> = {};
    for (const id of presetIds) {
      const prod = verifiedPacks.find((p) => p.id === id);
      if (prod && prod.stockQuantity - getProductQuantity(id) >= 1) {
        next[id] = (next[id] || 0) + 1;
      }
    }
    if (Object.keys(next).length === 0) {
      setInlineError('Suggested packs are currently out of stock or already in your bag.');
      return;
    }
    setPackCounts(next);
  };

  const selectedEntries = useMemo(
    () =>
      verifiedPacks
        .map((product) => ({ product, packs: packCounts[product.id] || 0 }))
        .filter((entry) => entry.packs > 0),
    [verifiedPacks, packCounts]
  );

  const totalPacks = selectedEntries.reduce((sum, e) => sum + e.packs, 0);
  const totalPieces = selectedEntries.reduce((sum, e) => sum + e.packs * (e.product.packSize || 1), 0);
  const regularTotal =
    selectedEntries.reduce(
      (sum, e) => sum + Math.round(e.product.customerPrice * 100) * e.packs,
      0
    ) / 100;

  const selectedWrapperObj =
    WRAPPER_OPTIONS.find((w) => w.name === wrapperStyle) || WRAPPER_OPTIONS[0];

  const handleAddBoxToBag = () => {
    setInlineError(null);
    if (selectedEntries.length === 0) {
      setInlineError('Select at least one chocolate pack before adding your gift box.');
      setStep(1);
      return;
    }

    const selectedPacksMap: Record<string, number> = {};
    for (const entry of selectedEntries) {
      selectedPacksMap[entry.product.id] = entry.packs;
    }

    const boxRecord: CustomBoxOrder = {
      occasion,
      boxSize: totalPieces,
      selectedPacks: selectedPacksMap,
      selectedFlavors: selectedPacksMap,
      wrapperStyle,
      mouldPreference,
      customText: customText.trim(),
      desiredDate,
      specialInstructions: specialInstructions.trim(),
    };

    const result = addCustomBoxToCart(boxRecord);
    if (!result.ok) {
      setInlineError(result.error || 'Could not add this gift box to your bag.');
      return;
    }

    // Reset builder so adding another distinct gift box starts fresh
    setPackCounts({});
    setCustomText('');
    setSpecialInstructions('');
    setStep(1);
  };

  const buildWhatsAppQuotationUrl = () => {
    const cleanPhone = businessConfig.whatsappNumber.replace(/[^0-9]/g, '');
    const itemsText =
      selectedEntries.length > 0
        ? selectedEntries
            .map(
              (e) =>
                `- ${e.product.name} (${e.product.packLabel}) × ${e.packs} pack${e.packs > 1 ? 's' : ''}`
            )
            .join('\n')
        : '- Custom assortment (please advise)';
    const msg = [
      `Hello ${businessConfig.ownerName} (${businessConfig.brandName}),`,
      `I would like a custom gift box quote:`,
      `Occasion: ${occasion}`,
      `Selected Packs:\n${itemsText}`,
      `Wrapper Preference: ${wrapperStyle}`,
      `Mould Option: ${mouldPreference}`,
      customText.trim() ? `Gift Card Note: "${customText.trim()}"` : null,
      desiredDate ? `Desired Date: ${desiredDate}` : null,
      specialInstructions.trim() ? `Additional Notes: ${specialInstructions.trim()}` : null,
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  };

  const stepsMeta: { id: BuilderStep; label: string; short: string }[] = [
    { id: 1, label: 'Choose packs', short: '1. Packs' },
    { id: 2, label: 'Personalise', short: '2. Personalise' },
    { id: 3, label: 'Review', short: '3. Review' },
  ];

  return (
    <div className="relative py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Header */}
        <div className="max-w-3xl mb-6 sm:mb-8">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4AF7A] font-medium mb-2">
            Custom Gift Box · Visakhapatnam
          </p>
          <h1 className="text-3xl sm:text-5xl font-serif-luxury font-medium text-[#F5ECE2] tracking-tight">
            Compose your <em className="italic text-[#D4AF7A] font-normal">gift box.</em>
          </h1>
          <p className="mt-2.5 text-sm text-[#B39F8D] leading-relaxed">
            Pick the exact chocolate packs you want, choose your presentation finish, and add a
            printed message card. Standard studio foils and gift cards are included at no extra charge.
          </p>
        </div>

        {/* Guided 3-Step Bar */}
        <div
          role="tablist"
          aria-label="Custom box steps"
          className="grid grid-cols-3 gap-2 sm:gap-3 max-w-2xl mb-6"
        >
          {stepsMeta.map((s) => {
            const active = step === s.id;
            const completed = step > s.id;
            const disabled = s.id > 1 && selectedEntries.length === 0;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={disabled}
                onClick={() => !disabled && setStep(s.id)}
                className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[#1E1410] border-[#D4AF7A] text-[#F5ECE2]'
                    : completed
                      ? 'bg-[#17100D] border-[rgba(215,189,150,0.28)] text-[#D4AF7A]'
                      : 'bg-[#17100D] border-[rgba(215,189,150,0.14)] text-[#B39F8D] hover:border-[rgba(215,189,150,0.34)]'
                }`}
              >
                <span className="block text-[10px] uppercase tracking-[0.16em] opacity-75">
                  Step 0{s.id}
                </span>
                <span className="block text-xs sm:text-sm font-medium mt-0.5 truncate">
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>

        {inlineError && (
          <div
            role="alert"
            className="mb-6 max-w-2xl px-4 py-3 rounded-xl bg-[#2A1412] border border-[#E28B82]/40 text-xs text-[#F5ECE2] flex items-center gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-[#E28B82] shrink-0" />
            <span>{inlineError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Left Column: Active Step Panel */}
          <div className="lg:col-span-7 bg-[#17100D] border border-[rgba(215,189,150,0.14)] rounded-2xl p-5 sm:p-7">
            {/* STEP 1: CHOOSE PACKS */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[rgba(215,189,150,0.14)]">
                  <div>
                    <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                      Choose chocolate packs
                    </h2>
                    <p className="text-xs text-[#B39F8D] mt-0.5">
                      Each pack is priced whole. Start from scratch or try a quick pairing.
                    </p>
                  </div>
                  {totalPacks > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPackCounts({});
                        setInlineError(null);
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[rgba(215,189,150,0.18)] text-xs text-[#B39F8D] hover:text-[#F5ECE2] hover:border-[rgba(215,189,150,0.38)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Clear
                    </button>
                  )}
                </div>

                {/* Optional explicit quick-fill suggestions (never pre-selected) */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[#B39F8D] mr-1">
                    Quick pairings:
                  </span>
                  <button
                    type="button"
                    onClick={() => applySuggestion(['berry-white-chocolate', 'dry-fruit-chocolate'])}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1E1410] border border-[rgba(215,189,150,0.2)] hover:border-[#D4AF7A] text-xs text-[#F5ECE2] transition-colors cursor-pointer"
                  >
                    Berry &amp; Dry Fruit Duo
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applySuggestion([
                        'berry-dark-chocolate',
                        'white-chocolate-strips',
                        'dry-fruit-chocolate',
                      ])
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1E1410] border border-[rgba(215,189,150,0.2)] hover:border-[#D4AF7A] text-xs text-[#F5ECE2] transition-colors cursor-pointer"
                  >
                    Celebration Trio
                  </button>
                </div>

                {/* Pack list */}
                <div className="divide-y divide-[rgba(215,189,150,0.12)] border border-[rgba(215,189,150,0.14)] rounded-xl bg-[#120C0A]">
                  {verifiedPacks.map((pack) => {
                    const count = packCounts[pack.id] || 0;
                    const alreadyInBag = getProductQuantity(pack.id);
                    const remainingStock = Math.max(0, pack.stockQuantity - alreadyInBag);
                    const atLimit = count >= Math.min(20, remainingStock);

                    return (
                      <div
                        key={pack.id}
                        className="flex items-center justify-between gap-3 p-3.5 sm:p-4"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <img
                            src={pack.image}
                            alt={pack.imageAlt}
                            className="w-14 h-14 rounded-lg object-cover shrink-0 border border-[rgba(215,189,150,0.14)]"
                          />
                          <div className="min-w-0">
                            <span className="text-sm font-medium text-[#F5ECE2] block truncate">
                              {pack.name}
                            </span>
                            <span className="text-xs text-[#B39F8D] block mt-0.5 tabular-nums">
                              {pack.packLabel} ·{' '}
                              <span className="text-[#D4AF7A] font-semibold">
                                {businessConfig.currencySymbol}
                                {pack.customerPrice}
                              </span>
                            </span>
                            {remainingStock <= 3 && (
                              <span className="text-[11px] text-[#C99C76] block mt-0.5">
                                {remainingStock === 0
                                  ? 'All stock currently in bag'
                                  : `${remainingStock} left to add`}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePackAdjust(pack.id, -1)}
                            disabled={count === 0}
                            aria-label={`Remove one pack of ${pack.name}`}
                            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E1410] border border-[rgba(215,189,150,0.18)] flex items-center justify-center text-[#F5ECE2] hover:border-[#D4AF7A] disabled:opacity-30 cursor-pointer transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span
                            className="w-8 text-center text-sm font-semibold tabular-nums text-[#F5ECE2]"
                            aria-live="polite"
                          >
                            {count}
                          </span>
                          <button
                            type="button"
                            onClick={() => handlePackAdjust(pack.id, 1)}
                            disabled={atLimit}
                            aria-label={`Add one pack of ${pack.name}`}
                            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#1E1410] border border-[rgba(215,189,150,0.18)] flex items-center justify-center text-[#F5ECE2] hover:border-[#D4AF7A] disabled:opacity-30 cursor-pointer transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <span className="text-xs text-[#B39F8D] tabular-nums">
                    {totalPacks === 0
                      ? 'Select at least 1 pack to continue'
                      : `${totalPacks} pack${totalPacks === 1 ? '' : 's'} · ${totalPieces} pieces · ${businessConfig.currencySymbol}${regularTotal}`}
                  </span>
                  <button
                    type="button"
                    disabled={selectedEntries.length === 0}
                    onClick={() => {
                      setInlineError(null);
                      setStep(2);
                    }}
                    className="btn-gold min-h-[46px] px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <span>Personalise</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: PERSONALISE */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-[rgba(215,189,150,0.14)]">
                  <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                    Personalise presentation &amp; card
                  </h2>
                  <p className="text-xs text-[#B39F8D] mt-0.5">
                    Standard studio foils and printed gift cards are complimentary. Custom event
                    moulds are quoted individually before preparation.
                  </p>
                </div>

                {/* Occasion */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF7A] mb-2.5">
                    Occasion
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {OCCASION_OPTIONS.map((occ) => {
                      const active = occasion === occ;
                      return (
                        <button
                          key={occ}
                          type="button"
                          onClick={() => setOccasion(occ)}
                          className={`min-h-[44px] px-3.5 py-2.5 text-xs text-left rounded-xl border transition-colors cursor-pointer flex items-center justify-between ${
                            active
                              ? 'border-[#D4AF7A] bg-[#241812] text-[#F5ECE2] font-medium'
                              : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] text-[#B39F8D] hover:text-[#F5ECE2]'
                          }`}
                        >
                          <span>{occ}</span>
                          {active && <Check className="w-4 h-4 text-[#D4AF7A]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Presentation Wrapper */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF7A]">
                      Foil &amp; Wrapper Finish
                    </label>
                    <span className="text-[11px] text-[#B39F8D]">Included · ₹0</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {WRAPPER_OPTIONS.map((w) => {
                      const isSelected = wrapperStyle === w.name;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setWrapperStyle(w.name)}
                          className={`min-h-[52px] p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                            isSelected
                              ? 'border-[#D4AF7A] bg-[#241812]'
                              : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] hover:border-[rgba(215,189,150,0.34)]'
                          }`}
                        >
                          <div
                            className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[#0D0907] border border-white/20"
                            style={{ backgroundColor: w.previewColor }}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                          </div>
                          <div className="min-w-0">
                            <span className="block text-xs font-medium text-[#F5ECE2] truncate">
                              {w.name}
                            </span>
                            <span className="block text-[11px] text-[#B39F8D]">{w.foilType}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mould Preference & Desired Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="custom-mould-select"
                      className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF7A] mb-1.5"
                    >
                      Mould Option
                    </label>
                    <select
                      id="custom-mould-select"
                      value={mouldPreference}
                      onChange={(e) => setMouldPreference(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.22)] text-[#F5ECE2]"
                    >
                      <option value={MOULD_STANDARD}>Standard Studio Moulds (Included · ₹0)</option>
                      <option value={MOULD_CUSTOM_QUOTE}>
                        Custom Event Mould (Quote on Enquiry)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-desired-date"
                      className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF7A] mb-1.5"
                    >
                      Target Date (Optional)
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-[#B39F8D] absolute left-3.5 top-3.5 pointer-events-none" />
                      <input
                        id="custom-desired-date"
                        type="date"
                        value={desiredDate}
                        onChange={(e) => setDesiredDate(e.target.value)}
                        className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.22)] text-[#F5ECE2]"
                      />
                    </div>
                  </div>
                </div>

                {isQuoteOnly && (
                  <div className="p-3.5 rounded-xl bg-[#241812] border border-[#D4AF7A]/35 text-xs text-[#F5ECE2]">
                    Custom Event Moulds require bespoke studio tooling. In the review step, you can
                    request a transparent quote directly before preparation begins.
                  </div>
                )}

                {/* Gift Card Note */}
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="custom-card-note"
                        className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF7A]"
                      >
                        Printed Gift Card Note (Optional · Included)
                      </label>
                      <span className="text-[11px] text-[#B39F8D] tabular-nums">
                        {customText.length}/80
                      </span>
                    </div>
                    <input
                      id="custom-card-note"
                      type="text"
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      maxLength={80}
                      placeholder="e.g. Happy Birthday Ananya — With warm wishes"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.22)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="custom-special-notes"
                      className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF7A] mb-1.5"
                    >
                      Special Packing Notes (Optional)
                    </label>
                    <textarea
                      id="custom-special-notes"
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      rows={2}
                      maxLength={140}
                      placeholder="Ribbon colour preference, allergy note, or hamper split request"
                      className="w-full p-3 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.22)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[rgba(215,189,150,0.14)] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[rgba(215,189,150,0.22)] text-xs font-medium text-[#F5ECE2] hover:border-[#D4AF7A] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to packs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="btn-gold min-h-[46px] px-5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Review gift box</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: REVIEW */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="pb-4 border-b border-[rgba(215,189,150,0.14)]">
                  <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                    Review your custom gift box
                  </h2>
                  <p className="text-xs text-[#B39F8D] mt-0.5">
                    Verify your selected packs and presentation details before adding to bag.
                  </p>
                </div>

                {/* Selected Packs Review */}
                <div className="rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF7A] font-semibold">
                      Packs ({totalPacks} · {totalPieces} pieces)
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs text-[#D4AF7A] hover:underline cursor-pointer"
                    >
                      Edit packs
                    </button>
                  </div>
                  <div className="divide-y divide-[rgba(215,189,150,0.1)]">
                    {selectedEntries.map(({ product, packs }) => (
                      <div key={product.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={product.image}
                            alt={product.imageAlt}
                            className="w-10 h-10 rounded-lg object-cover border border-[rgba(215,189,150,0.16)]"
                          />
                          <div className="min-w-0">
                            <p className="text-sm text-[#F5ECE2] truncate">{product.name}</p>
                            <p className="text-[11px] text-[#B39F8D] tabular-nums">
                              {product.packLabel} × {packs}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-medium text-[#F5ECE2] tabular-nums shrink-0">
                          {businessConfig.currencySymbol}
                          {product.customerPrice * packs}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Presentation Review */}
                <div className="rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF7A] font-semibold">
                      Personalisation
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-xs text-[#D4AF7A] hover:underline cursor-pointer"
                    >
                      Edit details
                    </button>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#B39F8D]">Occasion</span>
                    <span className="text-[#F5ECE2] text-right">{occasion}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#B39F8D]">Wrapper Finish</span>
                    <span className="text-[#F5ECE2] text-right">{wrapperStyle} (₹0)</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#B39F8D]">Mould Option</span>
                    <span className="text-[#F5ECE2] text-right">{mouldPreference}</span>
                  </div>
                  {customText.trim() && (
                    <div className="flex justify-between gap-4">
                      <span className="text-[#B39F8D]">Gift Card Note</span>
                      <span className="text-[#F5ECE2] text-right italic">“{customText.trim()}”</span>
                    </div>
                  )}
                  {desiredDate && (
                    <div className="flex justify-between gap-4">
                      <span className="text-[#B39F8D]">Target Date</span>
                      <span className="text-[#F5ECE2] text-right tabular-nums">{desiredDate}</span>
                    </div>
                  )}
                  {specialInstructions.trim() && (
                    <div className="flex justify-between gap-4">
                      <span className="text-[#B39F8D]">Packing Notes</span>
                      <span className="text-[#F5ECE2] text-right">{specialInstructions.trim()}</span>
                    </div>
                  )}
                </div>

                {/* Final Actions */}
                <div className="pt-3 border-t border-[rgba(215,189,150,0.14)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[rgba(215,189,150,0.22)] text-xs font-medium text-[#F5ECE2] hover:border-[#D4AF7A] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>

                  {isQuoteOnly ? (
                    <a
                      href={buildWhatsAppQuotationUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold min-h-[48px] px-6 py-3 rounded-xl font-semibold text-xs uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Request a quote</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAddBoxToBag}
                      disabled={selectedEntries.length === 0}
                      className="btn-gold min-h-[48px] px-6 py-3 rounded-xl font-semibold text-xs uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                    >
                      <Gift className="w-4 h-4" />
                      <span className="tabular-nums">
                        Add box to bag · {businessConfig.currencySymbol}
                        {regularTotal}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Persistent Live Summary & Preview */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="bg-[#17100D] border border-[rgba(215,189,150,0.14)] rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[rgba(215,189,150,0.14)]">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D4AF7A]">
                  Box Summary
                </span>
                <span className="text-xs text-[#F5ECE2] font-medium tabular-nums">
                  {totalPacks} pack{totalPacks === 1 ? '' : 's'} · {totalPieces} pieces ·{' '}
                  <span className="text-[#D4AF7A]">
                    {businessConfig.currencySymbol}
                    {regularTotal}
                  </span>
                </span>
              </div>

              {/* Quiet presentation preview */}
              <div className="relative h-48 w-full rounded-xl bg-gradient-to-br from-[#1E120C] via-[#130C09] to-[#0D0907] flex flex-col items-center justify-center p-4 border border-[rgba(215,189,150,0.14)] overflow-hidden">
                <div className="relative w-52 h-32 rounded-xl bg-[#1A100C] shadow-2xl border border-[rgba(215,189,150,0.22)] flex flex-col items-center justify-center p-3 text-center overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 w-5 opacity-85 transition-colors duration-300"
                    style={{ backgroundColor: selectedWrapperObj.accentColor }}
                  />
                  <div
                    className="absolute left-0 right-0 h-5 opacity-85 transition-colors duration-300"
                    style={{ backgroundColor: selectedWrapperObj.accentColor }}
                  />
                  <div className="relative z-10 bg-[#F5ECE2] px-3 py-1.5 rounded-sm shadow-md border border-[#D4AF7A] max-w-[172px]">
                    <span className="block text-[9px] font-sans font-semibold tracking-[0.18em] text-[#3A2218] uppercase">
                      Choco by Ammu
                    </span>
                    <span className="block text-xs font-serif-luxury font-semibold text-[#17100D] truncate">
                      “{customText.trim() || occasion}”
                    </span>
                  </div>
                  <div className="absolute bottom-1.5 right-2 text-[10px] tabular-nums text-[#D4AF7A]">
                    {totalPieces} PCS
                  </div>
                </div>
                <span className="mt-2.5 text-[11px] text-[#B39F8D]">
                  {selectedWrapperObj.name} · {occasion}
                </span>
              </div>

              {/* Thumbnail strip of selected packs */}
              {selectedEntries.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {selectedEntries.map(({ product, packs }) => (
                      <div
                        key={product.id}
                        className="relative shrink-0 w-12 h-12 rounded-lg overflow-hidden border border-[rgba(215,189,150,0.24)]"
                        title={`${product.name} × ${packs}`}
                      >
                        <img
                          src={product.image}
                          alt={product.imageAlt}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-0 right-0 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums bg-[#0D0907]/85 text-[#D4AF7A]">
                          ×{packs}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[rgba(215,189,150,0.12)] text-xs">
                    {selectedEntries.map(({ product, packs }) => (
                      <div
                        key={product.id}
                        className="flex justify-between gap-2 text-[#B39F8D]"
                      >
                        <span className="truncate">
                          {product.name} × {packs}
                        </span>
                        <span className="tabular-nums text-[#F5ECE2] shrink-0">
                          {businessConfig.currencySymbol}
                          {product.customerPrice * packs}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-2.5 border-t border-[rgba(215,189,150,0.14)] text-sm font-medium text-[#F5ECE2]">
                      <span>Box Total</span>
                      <span className="tabular-nums text-[#D4AF7A]">
                        {businessConfig.currencySymbol}
                        {regularTotal}
                      </span>
                    </div>
                  </div>

                  {/* Quick shortcut CTA on steps 1 & 2 */}
                  {step < 3 && !isQuoteOnly && (
                    <button
                      type="button"
                      onClick={handleAddBoxToBag}
                      className="w-full mt-2 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#241812] hover:bg-[#2F2018] border border-[#D4AF7A]/45 text-xs font-semibold text-[#F5ECE2] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Gift className="w-3.5 h-3.5 text-[#D4AF7A]" />
                      <span className="tabular-nums">
                        Add box to bag · {businessConfig.currencySymbol}
                        {regularTotal}
                      </span>
                    </button>
                  )}
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#B39F8D] leading-relaxed">
                  No packs selected yet. Add any combination of packs on the left to see your live
                  piece count and whole-pack total.
                </p>
              )}
            </div>

            {/* Quiet direct studio help */}
            <div className="p-4 bg-[#17100D] border border-[rgba(215,189,150,0.14)] rounded-2xl text-xs text-[#B39F8D] space-y-2">
              <div className="flex items-center gap-2 font-medium text-[#F5ECE2]">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF7A]" />
                <span>Need rigid hampers or bespoke moulds?</span>
              </div>
              <p className="leading-relaxed">
                Coordinate custom hampers directly with {businessConfig.ownerName} on{' '}
                <a
                  href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
                  className="text-[#F5ECE2] tabular-nums underline decoration-[#D4AF7A]/50 hover:decoration-[#D4AF7A]"
                >
                  {businessConfig.businessPhone}
                </a>
                .
              </p>
              <a
                href={buildWhatsAppQuotationUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#D4AF7A] font-medium hover:underline pt-0.5"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Request bespoke quote on WhatsApp</span>
              </a>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
