import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Gift, PenLine, Check, RotateCcw } from 'lucide-react';
import { GiftMessageCard } from '../../types/index.ts';
import { GIFT_CARD_THEMES, GIFT_CARD_PRESETS } from '../../utils/commerce.ts';
import { OCCASION_OPTIONS } from '../../data/chocolates.ts';

interface Props {
  giftCard: GiftMessageCard;
  onChange: React.Dispatch<React.SetStateAction<GiftMessageCard>>;
  onReset: () => void;
}

const MAX_MESSAGE_LENGTH = 220;

export const GiftCardBuilder: React.FC<Props> = ({ giftCard, onChange, onReset }) => {
  const activeTheme =
    GIFT_CARD_THEMES.find((t) => t.id === giftCard.theme) || GIFT_CARD_THEMES[0];

  const toggleEnabled = () => {
    onChange((prev) => ({ ...prev, enabled: !prev.enabled }));
  };

  const applyPreset = (occasion: string, message: string) => {
    onChange((prev) => ({
      ...prev,
      enabled: true,
      occasion,
      message,
    }));
  };

  return (
    <div className="p-4 soft-surface-card rounded-2xl border border-[#C4A477]/50 space-y-4">
      {/* Toggle Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#382018] text-[#FAF5EC] flex items-center justify-center shrink-0 mt-0.5">
            <Gift className="w-4 h-4 text-[#C4A477]" />
          </div>
          <div>
            <h3 className="text-sm font-serif-luxury font-bold text-[#21130F] leading-tight">
              Bespoke Gift Message Card
            </h3>
            <p className="text-[11px] text-[#593829]/85 mt-0.5">
              Complimentary luxury printed enclosure card tucked under your satin ribbon.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={giftCard.enabled}
          onClick={toggleEnabled}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
            giftCard.enabled ? 'bg-[#382018]' : 'bg-[#D7C4AE]'
          }`}
          aria-label="Toggle bespoke gift message card"
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-[#FAF5EC] shadow-xs transition-transform ${
              giftCard.enabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {giftCard.enabled && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden space-y-4 pt-2 border-t border-[#C4A477]/35"
          >
            {/* Live Luxury Printed Card Preview */}
            <div
              className={`relative rounded-2xl p-5 border shadow-sm transition-colors duration-300 ${activeTheme.surfaceClass} ${activeTheme.borderClass}`}
              aria-label="Live gift message card preview"
            >
              {/* Inner hairline filigree border */}
              <div
                className={`border rounded-xl p-4 space-y-3 ${activeTheme.borderClass} border-dashed`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-semibold tracking-widest uppercase ${activeTheme.accentClass}`}
                  >
                    {giftCard.occasion || 'Personal Gift'}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-serif-luxury italic font-bold text-xs ${activeTheme.sealBg} ${activeTheme.sealText}`}
                    aria-hidden="true"
                  >
                    CA
                  </div>
                </div>

                <div className="space-y-1.5 min-h-[76px] flex flex-col justify-center">
                  {giftCard.recipientName.trim() && (
                    <p
                      className={`text-xs font-semibold tracking-wide ${activeTheme.mutedClass}`}
                    >
                      Dear {giftCard.recipientName.trim()},
                    </p>
                  )}
                  <p
                    className={`font-serif-luxury italic text-base sm:text-lg leading-snug break-words ${activeTheme.textClass}`}
                  >
                    {giftCard.message.trim()
                      ? `“${giftCard.message.trim()}”`
                      : '“Write a heartfelt note below to see your bespoke Choco by Ammu card come alive.”'}
                  </p>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-current/10">
                  <span
                    className={`text-[9px] uppercase tracking-widest ${activeTheme.accentClass}`}
                  >
                    Choco by Ammu · Visakhapatnam
                  </span>
                  <span className={`font-serif-luxury italic text-xs font-semibold ${activeTheme.textClass}`}>
                    {giftCard.senderName.trim()
                      ? `— ${giftCard.senderName.trim()}`
                      : '— With love'}
                  </span>
                </div>
              </div>
            </div>

            {/* Card Stationery Finish Selector */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#593829]">
                Card Stationery Finish
              </label>
              <div className="grid grid-cols-2 gap-2">
                {GIFT_CARD_THEMES.map((t) => {
                  const selected = giftCard.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChange((prev) => ({ ...prev, theme: t.id }))}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-[#21130F] bg-[#382018] text-[#FAF5EC] shadow-2xs'
                          : 'border-[#C4A477]/45 bg-white text-[#21130F] hover:bg-[#FAF5EC]'
                      }`}
                    >
                      <span className="text-xs font-medium truncate">{t.name}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#C4A477] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Occasion Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#382018] mb-1">
                  Occasion Heading
                </label>
                <select
                  value={giftCard.occasion}
                  onChange={(e) => onChange((prev) => ({ ...prev, occasion: e.target.value }))}
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F] focus:ring-1 focus:ring-[#593829]"
                >
                  {OCCASION_OPTIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#382018] mb-1">
                  To (Recipient)
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={giftCard.recipientName}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, recipientName: e.target.value }))
                  }
                  placeholder="e.g. Aadhya"
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#382018] mb-1">
                  From (Your Name)
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={giftCard.senderName}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, senderName: e.target.value }))
                  }
                  placeholder="e.g. Karthik"
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                />
              </div>
            </div>

            {/* Personalized Message Textarea */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#382018] inline-flex items-center gap-1.5">
                  <PenLine className="w-3.5 h-3.5 text-[#593829]" />
                  <span>Personalized Gift Note</span>
                </label>
                <span className="text-[11px] font-mono text-[#593829] tabular-nums">
                  {giftCard.message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={MAX_MESSAGE_LENGTH}
                value={giftCard.message}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, message: e.target.value }))
                }
                placeholder="Write a warm personal note to be printed on your bespoke enclosure card..."
                className="w-full px-3.5 py-2.5 text-xs bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F] resize-none focus:ring-1 focus:ring-[#593829]"
              />
            </div>

            {/* One-Tap Message Inspirations */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#593829]">
                  Quick Message Inspirations
                </span>
                {(giftCard.message || giftCard.recipientName || giftCard.senderName) && (
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      onChange((prev) => ({ ...prev, enabled: true }));
                    }}
                    className="text-[11px] text-[#593829] hover:text-[#21130F] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear Card</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GIFT_CARD_PRESETS.map((preset) => (
                  <button
                    key={preset.occasion}
                    type="button"
                    onClick={() => applyPreset(preset.occasion, preset.message)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FFFDF9] hover:bg-[#EFE4D4] border border-[#C4A477]/45 text-[11px] font-medium text-[#382018] transition-colors cursor-pointer"
                  >
                    {preset.occasion}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
