import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  CheckCircle2,
  Clock,
  Flame,
  Package,
  Truck,
  ShoppingBag,
  ArrowRight,
  Bell,
  Mail,
  Check,
  BellOff,
  Lock,
  MapPin,
  Gift,
  Phone,
  AlertCircle,
  Loader2,
  Download,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { OrderStatusStage, TrackedOrder } from '../../types/index.ts';
import { GIFT_CARD_THEMES, ORDER_STAGE_FLOW } from '../../utils/commerce.ts';
import { downloadOrderDocument, resolveCustomerDocumentKind } from '../../utils/invoice.ts';

const STAGE_META: {
  id: OrderStatusStage;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'Pending', label: 'Pending', subtitle: 'Awaiting Confirmation', icon: Clock },
  { id: 'Confirmed', label: 'Confirmed', subtitle: 'Scheduled for Batch', icon: CheckCircle2 },
  { id: 'Preparing', label: 'Preparing', subtitle: 'Hand-Tempered & Moulded', icon: Flame },
  { id: 'Ready', label: 'Ready', subtitle: 'Packed & Sealed', icon: Package },
  { id: 'Out for Delivery', label: 'Out for Delivery', subtitle: 'Local Dispatch', icon: Truck },
  { id: 'Delivered', label: 'Delivered', subtitle: 'Completed', icon: Check },
];

export const OrderTracking: React.FC = () => {
  const { recentOrderRef, businessConfig, setActiveTab, showToast } = useApp();

  const [orderIdInput, setOrderIdInput] = useState(recentOrderRef?.orderId || '');
  const [phoneLast4Input, setPhoneLast4Input] = useState(recentOrderRef?.phoneLast4 || '');
  const [verifiedToken, setVerifiedToken] = useState(recentOrderRef?.trackingToken || '');

  const [isLoading, setIsLoading] = useState(false);
  const [matchedOrder, setMatchedOrder] = useState<TrackedOrder | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [notifyEmailInput, setNotifyEmailInput] = useState('');
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const [notifyBusy, setNotifyBusy] = useState(false);

  const performVerifiedLookup = useCallback(
    async (orderId: string, phoneLast4: string, trackingToken?: string) => {
      const cleanId = orderId.trim().replace(/^#/, '').toUpperCase();
      const cleanLast4 = phoneLast4.replace(/\D/g, '').slice(-4);
      if (!cleanId) {
        setLookupError('Please enter your Order Reference.');
        return;
      }
      if (!trackingToken && cleanLast4.length !== 4) {
        setLookupError('Enter the last 4 digits of the mobile number used when placing this order.');
        return;
      }

      setIsLoading(true);
      setLookupError(null);

      try {
        const res = await fetch('/api/orders/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: cleanId,
            phoneLast4: cleanLast4 || undefined,
            trackingToken: trackingToken || undefined,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.order) {
          setMatchedOrder(null);
          setLookupError(
            data?.error || 'We could not verify an order with that reference and phone number.'
          );
          return;
        }
        setMatchedOrder(data.order);
        setNotifyEmailInput(data.order.notificationEmail || '');
      } catch {
        setMatchedOrder(null);
        setLookupError('Unable to reach the order tracking service. Please try again.');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Automatically load the customer's own recently placed order from sessionStorage
  useEffect(() => {
    if (recentOrderRef?.orderId && (recentOrderRef.trackingToken || recentOrderRef.phoneLast4)) {
      setOrderIdInput(recentOrderRef.orderId);
      setPhoneLast4Input(recentOrderRef.phoneLast4 || '');
      setVerifiedToken(recentOrderRef.trackingToken || '');
      performVerifiedLookup(
        recentOrderRef.orderId,
        recentOrderRef.phoneLast4 || '',
        recentOrderRef.trackingToken
      );
    }
  }, [recentOrderRef, performVerifiedLookup]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performVerifiedLookup(orderIdInput, phoneLast4Input, '');
  };

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedOrder) return;
    const cleanEmail = notifyEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setNotifyError('Please enter a valid email address.');
      return;
    }

    setNotifyBusy(true);
    setNotifyError(null);
    try {
      const res = await fetch('/api/orders/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: matchedOrder.orderId,
          phoneLast4: phoneLast4Input.replace(/\D/g, '').slice(-4),
          trackingToken: verifiedToken || undefined,
          email: cleanEmail,
          action: 'subscribe',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotifyError(data?.error || 'Could not enable email updates.');
        return;
      }
      setMatchedOrder(data.order);
      showToast(`Status updates enabled for ${cleanEmail}`);
    } finally {
      setNotifyBusy(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!matchedOrder) return;
    setNotifyBusy(true);
    try {
      const res = await fetch('/api/orders/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: matchedOrder.orderId,
          phoneLast4: phoneLast4Input.replace(/\D/g, '').slice(-4),
          trackingToken: verifiedToken || undefined,
          action: 'unsubscribe',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.order) {
        setMatchedOrder(data.order);
        showToast('Email notifications paused.');
      }
    } finally {
      setNotifyBusy(false);
    }
  };

  const isTerminalCancelled =
    matchedOrder?.currentStage === 'Cancelled' || matchedOrder?.currentStage === 'Refunded';
  const currentStageIndex = matchedOrder
    ? Math.max(0, ORDER_STAGE_FLOW.indexOf(matchedOrder.currentStage))
    : 0;
  const progressPercent = matchedOrder
    ? isTerminalCancelled
      ? 100
      : Math.round(((currentStageIndex + 1) / ORDER_STAGE_FLOW.length) * 100)
    : 0;

  const matchedCardTheme = matchedOrder?.giftCard?.enabled
    ? GIFT_CARD_THEMES.find((t) => t.id === matchedOrder.giftCard?.theme) || GIFT_CARD_THEMES[0]
    : null;

  return (
    <section className="py-10 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#593829] font-semibold mb-2">
              Verified Order Status
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold font-serif-luxury text-[#21130F] tracking-tight">
              Track Your Chocolate Order
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#382018]/80 max-w-2xl">
              Enter your Order Reference and the last 4 digits of the phone number used at checkout
              to securely view your order timeline.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('shop');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-2 self-start md:self-auto cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#C4A477]" />
            <span>Shop Chocolates</span>
          </button>
        </div>

        <div className="bg-[#FFFDF9] rounded-3xl p-5 sm:p-8 border border-[#C4A477]/50 shadow-sm space-y-6">
          {/* Verified Lookup Form */}
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 pb-6 border-b border-[#C4A477]/35"
          >
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-[#382018] mb-1">
                Order Reference
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#593829] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={orderIdInput}
                  onChange={(e) => setOrderIdInput(e.target.value)}
                  placeholder="e.g. CBA-261219-A1B2C3"
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm font-mono uppercase bg-white rounded-xl border border-[#C4A477]/60 text-[#21130F]"
                />
              </div>
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-[#382018] mb-1">
                Phone Verification (Last 4 Digits)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#593829] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={phoneLast4Input}
                  onChange={(e) => setPhoneLast4Input(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="e.g. 6789"
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm font-mono bg-white rounded-xl border border-[#C4A477]/60 text-[#21130F]"
                />
              </div>
            </div>

            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[46px] px-4 py-2 bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] rounded-xl text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {isLoading ? 'Checking…' : 'Track'}
              </button>
            </div>
          </form>

          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-12 flex flex-col items-center justify-center gap-3 text-center"
              >
                <Loader2 className="w-6 h-6 text-[#593829] animate-spin" />
                <p className="text-xs font-semibold uppercase tracking-widest text-[#593829]">
                  Verifying order details…
                </p>
              </motion.div>
            ) : lookupError ? (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="alert"
                className="p-5 rounded-2xl bg-[#FAF5EC] border border-[#B98459]/60 flex items-start gap-3 text-sm text-[#382018]"
              >
                <AlertCircle className="w-5 h-5 text-[#885137] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#21130F]">{lookupError}</p>
                  <p className="text-xs text-[#593829] mt-1">
                    Need help finding your reference? Message us on WhatsApp at{' '}
                    <a
                      href={businessConfig.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#21130F] underline"
                    >
                      {businessConfig.businessPhone}
                    </a>
                    .
                  </p>
                </div>
              </motion.div>
            ) : matchedOrder ? (
              <motion.div
                key={matchedOrder.orderId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* Order Summary Banner */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF5EC] border border-[#C4A477]/45 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-lg sm:text-xl font-bold text-[#21130F]">
                        {matchedOrder.orderId}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${
                          isTerminalCancelled
                            ? 'bg-rose-100 text-rose-900'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {matchedOrder.currentStage}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-[#C4A477]/45 text-[#593829]">
                        Payment: {matchedOrder.paymentStatus}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#382018]/85">
                      <span>
                        Customer: <strong>{matchedOrder.customerName}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#593829]" />
                        {matchedOrder.locality}
                      </span>
                      {matchedOrder.deliverySlot && (
                        <span>Slot: {matchedOrder.deliverySlot}</span>
                      )}
                      {matchedOrder.courierTrackingRef && (
                        <span className="font-mono text-[#21130F]">
                          Courier Ref: {matchedOrder.courierTrackingRef}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#593829]" />
                        {new Date(matchedOrder.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center md:flex-col md:items-end justify-between gap-2">
                    <div className="text-left md:text-right">
                      <span className="text-[11px] uppercase tracking-wider text-[#593829] block">
                        Total
                      </span>
                      <span className="text-xl font-bold font-mono text-[#21130F] tabular-nums">
                        {businessConfig.currencySymbol}
                        {matchedOrder.grandTotal}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const kind = resolveCustomerDocumentKind(matchedOrder);
                        downloadOrderDocument(matchedOrder, kind, businessConfig);
                        showToast(`Downloaded order ${kind} document.`);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#EFE4D4] border border-[#C4A477]/60 text-[#21130F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#593829]" />
                      <span>
                        Download{' '}
                        {resolveCustomerDocumentKind(matchedOrder) === 'receipt'
                          ? 'Paid Receipt'
                          : resolveCustomerDocumentKind(matchedOrder) === 'invoice'
                          ? 'Invoice'
                          : 'Acknowledgement'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Status Timeline */}
                {isTerminalCancelled ? (
                  <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-950 space-y-1">
                    <p className="font-bold">Order Status: {matchedOrder.currentStage}</p>
                    <p className="text-xs">{matchedOrder.batchNote}</p>
                    {matchedOrder.refundReason && (
                      <p className="text-xs">Refund Note: {matchedOrder.refundReason}</p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#593829] px-1">
                      <span className="font-bold uppercase tracking-wider">Fulfilment Progress</span>
                      <span className="font-mono font-bold text-[#21130F] tabular-nums">
                        Stage {currentStageIndex + 1} of {STAGE_META.length} ({progressPercent}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#EFE4D4] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#21130F] rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2">
                      {STAGE_META.map((stage, idx) => {
                        const Icon = stage.icon;
                        const isCompleted = idx < currentStageIndex;
                        const isCurrent = idx === currentStageIndex;
                        return (
                          <div
                            key={stage.id}
                            className={`p-3.5 rounded-2xl border ${
                              isCurrent
                                ? 'bg-[#21130F] text-[#FAF5EC] border-[#21130F]'
                                : isCompleted
                                ? 'bg-[#FFFDF9] text-[#21130F] border-emerald-700/40'
                                : 'bg-[#FAF5EC]/70 text-[#382018]/60 border-[#C4A477]/35'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <Icon
                                className={`w-4 h-4 ${
                                  isCurrent
                                    ? 'text-[#C4A477]'
                                    : isCompleted
                                    ? 'text-emerald-700'
                                    : 'text-[#593829]/60'
                                }`}
                              />
                              <span className="text-[10px] font-mono font-bold">
                                {isCurrent ? 'NOW' : isCompleted ? 'DONE' : `0${idx + 1}`}
                              </span>
                            </div>
                            <h3 className="font-serif-luxury font-bold text-base leading-tight">
                              {stage.label}
                            </h3>
                            <p
                              className={`text-[11px] mt-0.5 ${
                                isCurrent ? 'text-[#C4A477]' : 'text-[#593829]'
                              }`}
                            >
                              {stage.subtitle}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Enclosed Gift Card */}
                {matchedOrder.giftCard?.enabled && matchedCardTheme && (
                  <div
                    className={`rounded-2xl p-5 border ${matchedCardTheme.surfaceClass} ${matchedCardTheme.borderClass}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${matchedCardTheme.accentClass}`}
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>Bespoke Gift Card · {matchedOrder.giftCard.occasion}</span>
                      </span>
                    </div>
                    <p
                      className={`font-serif-luxury italic text-base sm:text-lg ${matchedCardTheme.textClass}`}
                    >
                      “{matchedOrder.giftCard.message}”
                    </p>
                  </div>
                )}

                {/* Notify Me Alerts */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF5EC] border border-[#C4A477]/45 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#21130F]">
                        <Bell className="w-4 h-4 text-[#593829]" />
                        <span>Order Status Alerts</span>
                      </div>
                      <p className="text-xs text-[#593829] mt-0.5">
                        Register your email to receive status alerts for {matchedOrder.orderId}.
                      </p>
                    </div>

                    {matchedOrder.notificationEmail ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1.5 rounded-lg bg-white border border-emerald-700/35 text-xs font-mono text-[#21130F]">
                          {matchedOrder.notificationEmail}
                        </span>
                        <button
                          type="button"
                          disabled={notifyBusy}
                          onClick={handleUnsubscribe}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <BellOff className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleNotifySubmit} className="flex items-center gap-2">
                        <div className="relative">
                          <Mail className="w-4 h-4 text-[#593829] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="email"
                            value={notifyEmailInput}
                            onChange={(e) => setNotifyEmailInput(e.target.value)}
                            placeholder="your@email.com"
                            className="min-h-[42px] pl-9 pr-3 py-1.5 text-xs bg-white rounded-xl border border-[#C4A477]/60 text-[#21130F]"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={notifyBusy}
                          className="min-h-[42px] px-4 py-1.5 bg-[#21130F] text-[#FAF5EC] rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Notify Me
                        </button>
                      </form>
                    )}
                  </div>
                  {notifyError && <p className="text-xs text-rose-800">{notifyError}</p>}
                </div>

                {/* Items & Support */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-[#FAF5EC] border border-[#C4A477]/40 space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#593829] block">
                      Ordered Packs
                    </span>
                    {matchedOrder.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs py-1.5 border-b border-[#C4A477]/25 last:border-0"
                      >
                        <span className="text-[#21130F] font-medium">
                          {item.name} {item.packLabel ? `(${item.packLabel})` : ''} ×{' '}
                          <strong className="font-mono">{item.quantity}</strong>
                        </span>
                        <span className="font-mono text-[#382018] tabular-nums">
                          ₹{item.unitPrice * item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FAF5EC] border border-[#C4A477]/40 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#593829] block">
                        Latest Studio Note
                      </span>
                      <p className="text-sm font-serif-luxury italic text-[#21130F]">
                        “{matchedOrder.batchNote}”
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#C4A477]/35 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-[#593829]">
                        <Phone className="w-3.5 h-3.5" />
                        <span>Questions?</span>
                      </span>
                      <a
                        href={`${businessConfig.whatsappUrl}?text=${encodeURIComponent(
                          `Hi Choco by Ammu, checking on my order ${matchedOrder.orderId}`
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
                </div>
              </motion.div>
            ) : (
              <div className="py-10 text-center text-xs text-[#593829]">
                Enter your Order Reference and the last 4 digits of your phone number above to check
                live order status. Customer details are protected and never shown without
                verification.
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
