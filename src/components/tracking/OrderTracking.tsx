import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  CheckCircle2,
  Flame,
  Gift,
  Truck,
  Sparkles,
  RefreshCw,
  MapPin,
  Clock,
  Phone,
  ShoppingBag,
  ArrowRight,
  Bell,
  Mail,
  Check,
  BellOff,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { OrderStatusStage, TrackedOrder } from '../../types/index.ts';
import { GIFT_CARD_THEMES } from '../../utils/commerce.ts';

interface Props {
  embedded?: boolean;
}

const STAGES: {
  id: OrderStatusStage;
  label: string;
  subtitle: string;
  detail: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'Placed',
    label: 'Placed',
    subtitle: 'Order Confirmed',
    detail: 'Recipe & flavour mix verified and queued for fresh batch scheduling.',
    icon: CheckCircle2,
  },
  {
    id: 'Tempering',
    label: 'Tempering',
    subtitle: 'Small-Batch Kitchen Run',
    detail: 'Hand-tempering cocoa butter & roasted ingredients at 31.5°C for a glossy snap.',
    icon: Flame,
  },
  {
    id: 'Packaging',
    label: 'Packaging',
    subtitle: 'Foil, Ribbon & Gift Card',
    detail: 'Pieces are hand-wrapped in metallic foil with satin ribbons and your bespoke gift card.',
    icon: Gift,
  },
  {
    id: 'Out for Delivery',
    label: 'Out for Delivery',
    subtitle: 'Insulated Local Dispatch',
    detail: 'Packed with a cool-gel pouch for Visakhapatnam delivery or ready for studio pickup.',
    icon: Truck,
  },
];

function resolveStageIndex(stage: OrderStatusStage): number {
  if (stage === 'Pending Confirmation' || stage === 'Placed' || stage === 'Confirmed') return 0;
  if (stage === 'Tempering') return 1;
  if (stage === 'Packaging' || stage === 'Ready for Pickup') return 2;
  if (stage === 'Out for Delivery' || stage === 'Delivered') return 3;
  return 0;
}

export const OrderTracking: React.FC<Props> = ({ embedded = false }) => {
  const {
    trackedOrders,
    activeTrackingOrderId,
    setActiveTrackingOrderId,
    advanceOrderStage,
    subscribeOrderEmail,
    unsubscribeOrderEmail,
    businessConfig,
    setActiveTab,
  } = useApp();

  const [queryId, setQueryId] = useState(activeTrackingOrderId || 'CBA-1024');
  const [isLoading, setIsLoading] = useState(false);
  const [matchedOrder, setMatchedOrder] = useState<TrackedOrder | null>(null);
  const [notFoundId, setNotFoundId] = useState<string | null>(null);

  const [notifyEmailInput, setNotifyEmailInput] = useState('');
  const [notifyEmailError, setNotifyEmailError] = useState<string | null>(null);
  const [isEditingEmail, setIsEditingEmail] = useState(false);

  useEffect(() => {
    const targetId = matchedOrder?.orderId || activeTrackingOrderId;
    if (targetId) {
      const found = trackedOrders.find(
        (o) => o.orderId.toUpperCase() === targetId.toUpperCase()
      );
      if (found) {
        setMatchedOrder(found);
        setNotFoundId(null);
      }
    }
  }, [activeTrackingOrderId, trackedOrders, matchedOrder?.orderId]);

  useEffect(() => {
    if (matchedOrder) {
      setNotifyEmailInput(matchedOrder.notificationEmail || '');
      setNotifyEmailError(null);
      setIsEditingEmail(false);
    }
  }, [matchedOrder?.orderId, matchedOrder?.notificationEmail]);

  useEffect(() => {
    const found =
      trackedOrders.find((o) => o.orderId.toUpperCase() === queryId.trim().toUpperCase()) ||
      trackedOrders[0];
    if (found && !matchedOrder) {
      setMatchedOrder(found);
    }
  }, [trackedOrders, queryId, matchedOrder]);

  const performLookup = async (rawInput: string) => {
    const normalized = rawInput.trim().replace(/^#/, '').toUpperCase();
    if (!normalized) return;

    setQueryId(normalized);
    setIsLoading(true);
    setNotFoundId(null);

    try {
      const res = await fetch(`/api/orders/track?orderId=${encodeURIComponent(normalized)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.order) {
          setMatchedOrder(data.order);
          setActiveTrackingOrderId(data.order.orderId);
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to local state if offline/static preview
    }

    const foundLocal = trackedOrders.find(
      (o) =>
        o.orderId.toUpperCase() === normalized ||
        o.orderId.toUpperCase() === `CBA-${normalized}`
    );
    setIsLoading(false);
    if (foundLocal) {
      setMatchedOrder(foundLocal);
      setActiveTrackingOrderId(foundLocal.orderId);
    } else {
      setMatchedOrder(null);
      setNotFoundId(rawInput.trim());
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(queryId);
  };

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedOrder) return;

    const trimmed = notifyEmailInput.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmed || !emailRegex.test(trimmed)) {
      setNotifyEmailError('Please enter a valid email address (e.g. name@example.com).');
      return;
    }

    setNotifyEmailError(null);
    subscribeOrderEmail(matchedOrder.orderId, trimmed);
    setIsEditingEmail(false);
  };

  const currentStageIndex = matchedOrder ? resolveStageIndex(matchedOrder.currentStage) : 0;
  const progressPercent = matchedOrder
    ? Math.round(((currentStageIndex + 1) / STAGES.length) * 100)
    : 0;

  const matchedCardTheme = matchedOrder?.giftCard?.enabled
    ? GIFT_CARD_THEMES.find((t) => t.id === matchedOrder.giftCard?.theme) || GIFT_CARD_THEMES[0]
    : null;

  return (
    <section
      id="order-tracking-section"
      className={`relative ${
        embedded ? 'py-14 sm:py-20 border-b border-[#C4A477]/30' : 'py-10 sm:py-16'
      } overflow-hidden`}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#593829] font-semibold mb-2">
              <span>Choco by Ammu</span>
              <span aria-hidden="true">·</span>
              <span>Order Status & Live Updates</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
              Track Your Chocolate Order
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#382018]/80 max-w-2xl">
              Enter your Order ID (e.g. <strong className="font-mono text-[#21130F]">CBA-1024</strong>)
              to view kitchen progress across <strong>Placed</strong>, <strong>Tempering</strong>,{' '}
              <strong>Packaging</strong>, and <strong>Out for Delivery</strong>.
            </p>
          </div>

          {!embedded && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#382018] hover:bg-[#593829] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-2 self-start md:self-auto cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#C4A477]" />
              <span>Order More Chocolates</span>
            </button>
          )}
        </div>

        {/* Main Card */}
        <div className="soft-surface-card rounded-3xl p-5 sm:p-8 border border-[#C4A477]/50 shadow-md space-y-6">
          {/* Search + Sample IDs */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#C4A477]/35">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#593829] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={queryId}
                  onChange={(e) => setQueryId(e.target.value)}
                  placeholder="Enter Order ID (e.g. CBA-1024)"
                  aria-label="Enter Order ID to track status"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm font-mono font-semibold uppercase bg-white rounded-xl border border-[#C4A477]/60 text-[#21130F]"
                />
              </div>
              <button
                type="submit"
                className="min-h-[46px] px-5 py-2.5 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] rounded-xl text-xs font-semibold uppercase tracking-wider cursor-pointer shrink-0"
              >
                Track
              </button>
            </form>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#593829]">
                Recent / Sample IDs:
              </span>
              {trackedOrders.slice(0, 4).map((ord) => {
                const isSelected = matchedOrder?.orderId === ord.orderId;
                return (
                  <button
                    key={ord.orderId}
                    type="button"
                    onClick={() => performLookup(ord.orderId)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl font-mono text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#21130F] text-[#FAF5EC] border-[#21130F]'
                        : 'bg-[#FFFDF9] text-[#382018] border-[#C4A477]/50 hover:bg-[#EFE4D4]'
                    }`}
                  >
                    <span>{ord.orderId}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-12 flex flex-col items-center justify-center text-center gap-3"
              >
                <RefreshCw className="w-6 h-6 text-[#593829] animate-spin" />
                <p className="text-xs font-semibold uppercase tracking-widest text-[#593829]">
                  Checking live batch status for {queryId}...
                </p>
              </motion.div>
            ) : notFoundId ? (
              <motion.div
                key="not-found"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="py-10 text-center space-y-2 bg-[#FFFDF9] rounded-2xl p-6 border border-[#C4A477]/40"
              >
                <p className="text-lg font-serif-luxury font-bold text-[#21130F]">
                  No order found with ID “{notFoundId}”
                </p>
                <p className="text-xs text-[#593829] max-w-md mx-auto">
                  Double-check your Order ID (e.g. <strong className="font-mono">CBA-1024</strong>) or
                  contact Choco by Ammu on WhatsApp at {businessConfig.businessPhone}.
                </p>
              </motion.div>
            ) : matchedOrder ? (
              <motion.div
                key={matchedOrder.orderId + matchedOrder.currentStage}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                {/* Summary Header */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-[#C4A477]/45 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-lg sm:text-xl font-bold text-[#21130F]">
                        #{matchedOrder.orderId}
                      </span>
                      <span className="text-xs font-semibold text-emerald-900">
                        · {matchedOrder.currentStage}
                      </span>
                      <span className="text-xs text-[#593829]">
                        · {matchedOrder.pricingTier === 'bulk' ? 'Bulk Rate' : 'Individual Rate'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#382018]/85">
                      <span>
                        Customer: <strong className="text-[#21130F]">{matchedOrder.customerName}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#593829]" />
                        {matchedOrder.locality}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#593829]" />
                        {matchedOrder.createdAt}
                      </span>
                    </div>
                  </div>

                  {businessConfig.releaseMode === 'development' && (
                    <button
                      type="button"
                      onClick={() => advanceOrderStage(matchedOrder.orderId)}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EFE4D4] hover:bg-[#E4D3BC] text-[#21130F] text-xs font-semibold inline-flex items-center gap-2 border border-[#C4A477]/50 cursor-pointer self-start md:self-center"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-[#593829]" />
                      <span>Simulate Next Stage →</span>
                    </button>
                  )}
                </div>

                {/* 4-Stage Visual Status Timeline */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#593829] px-1">
                    <span className="font-bold uppercase tracking-wider">
                      4-Stage Artisan Fulfilment Timeline
                    </span>
                    <span className="font-mono font-bold text-[#21130F] tabular-nums">
                      Stage {currentStageIndex + 1} of {STAGES.length} ({progressPercent}%)
                    </span>
                  </div>

                  <div className="w-full h-2 bg-[#EFE4D4] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercent}%` }}
                      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-gradient-to-r from-[#593829] via-[#382018] to-emerald-700 rounded-full"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
                    {STAGES.map((stage, idx) => {
                      const Icon = stage.icon;
                      const isCompleted = idx < currentStageIndex;
                      const isCurrent = idx === currentStageIndex;

                      return (
                        <div
                          key={stage.id}
                          className={`p-4 rounded-2xl border transition-all ${
                            isCurrent
                              ? 'bg-[#21130F] text-[#FAF5EC] border-[#21130F] shadow-md'
                              : isCompleted
                              ? 'bg-[#FFFDF9] text-[#21130F] border-emerald-700/40'
                              : 'bg-[#FAF5EC]/70 text-[#382018]/60 border-[#C4A477]/35'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                isCurrent
                                  ? 'bg-[#C4A477] text-[#21130F]'
                                  : isCompleted
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : 'bg-[#EFE4D4] text-[#593829]'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-[10px] font-mono font-bold uppercase">
                              {isCurrent ? 'Active' : isCompleted ? 'Done' : `0${idx + 1}`}
                            </span>
                          </div>

                          <h3 className="font-serif-luxury font-bold text-lg leading-snug">
                            {stage.label}
                          </h3>
                          <p
                            className={`text-[11px] font-semibold mb-1.5 ${
                              isCurrent ? 'text-[#C4A477]' : 'text-[#593829]'
                            }`}
                          >
                            {stage.subtitle}
                          </p>
                          <p
                            className={`text-xs leading-relaxed ${
                              isCurrent ? 'text-[#FAF5EC]/85' : 'text-[#382018]/75'
                            }`}
                          >
                            {stage.detail}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Attached Bespoke Gift Card Preview (if included in the order) */}
                {matchedOrder.giftCard?.enabled && matchedCardTheme && (
                  <div
                    className={`rounded-2xl p-5 border ${matchedCardTheme.surfaceClass} ${matchedCardTheme.borderClass}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${matchedCardTheme.accentClass}`}
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>Enclosed Bespoke Gift Card · {matchedOrder.giftCard.occasion}</span>
                      </span>
                      <span className={`text-[10px] font-mono ${matchedCardTheme.mutedClass}`}>
                        {matchedCardTheme.name}
                      </span>
                    </div>
                    <p
                      className={`font-serif-luxury italic text-base sm:text-lg ${matchedCardTheme.textClass}`}
                    >
                      “{matchedOrder.giftCard.message}”
                    </p>
                    <div className={`text-xs mt-2 ${matchedCardTheme.mutedClass}`}>
                      {matchedOrder.giftCard.recipientName && (
                        <span>To: {matchedOrder.giftCard.recipientName} · </span>
                      )}
                      {matchedOrder.giftCard.senderName && (
                        <span>From: {matchedOrder.giftCard.senderName}</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Notify Me — Automated Email Status Updates */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-[#C4A477]/50 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-[#593829]" />
                        <span className="text-xs font-bold uppercase tracking-wider text-[#21130F]">
                          Notify Me · Automated Order Status Alerts
                        </span>
                        {matchedOrder.notificationEmail && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                            <Check className="w-3.5 h-3.5" /> Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#382018]/80">
                        Enter your email to receive status alerts as order{' '}
                        <strong className="font-mono">#{matchedOrder.orderId}</strong> moves through
                        tempering, packaging, and delivery.
                      </p>
                    </div>

                    {matchedOrder.notificationEmail && !isEditingEmail ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-2 rounded-xl bg-[#FAF5EC] border border-emerald-700/35 text-xs font-mono text-[#21130F]">
                          {matchedOrder.notificationEmail}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsEditingEmail(true)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#EFE4D4] text-[#21130F] text-xs font-semibold cursor-pointer"
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => unsubscribeOrderEmail(matchedOrder.orderId)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <BellOff className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleNotifySubmit}
                        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto"
                        noValidate
                      >
                        <div className="relative flex-1 sm:w-64">
                          <Mail className="w-4 h-4 text-[#593829] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="email"
                            value={notifyEmailInput}
                            onChange={(e) => {
                              setNotifyEmailInput(e.target.value);
                              if (notifyEmailError) setNotifyEmailError(null);
                            }}
                            placeholder="your.email@example.com"
                            aria-label="Email address for status alerts"
                            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/60 text-[#21130F]"
                          />
                        </div>
                        <button
                          type="submit"
                          className="min-h-[44px] px-4 py-2 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Bell className="w-3.5 h-3.5 text-[#C4A477]" />
                          <span>Notify Me</span>
                        </button>
                      </form>
                    )}
                  </div>

                  {notifyEmailError && (
                    <p role="alert" className="text-xs font-medium text-rose-800">
                      {notifyEmailError}
                    </p>
                  )}

                  {matchedOrder.notificationHistory && matchedOrder.notificationHistory.length > 0 && (
                    <div className="pt-3 border-t border-[#C4A477]/35 space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#593829] block">
                        Status Alert History ({matchedOrder.notificationHistory.length})
                      </span>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {matchedOrder.notificationHistory.map((entry) => (
                          <div
                            key={entry.id}
                            className="p-2.5 rounded-xl bg-[#FAF5EC] border border-[#C4A477]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-[#21130F]">{entry.subject}</span>
                              <p className="text-[11px] text-[#382018]/80">{entry.messagePreview}</p>
                            </div>
                            <span className="text-[10px] font-mono text-[#593829] shrink-0">
                              {entry.sentAt}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Kitchen Note + Itemized Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
                  <div className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-[#C4A477]/45 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#593829]">
                        <Sparkles className="w-4 h-4 text-[#C4A477]" />
                        <span>Chocolatier Note ({businessConfig.ownerName})</span>
                      </div>
                      <p className="text-sm text-[#21130F] font-serif-luxury italic leading-relaxed">
                        “{matchedOrder.batchNote}”
                      </p>
                      <div className="pt-2 text-xs text-[#593829] space-y-1">
                        <div>
                          <strong>Wrapper Foil:</strong> {matchedOrder.wrapperPreference}
                        </div>
                        {matchedOrder.notes && (
                          <div>
                            <strong>Special Request:</strong> {matchedOrder.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#C4A477]/35 flex items-center justify-between text-xs">
                      <span className="text-[#593829] inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" />
                        Need help?
                      </span>
                      <a
                        href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                          `Hi Choco by Ammu, checking on my order #${matchedOrder.orderId}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#21130F] hover:underline inline-flex items-center gap-1"
                      >
                        <span>WhatsApp Support</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-[#FFFDF9] border border-[#C4A477]/45 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#593829] block mb-3">
                        Order Items ({matchedOrder.items.reduce((s, i) => s + i.quantity, 0)} units)
                      </span>
                      <div className="space-y-2">
                        {matchedOrder.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs py-1.5 border-b border-[#C4A477]/25 last:border-0"
                          >
                            <span className="font-medium text-[#21130F]">
                              {item.name} <strong className="font-mono">× {item.quantity}</strong>
                            </span>
                            <span className="font-mono text-[#382018] tabular-nums">
                              ₹{item.unitPrice * item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#C4A477]/35 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-[#593829] block">
                          Total Payable
                        </span>
                        {matchedOrder.savings > 0 && (
                          <span className="text-[11px] text-emerald-800 font-semibold">
                            Saved ₹{matchedOrder.savings} with Bulk pricing
                          </span>
                        )}
                      </div>
                      <span className="text-xl font-bold font-mono text-[#21130F] tabular-nums">
                        {businessConfig.currencySymbol}
                        {matchedOrder.grandTotal ?? matchedOrder.subtotal}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
