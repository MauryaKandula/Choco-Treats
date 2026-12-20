import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useApp, isTermsChangedError } from '../../context/AppContext.tsx';
import { WRAPPER_OPTIONS } from '../../data/chocolates.ts';
import {
  calculateOrderTotals,
  formatGiftCardSummary,
  validateIndianPhone,
  validateVisakhapatnamPincode,
} from '../../utils/commerce.ts';
import { normalizeCartItemKey } from '../../utils/cartState.ts';
import { GiftCardBuilder } from './GiftCardBuilder.tsx';
import { downloadOrderDocument, resolveCustomerDocumentKind } from '../../utils/invoice.ts';
import { OfficialLogoImage } from '../brand/Logo.tsx';
import { CartItem, TrackedOrder } from '../../types/index.ts';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Copy,
  CheckCircle2,
  ArrowRight,
  Mail,
  MessageCircle,
  AlertCircle,
  Loader2,
  Download,
  CreditCard,
  Gift,
  Truck,
} from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    removeGiftGroup,
    clearCart,
    cartCount,
    cartPiecesCount,
    pricingTier,
    setPricingTier,
    giftCard,
    setGiftCard,
    resetGiftCard,
    businessConfig,
    showToast,
    setActiveTab,
    openLegalPolicy,
    submitCheckoutOrder,
    bagReviewNotices,
    requiresBagReview,
    hasBlockingBagIssues,
    acknowledgeBagChanges,
    removeUnavailableItems,
  } = useApp();

  const prefersReducedMotion = useReducedMotion();
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('pickup');
  const [paymentMethod, setPaymentMethod] = useState<
    'whatsapp_confirm' | 'upi_on_delivery' | 'cash_on_pickup' | 'razorpay_online'
  >('cash_on_pickup');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [locality, setLocality] = useState('');
  const [pincode, setPincode] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [deliverySlot, setDeliverySlot] = useState('Morning (10 AM – 1 PM)');
  const [wrapperPreference, setWrapperPreference] = useState(WRAPPER_OPTIONS[0].name);
  const [orderNotes, setOrderNotes] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [termsDrift, setTermsDrift] = useState<{
    previousTotal: number;
    currentTotal: number;
  } | null>(null);
  const [generatedMessage, setGeneratedMessage] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<TrackedOrder | null>(null);
  const [razorpayIntentRef, setRazorpayIntentRef] = useState<string | null>(null);

  const idempotencyKeyRef = useRef<string>(
    `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  // Body scroll lock, Escape handling, and focus restoration
  useEffect(() => {
    if (!isCartOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCart();
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.();
    };
  }, [isCartOpen, closeCart]);

  // Keep payment method consistent when switching pickup vs delivery
  useEffect(() => {
    if (paymentMethod === 'razorpay_online' && businessConfig.featureFlags.enableOnlinePayments) {
      return;
    }
    if (fulfillmentType === 'pickup' && paymentMethod === 'upi_on_delivery') {
      setPaymentMethod('cash_on_pickup');
    } else if (fulfillmentType === 'delivery' && paymentMethod === 'cash_on_pickup') {
      setPaymentMethod('upi_on_delivery');
    }
  }, [fulfillmentType, paymentMethod, businessConfig.featureFlags.enableOnlinePayments]);

  const totals = calculateOrderTotals(cart, pricingTier, fulfillmentType, {
    bulkMinPacks: businessConfig.bulkMinPacks,
    localDeliveryFee: businessConfig.localDeliveryFee,
    freeDeliveryThreshold: businessConfig.freeDeliveryThreshold,
  });

  const bulkEligible =
    typeof businessConfig.bulkMinPacks === 'number' &&
    businessConfig.bulkMinPacks > 0 &&
    cartCount >= businessConfig.bulkMinPacks;

  const pincodeValidation =
    pincode.trim().length === 6
      ? validateVisakhapatnamPincode(pincode, businessConfig.serviceablePincodes)
      : null;

  const minOrderShortfall =
    typeof businessConfig.minOrderValue === 'number' &&
    businessConfig.minOrderValue > 0 &&
    totals.activeSubtotal < businessConfig.minOrderValue
      ? businessConfig.minOrderValue - totals.activeSubtotal
      : 0;

  const isCodAvailable =
    businessConfig.codEnabled !== false &&
    (!businessConfig.codMaxAmount || totals.grandTotal <= businessConfig.codMaxAmount);

  const isOrderingDisabled =
    businessConfig.releaseMode === 'production_preview' ||
    !businessConfig.featureFlags.enableCommercialOrdering ||
    businessConfig.featureFlags.maintenanceMode;

  // Group cart lines into ordinary/variant lines vs distinct custom gift boxes
  const groupedBag = useMemo(() => {
    const giftGroups = new Map<string, { id: string; label: string; items: CartItem[] }>();
    const standalone: CartItem[] = [];

    for (const item of cart) {
      if (item.giftGroupId) {
        const existing = giftGroups.get(item.giftGroupId);
        if (existing) {
          existing.items.push(item);
        } else {
          giftGroups.set(item.giftGroupId, {
            id: item.giftGroupId,
            label: item.giftGroupLabel || 'Custom Gift Box',
            items: [item],
          });
        }
      } else {
        standalone.push(item);
      }
    }

    return {
      giftBoxes: Array.from(giftGroups.values()),
      standalone,
    };
  }, [cart]);

  const buildOrderMessage = (orderIdToUse?: string, grandTotalOverride?: number) => {
    const itemsSummary = cart
      .map((item) => {
        const useBulk =
          totals.effectiveTier === 'bulk' &&
          typeof item.product.bulkRetailPrice === 'number' &&
          !item.product.bulkPriceUnspecified;
        const unitRate = useBulk
          ? (item.product.bulkRetailPrice as number)
          : item.product.customerPrice;
        const extraWrapper = item.selectedWrapper ? ` [${item.selectedWrapper}]` : '';
        const extraNote = item.customizationNotes ? ` (${item.customizationNotes})` : '';
        return `• ${item.product.name} (${item.product.packLabel}) × ${item.quantity} (₹${unitRate}) = ₹${
          unitRate * item.quantity
        }${extraWrapper}${extraNote}`;
      })
      .join('\n');

    const localityLine =
      fulfillmentType === 'delivery'
        ? `${locality.trim() || 'Visakhapatnam'}${pincode.trim() ? ` (${pincode.trim()})` : ''}${
            address.trim() ? ` — ${address.trim()}` : ''
          }${landmark.trim() ? ` [Landmark: ${landmark.trim()}]` : ''}`
        : 'Studio Pickup (Choco by Ammu, Visakhapatnam)';

    const giftCardSection = formatGiftCardSummary(giftCard);
    const payable = grandTotalOverride ?? totals.grandTotal;
    const deliveryText =
      fulfillmentType === 'pickup'
        ? 'Free (Studio Pickup)'
        : totals.deliveryFee === 0
          ? 'Free'
          : `₹${totals.deliveryFee}`;

    return [
      `CHOCO BY AMMU — ORDER SUMMARY`,
      `--------------------------------`,
      orderIdToUse ? `Order Reference: ${orderIdToUse}` : null,
      `Customer: ${customerName.trim() || 'Guest Customer'}`,
      `Mobile: ${phone.trim() || 'Not provided'}`,
      `Fulfilment: ${localityLine}`,
      `Requested Date: ${preferredDate || 'Earliest Fresh Batch'} (${deliverySlot})`,
      ``,
      `Items (${cartCount} packs · ${cartPiecesCount} pieces):`,
      itemsSummary,
      ``,
      `Subtotal: ${businessConfig.currencySymbol}${totals.activeSubtotal}`,
      `Delivery: ${deliveryText}`,
      `Total: ${businessConfig.currencySymbol}${payable}`,
      `Packaging: ${wrapperPreference}`,
      giftCardSection,
      `Notes: ${orderNotes.trim() || 'Standard artisan preparation'}`,
      `--------------------------------`,
      `Sent via chocobyammu.com`,
    ]
      .filter((l) => l !== null)
      .join('\n');
  };

  const validateCheckoutForm = (): string | null => {
    if (requiresBagReview) {
      return 'Please review and accept the updated items or prices in your bag before placing the order.';
    }
    if (termsDrift) {
      return `Order total updated to ₹${termsDrift.currentTotal}. Accept the updated total before placing your order.`;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      return 'Please enter your full name.';
    }
    const phoneResult = validateIndianPhone(phone);
    if (!phoneResult.valid) {
      return 'Please enter a valid 10-digit Indian mobile number.';
    }
    if (minOrderShortfall > 0) {
      return `Minimum order value is ₹${businessConfig.minOrderValue}. Add ₹${minOrderShortfall} more to place an order.`;
    }
    if (fulfillmentType === 'delivery' && !locality.trim()) {
      return 'Please enter your delivery locality in Visakhapatnam.';
    }
    if (
      fulfillmentType === 'delivery' &&
      pincode.trim() &&
      (!/^\d{6}$/.test(pincode.trim()) ||
        (pincodeValidation && !pincodeValidation.serviceable))
    ) {
      return `PIN code ${pincode.trim()} is outside our standard delivery area. Switch to Studio Pickup or choose a serviceable Visakhapatnam PIN.`;
    }
    if (
      (paymentMethod === 'upi_on_delivery' || paymentMethod === 'cash_on_pickup') &&
      !isCodAvailable
    ) {
      return businessConfig.codEnabled === false
        ? 'Pay on Delivery / Pickup is currently disabled.'
        : `Pay on Delivery / Pickup is capped at ₹${businessConfig.codMaxAmount}.`;
    }
    if (giftCard.enabled && !giftCard.message.trim()) {
      return 'Write a short gift note for your printed card, or toggle the card off.';
    }
    if (!policyAccepted) {
      return 'Please acknowledge the Terms, Delivery & Cancellation policies to place your order.';
    }
    return null;
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setRazorpayIntentRef(null);

    const validationError = validateCheckoutForm();
    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitCheckoutOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        fulfillmentType,
        locality: fulfillmentType === 'pickup' ? 'Studio Pickup' : locality.trim(),
        pincode: fulfillmentType === 'delivery' ? pincode.trim() || undefined : undefined,
        address: fulfillmentType === 'delivery' ? address.trim() || undefined : undefined,
        landmark: fulfillmentType === 'delivery' ? landmark.trim() || undefined : undefined,
        deliverySlot,
        policyAccepted: true,
        requiredDate: preferredDate || 'Earliest Fresh Batch',
        wrapperPreference,
        paymentMethod,
        notes: orderNotes.trim() || undefined,
        giftCard: giftCard.enabled ? giftCard : undefined,
        idempotencyKey: idempotencyKeyRef.current,
        expectedGrandTotal: totals.grandTotal,
      });

      const order = result.order;
      const fullMessage = buildOrderMessage(order.orderId, order.grandTotal);
      setCreatedOrder(order);
      setGeneratedMessage(fullMessage);
      setTermsDrift(null);

      // Rotate idempotency key & clear bag ONLY after durable order confirmation
      idempotencyKeyRef.current = `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      clearCart();
      resetGiftCard();

      if (
        paymentMethod === 'razorpay_online' &&
        businessConfig.featureFlags.enableOnlinePayments
      ) {
        const payRes = await fetch('/api/payments/create-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: order.orderId }),
        });
        const payData = await payRes.json().catch(() => ({}));
        if (payRes.ok && payData?.razorpayOrderId) {
          setRazorpayIntentRef(payData.razorpayOrderId);
        }
      }

      showToast(`Order ${order.orderId} placed`);
    } catch (err) {
      // Preserve bag, form inputs, and idempotencyKey for safe retry
      if (isTermsChangedError(err)) {
        setTermsDrift({
          previousTotal: err.expectedGrandTotal,
          currentTotal: err.currentGrandTotal,
        });
        setSubmitError(
          `Your order total changed from ₹${err.expectedGrandTotal} to ₹${err.currentGrandTotal}. Please review and accept the updated total.`
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to place order right now.';
        setSubmitError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappHref = `${businessConfig.whatsappUrl}?text=${encodeURIComponent(
    generatedMessage || buildOrderMessage(createdOrder?.orderId)
  )}`;

  const copyOrderSummary = () => {
    const msg = generatedMessage || buildOrderMessage(createdOrder?.orderId);
    setGeneratedMessage(msg);
    navigator.clipboard.writeText(msg);
    showToast('Order summary copied');
  };

  const renderLineRow = (item: CartItem) => {
    const key = normalizeCartItemKey(item);
    const useBulk =
      totals.effectiveTier === 'bulk' &&
      typeof item.product.bulkRetailPrice === 'number' &&
      !item.product.bulkPriceUnspecified;
    const unitRate = useBulk
      ? (item.product.bulkRetailPrice as number)
      : item.product.customerPrice;
    const hasIssue = Boolean(item.reconciliation);

    return (
      <div
        key={key}
        className={`p-3 rounded-xl border flex flex-col gap-2 ${
          hasIssue
            ? 'bg-[#261512] border-[#E28B82]/45'
            : 'bg-[#17100D] border-[rgba(215,189,150,0.14)]'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#120C0A] border border-[rgba(215,189,150,0.14)] shrink-0">
              {item.product.image && (
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  width={48}
                  height={48}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-medium text-[#F5ECE2] truncate">{item.product.name}</h4>
              <p className="text-[11px] text-[#B39F8D]">
                {item.product.packLabel}
                {item.selectedWrapper ? ` · ${item.selectedWrapper}` : ''}
              </p>
              <p className="text-xs text-[#B39F8D] tabular-nums mt-0.5">
                {businessConfig.currencySymbol}
                {unitRate} × {item.quantity} ={' '}
                <span className="text-[#D4AF7A] font-medium">
                  {businessConfig.currencySymbol}
                  {unitRate * item.quantity}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="flex items-center border border-[rgba(215,189,150,0.2)] rounded-lg bg-[#120C0A]">
              <button
                type="button"
                onClick={() => updateQuantity(key, item.quantity - 1)}
                className="min-h-[38px] min-w-[34px] flex items-center justify-center hover:bg-[#1E1410] text-[#F5ECE2] cursor-pointer rounded-l-lg"
                aria-label={`Decrease ${item.product.name}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-semibold text-[#F5ECE2] tabular-nums">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(key, item.quantity + 1)}
                className="min-h-[38px] min-w-[34px] flex items-center justify-center hover:bg-[#1E1410] text-[#F5ECE2] cursor-pointer rounded-r-lg"
                aria-label={`Increase ${item.product.name}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => removeFromCart(key)}
              className="min-h-[38px] min-w-[34px] flex items-center justify-center text-[#B39F8D] hover:text-[#E28B82] cursor-pointer"
              aria-label={`Remove ${item.product.name}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {item.reconciliation && (
          <p className="text-[11px] text-[#F3B8B2] leading-snug">{item.reconciliation.message}</p>
        )}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div
          className="fixed inset-0 z-[50] overflow-hidden flex items-end sm:items-stretch justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />

          {/* Quiet Dark Boutique Drawer */}
          <motion.div
            ref={drawerRef}
            initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={
              prefersReducedMotion
                ? { duration: 0.12 }
                : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-lg bg-[#110B09] h-[94vh] sm:h-full max-h-screen rounded-t-3xl sm:rounded-none shadow-2xl flex flex-col border-t sm:border-t-0 sm:border-l border-[rgba(215,189,150,0.2)]"
          >
            <div className="w-10 h-1 bg-[rgba(215,189,150,0.28)] rounded-full mx-auto my-2.5 sm:hidden shrink-0" />

            {/* Header */}
            <div className="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-[rgba(215,189,150,0.14)] bg-[#140D0A] flex items-center justify-between shrink-0">
              <div>
                <h2
                  id="cart-drawer-title"
                  className="text-xl sm:text-2xl font-serif-luxury font-medium text-[#F5ECE2] leading-tight"
                >
                  {createdOrder ? 'Order Placed' : 'Your Bag & Checkout'}
                </h2>
                <span className="text-xs text-[#B39F8D] tabular-nums">
                  {createdOrder
                    ? `Reference ${createdOrder.orderId}`
                    : `${cartCount} ${cartCount === 1 ? 'pack' : 'packs'} · ${cartPiecesCount} pieces`}
                </span>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeCart}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[rgba(215,189,150,0.16)] hover:border-[#D4AF7A] text-[#F5ECE2] cursor-pointer transition-colors"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-5">
              {/* DURABLE ORDER CONFIRMATION STATE */}
              {createdOrder ? (
                <div className="space-y-5">
                  <div className="p-5 rounded-2xl bg-[#17100D] border border-[#D4AF7A]/40 space-y-4">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-[rgba(215,189,150,0.12)]">
                      <div className="flex items-center gap-2.5">
                        <OfficialLogoImage
                          alt={`${businessConfig.brandName} logo`}
                          className="h-9 w-auto"
                        />
                        <span className="font-serif-luxury font-semibold text-base text-[#F5ECE2]">
                          {businessConfig.brandName}
                        </span>
                      </div>
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#D4AF7A] font-medium">
                        Confirmed
                      </span>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-6 h-6 text-[#D4AF7A] shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-serif-luxury text-2xl font-medium text-[#F5ECE2]">
                          Thank you, {createdOrder.customerName}
                        </h3>
                        <p className="text-xs text-[#B39F8D] mt-1 leading-relaxed">
                          Your order has been saved with our Visakhapatnam studio. We will confirm
                          batch tempering and readiness shortly.
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-[rgba(215,189,150,0.12)] border-y border-[rgba(215,189,150,0.14)] text-xs">
                      <div className="py-2.5 flex justify-between">
                        <span className="text-[#B39F8D]">Order Reference</span>
                        <span className="font-mono font-semibold text-[#F5ECE2]">
                          {createdOrder.orderId}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-[#B39F8D]">Amount Due</span>
                        <span className="font-semibold text-[#D4AF7A] tabular-nums">
                          {businessConfig.currencySymbol}
                          {createdOrder.grandTotal}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-[#B39F8D]">Fulfilment</span>
                        <span className="text-[#F5ECE2] text-right">
                          {createdOrder.fulfillmentType === 'pickup'
                            ? 'Studio Pickup (Free)'
                            : `Delivery · ${createdOrder.locality}`}
                        </span>
                      </div>
                      <div className="py-2.5 flex justify-between">
                        <span className="text-[#B39F8D]">Payment</span>
                        <span className="text-[#F5ECE2]">
                          {createdOrder.paymentMethod === 'pay_on_delivery'
                            ? createdOrder.fulfillmentType === 'pickup'
                              ? 'Pay at pickup'
                              : 'Pay on delivery'
                            : createdOrder.paymentMethod === 'upi_on_confirmation'
                              ? 'UPI on confirmation'
                              : createdOrder.paymentMethod === 'razorpay_online'
                                ? 'Online (Razorpay)'
                                : 'Confirmed with studio'}
                        </span>
                      </div>
                      {razorpayIntentRef && (
                        <div className="py-2.5 flex justify-between">
                          <span className="text-[#B39F8D]">Payment Ref</span>
                          <span className="font-mono text-[#D4AF7A]">{razorpayIntentRef}</span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCreatedOrder(null);
                          closeCart();
                          setActiveTab('track');
                        }}
                        className="btn-gold min-h-[46px] px-4 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Truck className="w-4 h-4" />
                        <span>Track order</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          downloadOrderDocument(
                            createdOrder,
                            resolveCustomerDocumentKind(createdOrder),
                            businessConfig
                          )
                        }
                        className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.26)] hover:border-[#D4AF7A] text-[#F5ECE2] text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-[#D4AF7A]" />
                        <span>Order summary</span>
                      </button>
                    </div>
                  </div>

                  {/* Optional secondary sharing */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#B39F8D] pt-1">
                    <button
                      type="button"
                      onClick={copyOrderSummary}
                      className="min-h-[40px] px-3 py-2 rounded-lg border border-[rgba(215,189,150,0.18)] hover:border-[#D4AF7A] text-[#F5ECE2] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#D4AF7A]" />
                      <span>Copy summary</span>
                    </button>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-3 py-2 rounded-lg border border-[rgba(215,189,150,0.18)] hover:border-[#D4AF7A] text-[#B39F8D] hover:text-[#F5ECE2] inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#D4AF7A]" />
                      <span>Message studio on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatedOrder(null);
                        setGeneratedMessage(null);
                        closeCart();
                        setActiveTab('shop');
                      }}
                      className="w-full min-h-[44px] mt-2 text-xs text-[#D4AF7A] hover:underline cursor-pointer"
                    >
                      Continue shopping
                    </button>
                  </div>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.16)] flex items-center justify-center text-[#D4AF7A]">
                    <ShoppingBag className="w-6 h-6 opacity-80" />
                  </div>
                  <h3 className="text-2xl font-serif-luxury font-medium text-[#F5ECE2]">
                    Your bag is empty
                  </h3>
                  <p className="text-xs text-[#B39F8D] max-w-xs mx-auto leading-relaxed">
                    Explore handcrafted chocolate packs priced whole, or compose a custom gift box
                    with a complimentary printed card.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeCart();
                      setActiveTab('shop');
                    }}
                    className="btn-gold mt-2 inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-xl text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                  >
                    <span>Shop chocolates</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  {/* Preview Mode Notice (only when live checkout is disabled by release flag) */}
                  {isOrderingDisabled && (
                    <div className="p-3.5 rounded-xl bg-[#1C130E] border border-[#D4AF7A]/35 text-xs text-[#F5ECE2] flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-[#D4AF7A] shrink-0 mt-0.5" />
                      <div className="leading-relaxed">
                        <strong className="block font-semibold text-[#D4AF7A]">
                          Storefront Preview Mode
                        </strong>
                        Online order placement is awaiting owner activation. You can review your
                        exact total and send your order enquiry via WhatsApp ({businessConfig.businessPhone}).
                      </div>
                    </div>
                  )}

                  {/* Catalog Reconciliation Review Gate */}
                  {requiresBagReview && (
                    <div
                      role="alert"
                      className="p-4 rounded-xl bg-[#261512] border border-[#E28B82]/45 text-xs text-[#F5ECE2] space-y-3"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-[#E28B82] shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-semibold">Bag items updated since your last visit</p>
                          {bagReviewNotices.map((notice, idx) => (
                            <p key={idx} className="text-[#F3B8B2]">
                              {notice}
                            </p>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {!hasBlockingBagIssues && (
                          <button
                            type="button"
                            onClick={acknowledgeBagChanges}
                            className="btn-gold min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            Accept updated prices
                          </button>
                        )}
                        {hasBlockingBagIssues && (
                          <button
                            type="button"
                            onClick={removeUnavailableItems}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#E28B82] text-[#0D0907] text-xs font-semibold cursor-pointer"
                          >
                            Remove unavailable items
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Bulk Rate Toggle (only shown when owner configured bulkMinPacks & threshold met) */}
                  {bulkEligible && (
                    <div className="p-3.5 bg-[#17100D] rounded-xl border border-[#D4AF7A]/35 flex items-center justify-between gap-3 text-xs">
                      <span className="text-[#D4AF7A] font-medium">
                        Bulk rate eligible ({businessConfig.bulkMinPacks}+ packs)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPricingTier(pricingTier === 'bulk' ? 'customer' : 'bulk')
                        }
                        className="text-xs font-semibold text-[#F5ECE2] underline underline-offset-4 cursor-pointer"
                      >
                        {pricingTier === 'bulk' ? 'Use regular rate' : 'Apply bulk rate'}
                      </button>
                    </div>
                  )}

                  {/* Bag Lines: Custom Gift Boxes grouped distinctly + Standalone Packs */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-[0.16em] text-[#D4AF7A] font-semibold">
                        In Your Bag ({cartCount})
                      </span>
                      <button
                        type="button"
                        onClick={clearCart}
                        className="text-xs text-[#B39F8D] hover:text-[#F5ECE2] underline underline-offset-4 cursor-pointer"
                      >
                        Clear bag
                      </button>
                    </div>

                    {/* Grouped Custom Gift Boxes */}
                    {groupedBag.giftBoxes.map((group) => {
                      const boxPacks = group.items.reduce((s, i) => s + i.quantity, 0);
                      const boxTotal = group.items.reduce((s, i) => {
                        const useBulk =
                          totals.effectiveTier === 'bulk' &&
                          typeof i.product.bulkRetailPrice === 'number' &&
                          !i.product.bulkPriceUnspecified;
                        const rate = useBulk
                          ? (i.product.bulkRetailPrice as number)
                          : i.product.customerPrice;
                        return s + rate * i.quantity;
                      }, 0);
                      return (
                        <div
                          key={group.id}
                          className="p-3.5 rounded-2xl bg-[#160F0C] border border-[#D4AF7A]/30 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(215,189,150,0.12)]">
                            <div className="flex items-center gap-2 min-w-0">
                              <Gift className="w-4 h-4 text-[#D4AF7A] shrink-0" />
                              <div className="min-w-0">
                                <span className="text-xs font-semibold text-[#F5ECE2] block truncate">
                                  {group.label}
                                </span>
                                <span className="text-[11px] text-[#B39F8D] tabular-nums">
                                  {boxPacks} pack{boxPacks === 1 ? '' : 's'} ·{' '}
                                  {businessConfig.currencySymbol}
                                  {boxTotal}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeGiftGroup(group.id)}
                              className="text-[11px] text-[#B39F8D] hover:text-[#E28B82] underline cursor-pointer shrink-0"
                            >
                              Remove box
                            </button>
                          </div>
                          <div className="space-y-2">{group.items.map(renderLineRow)}</div>
                        </div>
                      );
                    })}

                    {/* Ordinary & Single-Pack Variant Lines */}
                    <div className="space-y-2.5">{groupedBag.standalone.map(renderLineRow)}</div>
                  </div>

                  {/* Printed Gift Message Card Builder */}
                  <GiftCardBuilder
                    giftCard={giftCard}
                    onChange={setGiftCard}
                    onReset={resetGiftCard}
                  />

                  {/* Quiet Checkout Form */}
                  <form
                    onSubmit={handleCheckoutSubmit}
                    className="space-y-4 pt-4 border-t border-[rgba(215,189,150,0.14)]"
                    noValidate
                  >
                    <h3 className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#D4AF7A]">
                      1. Your Details
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="checkout-name"
                          className="block text-xs font-medium text-[#F5ECE2] mb-1"
                        >
                          Full Name *
                        </label>
                        <input
                          id="checkout-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. Priya Sharma"
                          className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-phone"
                          className="block text-xs font-medium text-[#F5ECE2] mb-1"
                        >
                          Mobile (10 digits) *
                        </label>
                        <input
                          id="checkout-phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-email"
                        className="block text-xs font-medium text-[#F5ECE2] mb-1"
                      >
                        Email (Optional — for status updates)
                      </label>
                      <input
                        id="checkout-email"
                        type="email"
                        autoComplete="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                      />
                    </div>

                    <h3 className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#D4AF7A] pt-2">
                      2. Fulfilment
                    </h3>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('pickup')}
                        className={`min-h-[46px] py-2 px-3 text-xs rounded-xl border cursor-pointer transition-colors ${
                          fulfillmentType === 'pickup'
                            ? 'border-[#D4AF7A] bg-[#241812] text-[#F5ECE2] font-semibold'
                            : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] text-[#B39F8D]'
                        }`}
                      >
                        Studio Pickup · Free
                      </button>
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('delivery')}
                        className={`min-h-[46px] py-2 px-3 text-xs rounded-xl border cursor-pointer transition-colors ${
                          fulfillmentType === 'delivery'
                            ? 'border-[#D4AF7A] bg-[#241812] text-[#F5ECE2] font-semibold'
                            : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] text-[#B39F8D]'
                        }`}
                      >
                        Visakhapatnam Delivery
                      </button>
                    </div>

                    {fulfillmentType === 'delivery' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="checkout-pincode"
                              className="block text-xs font-medium text-[#F5ECE2] mb-1"
                            >
                              6-Digit PIN Code
                            </label>
                            <input
                              id="checkout-pincode"
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={pincode}
                              onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ''))}
                              placeholder="e.g. 530017"
                              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] tabular-nums"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="checkout-locality"
                              className="block text-xs font-medium text-[#F5ECE2] mb-1"
                            >
                              Locality *
                            </label>
                            <input
                              id="checkout-locality"
                              type="text"
                              required
                              value={locality}
                              onChange={(e) => setLocality(e.target.value)}
                              placeholder="e.g. MVP Colony, Siripuram"
                              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                            />
                          </div>
                        </div>

                        {/* Early PIN check with one-click switch to Studio Pickup that preserves all entered fields */}
                        {pincodeValidation && (
                          <div
                            className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                              pincodeValidation.serviceable
                                ? 'bg-[#141F17] border-emerald-500/30 text-emerald-200'
                                : 'bg-[#261512] border-[#E28B82]/40 text-[#F5ECE2]'
                            }`}
                          >
                            <span>
                              {pincodeValidation.serviceable
                                ? 'PIN code is within our Visakhapatnam delivery area.'
                                : `PIN ${pincode} is outside our local delivery list.`}
                            </span>
                            {!pincodeValidation.serviceable && (
                              <button
                                type="button"
                                onClick={() => setFulfillmentType('pickup')}
                                className="px-3 py-1.5 rounded-lg bg-[#D4AF7A] text-[#0D0907] font-semibold text-xs cursor-pointer"
                              >
                                Switch to Studio Pickup
                              </button>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="checkout-address"
                              className="block text-xs font-medium text-[#F5ECE2] mb-1"
                            >
                              Flat / Street Address
                            </label>
                            <input
                              id="checkout-address"
                              type="text"
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              placeholder="e.g. Apt 402, Lotus Residency"
                              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="checkout-landmark"
                              className="block text-xs font-medium text-[#F5ECE2] mb-1"
                            >
                              Landmark (Optional)
                            </label>
                            <input
                              id="checkout-landmark"
                              type="text"
                              value={landmark}
                              onChange={(e) => setLandmark(e.target.value)}
                              placeholder="e.g. Near VUDA Park Gate"
                              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label
                          htmlFor="checkout-date"
                          className="block text-xs font-medium text-[#F5ECE2] mb-1"
                        >
                          Preferred Date
                        </label>
                        <input
                          id="checkout-date"
                          type="date"
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-slot"
                          className="block text-xs font-medium text-[#F5ECE2] mb-1"
                        >
                          Time Window
                        </label>
                        <select
                          id="checkout-slot"
                          value={deliverySlot}
                          onChange={(e) => setDeliverySlot(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
                        >
                          <option value="Morning (10 AM – 1 PM)">Morning (10–1)</option>
                          <option value="Afternoon (1 PM – 4 PM)">Afternoon (1–4)</option>
                          <option value="Evening (4 PM – 7 PM)">Evening (4–7)</option>
                          <option value="Studio Scheduled">Studio Scheduled</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-wrapper"
                          className="block text-xs font-medium text-[#F5ECE2] mb-1"
                        >
                          Packaging
                        </label>
                        <select
                          id="checkout-wrapper"
                          value={wrapperPreference}
                          onChange={(e) => setWrapperPreference(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 text-xs bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2]"
                        >
                          {WRAPPER_OPTIONS.map((w) => (
                            <option key={w.id} value={w.name}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <h3 className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#D4AF7A] pt-2">
                      3. Payment
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {fulfillmentType === 'pickup' && isCodAvailable && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('cash_on_pickup')}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                            paymentMethod === 'cash_on_pickup'
                              ? 'border-[#D4AF7A] bg-[#241812] text-[#F5ECE2]'
                              : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] text-[#B39F8D]'
                          }`}
                        >
                          Pay at pickup (Cash / UPI)
                        </button>
                      )}
                      {fulfillmentType === 'delivery' && isCodAvailable && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('upi_on_delivery')}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                            paymentMethod === 'upi_on_delivery'
                              ? 'border-[#D4AF7A] bg-[#241812] text-[#F5ECE2]'
                              : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] text-[#B39F8D]'
                          }`}
                        >
                          Pay on delivery (UPI / Cash)
                        </button>
                      )}
                      {businessConfig.featureFlags.enableOnlinePayments && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('razorpay_online')}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                            paymentMethod === 'razorpay_online'
                              ? 'border-[#D4AF7A] bg-[#241812] text-[#F5ECE2]'
                              : 'border-[rgba(215,189,150,0.16)] bg-[#120C0A] text-[#B39F8D]'
                          }`}
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#D4AF7A]" />
                          <span>Pay online (Razorpay)</span>
                        </button>
                      )}
                      {!isCodAvailable && !businessConfig.featureFlags.enableOnlinePayments && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('whatsapp_confirm')}
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4AF7A] bg-[#241812] text-[#F5ECE2] text-xs font-medium cursor-pointer"
                        >
                          Confirm payment with studio
                        </button>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-notes"
                        className="block text-xs font-medium text-[#F5ECE2] mb-1"
                      >
                        Order or Allergy Notes (Optional)
                      </label>
                      <input
                        id="checkout-notes"
                        type="text"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="e.g. Nut allergy note or delivery instructions"
                        className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#120C0A] rounded-xl border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] placeholder:text-[#B39F8D]/60"
                      />
                    </div>

                    {/* Quiet Summary Before Final Button */}
                    <div className="p-4 bg-[#17100D] rounded-2xl space-y-2 text-xs border border-[rgba(215,189,150,0.16)]">
                      <div className="flex items-center justify-between text-[#B39F8D]">
                        <span>
                          Items ({cartCount} {cartCount === 1 ? 'pack' : 'packs'})
                        </span>
                        <span className="tabular-nums text-[#F5ECE2]">
                          {businessConfig.currencySymbol}
                          {totals.activeSubtotal}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#B39F8D]">
                        <span>
                          {fulfillmentType === 'pickup'
                            ? 'Studio Pickup'
                            : 'Visakhapatnam Delivery'}
                        </span>
                        <span className="tabular-nums text-[#F5ECE2]">
                          {fulfillmentType === 'pickup' || totals.deliveryFee === 0
                            ? 'Free'
                            : `${businessConfig.currencySymbol}${totals.deliveryFee}`}
                        </span>
                      </div>
                      {giftCard.enabled && (
                        <div className="flex items-center justify-between text-[#B39F8D]">
                          <span>Printed Gift Card</span>
                          <span className="text-[#D4AF7A]">Included</span>
                        </div>
                      )}
                      <div className="pt-2.5 border-t border-[rgba(215,189,150,0.14)] flex items-baseline justify-between">
                        <span className="text-sm font-medium text-[#F5ECE2]">Total</span>
                        <motion.span
                          key={totals.grandTotal}
                          initial={prefersReducedMotion ? false : { opacity: 0.7, y: -2 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="text-2xl font-semibold text-[#D4AF7A] tabular-nums"
                        >
                          {businessConfig.currencySymbol}
                          {totals.grandTotal}
                        </motion.span>
                      </div>
                    </div>

                    {/* Explicit Policy Acknowledgement */}
                    <label className="p-3 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.16)] flex items-start gap-2.5 text-xs text-[#B39F8D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={policyAccepted}
                        onChange={(e) => setPolicyAccepted(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[#D4AF7A] shrink-0"
                      />
                      <span className="leading-relaxed">
                        I have reviewed my packs and agree to the{' '}
                        <button
                          type="button"
                          onClick={() => {
                            closeCart();
                            openLegalPolicy('terms');
                          }}
                          className="underline text-[#F5ECE2] cursor-pointer"
                        >
                          Terms
                        </button>
                        ,{' '}
                        <button
                          type="button"
                          onClick={() => {
                            closeCart();
                            openLegalPolicy('shipping');
                          }}
                          className="underline text-[#F5ECE2] cursor-pointer"
                        >
                          Delivery
                        </button>
                        , and{' '}
                        <button
                          type="button"
                          onClick={() => {
                            closeCart();
                            openLegalPolicy('cancellation');
                          }}
                          className="underline text-[#F5ECE2] cursor-pointer"
                        >
                          Cancellation
                        </button>{' '}
                        policies.
                      </span>
                    </label>

                    {/* 409 Terms Changed Gate */}
                    {termsDrift && (
                      <div
                        role="alert"
                        className="p-3.5 rounded-xl bg-[#261512] border border-[#E28B82]/45 text-xs text-[#F5ECE2] space-y-2.5"
                      >
                        <p>
                          Order total updated from{' '}
                          <span className="tabular-nums line-through opacity-75">
                            {businessConfig.currencySymbol}
                            {termsDrift.previousTotal}
                          </span>{' '}
                          to{' '}
                          <strong className="text-[#D4AF7A] tabular-nums">
                            {businessConfig.currencySymbol}
                            {termsDrift.currentTotal}
                          </strong>
                          .
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTermsDrift(null);
                            setSubmitError(null);
                          }}
                          className="btn-gold min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Accept updated total ({businessConfig.currencySymbol}
                          {termsDrift.currentTotal})
                        </button>
                      </div>
                    )}

                    {submitError && !termsDrift && (
                      <div
                        role="alert"
                        className="p-3 rounded-xl bg-[#261512] border border-[#E28B82]/45 text-xs text-[#F5ECE2] flex items-start gap-2"
                      >
                        <AlertCircle className="w-4 h-4 text-[#E28B82] shrink-0 mt-0.5" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    {/* Primary Checkout Action */}
                    <div className="space-y-2.5 pt-1">
                      {isOrderingDisabled ? (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-gold w-full min-h-[50px] py-3 px-4 rounded-xl font-semibold text-xs uppercase tracking-[0.12em] flex items-center justify-center gap-2"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>
                            Send order enquiry on WhatsApp · {businessConfig.currencySymbol}
                            {totals.grandTotal}
                          </span>
                        </a>
                      ) : (
                        <button
                          type="submit"
                          disabled={isSubmitting || requiresBagReview || Boolean(termsDrift)}
                          className="btn-gold w-full min-h-[50px] py-3 px-4 rounded-xl font-semibold text-xs uppercase tracking-[0.12em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          {isSubmitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                          <span className="tabular-nums">
                            {isSubmitting
                              ? 'Placing order...'
                              : `Place order · ${businessConfig.currencySymbol}${totals.grandTotal}`}
                          </span>
                        </button>
                      )}

                      {/* Quiet secondary utility links */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <button
                          type="button"
                          onClick={copyOrderSummary}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[rgba(215,189,150,0.16)] text-[#B39F8D] hover:text-[#F5ECE2] hover:border-[rgba(215,189,150,0.34)] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy summary</span>
                        </button>
                        <div className="flex items-center gap-2">
                          {!isOrderingDisabled && (
                            <a
                              href={whatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[rgba(215,189,150,0.16)] text-[#B39F8D] hover:text-[#F5ECE2] inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[#D4AF7A]" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                          {businessConfig.emailConfirmed && businessConfig.ownerEmail && (
                            <a
                              href={`mailto:${businessConfig.ownerEmail}?subject=${encodeURIComponent(
                                'Choco by Ammu Order Enquiry'
                              )}&body=${encodeURIComponent(buildOrderMessage())}`}
                              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[rgba(215,189,150,0.16)] text-[#B39F8D] hover:text-[#F5ECE2] inline-flex items-center gap-1.5"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#D4AF7A]" />
                              <span>Email</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </form>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
