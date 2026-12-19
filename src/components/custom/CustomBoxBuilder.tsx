import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { WRAPPER_OPTIONS, OCCASION_OPTIONS } from '../../data/chocolates.ts';
import { CustomBoxOrder } from '../../types/index.ts';
import { Sparkles, Check, Gift, Calendar, Plus, Minus, Heart, MessageCircle, Phone } from 'lucide-react';

export const CustomBoxBuilder: React.FC = () => {
  const { addToCart, addCustomBoxToCart, products, businessConfig, showToast } = useApp();

  const [occasion, setOccasion] = useState<string>(OCCASION_OPTIONS[0]);
  const [wrapperStyle, setWrapperStyle] = useState<string>(WRAPPER_OPTIONS[0].name);
  const [mouldPreference, setMouldPreference] = useState<string>('Standard Studio Moulds');
  const [customText, setCustomText] = useState('With Warm Wishes');
  const [desiredDate, setDesiredDate] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');

  // Verified published packs eligible for direct pack-based gift box curation
  const verifiedPacks = useMemo(
    () =>
      products.filter(
        (p) =>
          p.isActive &&
          p.publishState === 'published' &&
          !p.isExperimental &&
          p.priceConfirmed &&
          !p.requiresClarification &&
          p.customerPrice > 0
      ),
    [products]
  );

  // Number of packs selected for each verified product
  const [packCounts, setPackCounts] = useState<{ [id: string]: number }>(() => {
    const init: { [id: string]: number } = {};
    verifiedPacks.slice(0, 2).forEach((p) => {
      init[p.id] = 1;
    });
    return init;
  });

  const handlePackAdjust = (productId: string, delta: number) => {
    setPackCounts((prev) => {
      const current = prev[productId] || 0;
      const next = Math.max(0, Math.min(20, current + delta));
      return { ...prev, [productId]: next };
    });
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
  const regularTotal = selectedEntries.reduce((sum, e) => sum + e.packs * e.product.customerPrice, 0);

  const selectedWrapperObj =
    WRAPPER_OPTIONS.find((w) => w.name === wrapperStyle) || WRAPPER_OPTIONS[0];

  const handleAddPacksToBag = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEntries.length === 0) {
      showToast('Please select at least one chocolate pack for your gift box.');
      return;
    }

    const customNote = [
      `Gift Box: ${occasion}`,
      `Wrapper: ${wrapperStyle}`,
      `Mould: ${mouldPreference}`,
      customText ? `Card Note: "${customText}"` : null,
      desiredDate ? `Target Date: ${desiredDate}` : null,
      specialInstructions ? `Notes: ${specialInstructions}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    // Add each verified pack to cart with the gift box instructions so pricing stays 100% verified
    selectedEntries.forEach(({ product, packs }) => {
      addToCart(product, packs, wrapperStyle, customNote);
    });

    // Also store custom gift box metadata for gift card continuity
    const boxRecord: CustomBoxOrder = {
      occasion,
      boxSize: totalPieces,
      selectedFlavors: packCounts,
      wrapperStyle,
      mouldPreference,
      customText,
      desiredDate,
      specialInstructions,
    };
    addCustomBoxToCart(boxRecord);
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
      customText ? `Gift Card Note: "${customText}"` : null,
      desiredDate ? `Desired Date: ${desiredDate}` : null,
      specialInstructions ? `Additional Notes: ${specialInstructions}` : null,
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="relative py-10 sm:py-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="max-w-3xl mb-8 sm:mb-12">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7D4C35] font-semibold mb-2">
            <span>Custom Gift Box Studio</span>
            <span aria-hidden="true">·</span>
            <span>Curated from Verified Studio Packs</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
            Curate Your Personal Gift Box
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#382018]/80 leading-relaxed">
            Combine our authentic handcrafted chocolate packs into a bespoke celebration hamper.
            Add your occasion, foil preference, and personalized card note—with transparent verified
            pack pricing and direct coordination with {businessConfig.ownerName}.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Column: Customization Controls Form */}
          <form
            onSubmit={handleAddPacksToBag}
            className="lg:col-span-7 space-y-7 soft-surface-card p-5 sm:p-8 rounded-2xl"
          >
            {/* Step 1: Occasion */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#382018] mb-3">
                1. Select the Occasion
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {OCCASION_OPTIONS.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => setOccasion(occ)}
                    className={`min-h-[46px] px-4 py-3 text-xs text-left rounded-xl border transition-all cursor-pointer flex items-center justify-between touch-press ${
                      occasion === occ
                        ? 'border-[#382018] bg-[#F8EFE4] font-semibold text-[#21130F] shadow-xs ring-1 ring-[#382018]'
                        : 'border-[#C4A477]/40 bg-[#FFFDF9]/80 text-[#382018] hover:bg-[#FAF1E6]'
                    }`}
                  >
                    <span>{occ}</span>
                    {occasion === occ && <Check className="w-4 h-4 text-[#7D4C35]" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Verified Chocolate Packs */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#382018]">
                  2. Choose Verified Packs ({totalPacks} pack{totalPacks === 1 ? '' : 's'} · {totalPieces} pcs)
                </label>
                <span className="text-xs font-mono font-semibold text-[#593829]">
                  Subtotal: {businessConfig.currencySymbol}{regularTotal}
                </span>
              </div>

              <div className="space-y-2.5 bg-[#FAF5EC] p-3.5 sm:p-4 rounded-xl border border-[#C4A477]/35">
                {verifiedPacks.map((pack) => {
                  const count = packCounts[pack.id] || 0;
                  return (
                    <div
                      key={pack.id}
                      className="flex items-center justify-between py-2.5 border-b border-[#C4A477]/30 last:border-0 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <img
                          src={pack.image}
                          alt={pack.imageAlt}
                          className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#C4A477]/35"
                        />
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-[#21130F] block truncate">
                            {pack.name}
                          </span>
                          <span className="text-[11px] text-[#593829] block">
                            {pack.packLabel} · {businessConfig.currencySymbol}{pack.customerPrice}/pack
                            {pack.bulkRetailPrice !== null
                              ? ` (Bulk ${businessConfig.currencySymbol}${pack.bulkRetailPrice})`
                              : ' (Bulk on enquiry)'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePackAdjust(pack.id, -1)}
                          disabled={count === 0}
                          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4A477]/45 flex items-center justify-center text-[#382018] disabled:opacity-30 cursor-pointer shadow-2xs touch-press"
                          aria-label={`Remove one ${pack.name}`}
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold font-mono text-[#21130F]">
                          {count}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePackAdjust(pack.id, 1)}
                          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4A477]/45 flex items-center justify-center text-[#382018] cursor-pointer shadow-2xs touch-press"
                          aria-label={`Add one ${pack.name}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Wrapper Style */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#382018] mb-3">
                3. Select Presentation Wrapper
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WRAPPER_OPTIONS.map((w) => {
                  const isSelected = wrapperStyle === w.name;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWrapperStyle(w.name)}
                      className={`min-h-[52px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 touch-press ${
                        isSelected
                          ? 'border-[#382018] bg-[#F8EFE4] shadow-xs ring-1 ring-[#382018]'
                          : 'border-[#C4A477]/40 bg-[#FFFDF9]/80 hover:bg-[#FAF1E6]'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-full shadow-xs shrink-0 flex items-center justify-center text-white"
                        style={{ backgroundColor: w.previewColor }}
                      >
                        {isSelected && <Check className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-[#21130F] truncate">
                          {w.name}
                        </span>
                        <span className="block text-[11px] text-[#593829]">{w.foilType}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Mould & Personalization */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#382018] mb-1.5">
                  4. Mould Preference
                </label>
                <select
                  value={mouldPreference}
                  onChange={(e) => setMouldPreference(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-xs bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                >
                  <option value="Standard Studio Moulds">Standard Studio Moulds</option>
                  <option value="Custom Event Mould (Quote on Enquiry)">
                    Custom Event Mould (Quote on Enquiry)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#382018] mb-1.5">
                  Desired Date (Optional)
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#593829] absolute left-3.5 top-3.5" />
                  <input
                    type="date"
                    value={desiredDate}
                    onChange={(e) => setDesiredDate(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#382018] mb-1.5">
                  5. Gift Card Headline / Note
                </label>
                <input
                  type="text"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  maxLength={50}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                  placeholder="e.g. Happy Birthday Ananya"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#382018] mb-1.5">
                  Special Requests (Optional)
                </label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  rows={2}
                  placeholder="Ribbon colour, allergen note, or custom hamper arrangement preferences"
                  className="w-full p-3 text-sm bg-[#FFFDF9] rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                />
              </div>
            </div>

            {/* Submit Actions */}
            <div className="pt-4 border-t border-[#C4A477]/35 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="submit"
                disabled={selectedEntries.length === 0}
                className="w-full min-h-[48px] py-3.5 px-5 bg-[#21130F] hover:bg-[#382018] disabled:opacity-45 text-[#FAF5EC] rounded-xl font-semibold text-xs uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer touch-press"
              >
                <Gift className="w-4 h-4 text-[#C4A477]" />
                <span>
                  Add Selected Packs ({businessConfig.currencySymbol}{regularTotal})
                </span>
              </button>

              <a
                href={buildWhatsAppQuotationUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] py-3.5 px-5 bg-[#FFFDF9] hover:bg-[#EFE4D4]/70 text-[#21130F] border border-[#C4A477]/60 rounded-xl font-semibold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                <span>Request Quote on WhatsApp</span>
              </a>
            </div>
          </form>

          {/* Right Column: Live Gift Box Preview & Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <div className="soft-surface-card p-5 sm:p-6 rounded-2xl">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#C4A477]/35">
                <span className="text-xs font-bold uppercase tracking-wider text-[#593829]">
                  Gift Presentation Preview
                </span>
                <span className="text-xs text-[#593829] flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-[#7D4C35]" /> Bespoke
                </span>
              </div>

              <div className="relative h-60 w-full rounded-xl bg-gradient-to-br from-[#FFFDF9] via-[#FAF5EC] to-[#EFE4D4]/70 flex flex-col items-center justify-center p-4 border border-[#C4A477]/35 overflow-hidden">
                <div className="relative w-56 h-36 rounded-xl bg-[#21130F] shadow-xl border border-[#382018] flex flex-col items-center justify-center p-3 text-center overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 w-6 opacity-90 transition-colors duration-300"
                    style={{ backgroundColor: selectedWrapperObj.accentColor }}
                  />
                  <div
                    className="absolute left-0 right-0 h-6 opacity-90 transition-colors duration-300"
                    style={{ backgroundColor: selectedWrapperObj.accentColor }}
                  />
                  <div className="relative z-10 bg-[#FAF5EC] px-3 py-1.5 rounded-sm shadow-md border border-[#C4A477] max-w-[180px]">
                    <span className="block text-[9px] font-sans font-bold tracking-widest text-[#593829] uppercase">
                      Choco by Ammu
                    </span>
                    <span className="block text-xs font-serif-luxury font-bold text-[#21130F] truncate">
                      “{customText || 'Handmade Treats'}”
                    </span>
                  </div>
                  <div className="absolute bottom-1.5 right-2 text-[10px] font-mono text-[#C4A477]">
                    {totalPieces} PCS
                  </div>
                </div>
                <span className="mt-3 text-xs font-medium text-[#382018]">
                  {selectedWrapperObj.name} · {occasion}
                </span>
              </div>

              <div className="mt-5 space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#C4A477]/30">
                  <span className="text-[#593829]">Selected Packs</span>
                  <span className="font-semibold text-[#21130F]">
                    {totalPacks} pack{totalPacks === 1 ? '' : 's'} ({totalPieces} pieces)
                  </span>
                </div>
                {selectedEntries.map(({ product, packs }) => (
                  <div key={product.id} className="flex justify-between py-1 text-[11px] text-[#382018]">
                    <span>
                      {product.name} ({product.packLabel}) × {packs}
                    </span>
                    <span className="font-mono font-semibold">
                      {businessConfig.currencySymbol}{product.customerPrice * packs}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between py-2 border-t border-[#C4A477]/35 font-semibold text-sm text-[#21130F]">
                  <span>Estimated Regular Pack Total</span>
                  <span className="font-mono">
                    {businessConfig.currencySymbol}{regularTotal}
                  </span>
                </div>
                <p className="text-[11px] text-[#593829] leading-relaxed">
                  Custom rigid hampers, special ribbon finishes, or one-time-use moulds are quoted
                  transparently before preparation begins.
                </p>
              </div>
            </div>

            <div className="p-4 soft-surface-card rounded-2xl text-xs text-[#382018]/85 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#21130F]">
                <Sparkles className="w-3.5 h-3.5 text-[#B98459]" />
                <span>Direct Studio Coordination</span>
              </div>
              <p>
                Speak directly with {businessConfig.ownerName} on{' '}
                <a
                  href={`tel:${businessConfig.businessPhone.replace(/\s+/g, '')}`}
                  className="font-mono font-semibold underline"
                >
                  {businessConfig.businessPhone}
                </a>{' '}
                for custom gift hampers in Visakhapatnam.
              </p>
              <a
                href={businessConfig.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Message Studio on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
