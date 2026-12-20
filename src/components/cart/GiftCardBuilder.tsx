import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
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
  const prefersReducedMotion = useReducedMotion();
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
    <div className="p-4 bg-[#17100D] rounded-2xl border border-[rgba(215,189,150,0.16)] space-y-4">
      {/* Toggle Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#241812] border border-[rgba(215,189,150,0.22)] text-[#D4AF7A] flex items-center justify-center shrink-0 mt-0.5">
            <Gift className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-serif-luxury font-semibold text-[#F5ECE2] leading-tight">
              Printed Gift Message Card
            </h3>
            <p className="text-[11px] text-[#B39F8D] mt-0.5">
              Complimentary enclosure card tucked under your ribbon · ₹0
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={giftCard.enabled}
          onClick={toggleEnabled}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
            giftCard.enabled ? 'bg-[#D4AF7A]' : 'bg-[#2A1D17] border border-[rgba(215,189,150,0.25)]'
          }`}
          aria-label="Toggle printed gift message card"
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
              giftCard.enabled
                ? 'translate-x-6 bg-[#0D0907]'
                : 'translate-x-1 bg-[#B39F8D]'
            }`}
          />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {giftCard.enabled && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden space-y-4 pt-3 border-t border-[rgba(215,189,150,0.14)]"
          >
            {/* Live Stationery Card Preview */}
            <div
              className={`relative rounded-xl p-4 border shadow-md transition-colors duration-300 ${activeTheme.surfaceClass} ${activeTheme.borderClass}`}
              aria-label="Live gift message card preview"
            >
              <div
                className={`border rounded-lg p-3.5 space-y-2.5 ${activeTheme.borderClass} border-dashed`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-semibold tracking-widest uppercase ${activeTheme.accentClass}`}
                  >
                    {giftCard.occasion || 'Personal Gift'}
                  </span>
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-serif-luxury italic font-bold text-[11px] ${activeTheme.sealBg} ${activeTheme.sealText}`}
                    aria-hidden="true"
                  >
                    CA
                  </div>
                </div>

                <div className="space-y-1 min-h-[64px] flex flex-col justify-center">
                  {giftCard.recipientName.trim() && (
                    <p className={`text-xs font-semibold tracking-wide ${activeTheme.mutedClass}`}>
                      Dear {giftCard.recipientName.trim()},
                    </p>
                  )}
                  <p
                    className={`font-serif-luxury italic text-base leading-snug break-words ${activeTheme.textClass}`}
                  >
                    {giftCard.message.trim()
                      ? `“${giftCard.message.trim()}”`
                      : '“Write your personal note below to preview your printed card.”'}
                  </p>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-current/10">
                  <span className={`text-[9px] uppercase tracking-widest ${activeTheme.accentClass}`}>
                    Choco by Ammu
                  </span>
                  <span className={`font-serif-luxury italic text-xs font-semibold ${activeTheme.textClass}`}>
                    {giftCard.senderName.trim() ? `— ${giftCard.senderName.trim()}` : '— With love'}
                  </span>
                </div>
              </div>
            </div>

            {/* Card Stationery Finish */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4AF7A]">
                Card Finish
              </label>
              <div className="grid grid-cols-2 gap-2">
                {GIFT_CARD_THEMES.map((t) => {
                  const selected = giftCard.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChange((prev) => ({ ...prev, theme: t.id }))}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-[#D4AF7A] bg-[#241812] text-[#F5ECE2]'
                          : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] text-[#B39F8D] hover:text-[#F5ECE2]'
                      }`}
                    >
                      <span className="text-xs font-medium truncate">{t.name}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#D4AF7A] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#F5ECE2] mb-1">
                  Occasion
                </label>
                <select
                  value={giftCard.occasion}
                  onChange={(e) => onChange((prev) => ({ ...prev, occasion: e.target.value }))}
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
                >
                  {OCCASION_OPTIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F5ECE2] mb-1">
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
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#F5ECE2] mb-1">
                  From
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={giftCard.senderName}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, senderName: e.target.value }))
                  }
                  placeholder="e.g. Karthik"
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#F5ECE2] inline-flex items-center gap-1.5">
                  <PenLine className="w-3.5 h-3.5 text-[#D4AF7A]" />
                  <span>Message</span>
                </label>
                <span className="text-[11px] text-[#B39F8D] tabular-nums">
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
                placeholder="Write a warm note for your printed gift card..."
                className="w-full px-3 py-2.5 text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60 resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#B39F8D]">Quick suggestions</span>
                {(giftCard.message || giftCard.recipientName || giftCard.senderName) && (
                  <button
                    type="button"
                    onClick={() => {
                      onReset();
                      onChange((prev) => ({ ...prev, enabled: true }));
                    }}
                    className="text-[11px] text-[#D4AF7A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GIFT_CARD_PRESETS.map((preset) => (
                  <button
                    key={preset.occasion}
                    type="button"
                    onClick={() => applyPreset(preset.occasion, preset.message)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#120C0A] hover:border-[#D4AF7A] border border-[rgba(215,189,150,0.18)] text-[11px] text-[#F5ECE2] transition-colors cursor-pointer"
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
