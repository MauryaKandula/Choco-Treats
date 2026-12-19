import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { WRAPPER_OPTIONS } from '../../data/chocolates.ts';
import {
  calculateOrderTotals,
  formatGiftCardSummary,
  validateIndianPhone,
  validateVisakhapatnamPincode,
} from '../../utils/commerce.ts';
import { GiftCardBuilder } from './GiftCardBuilder.tsx';
import { downloadOrderDocument } from '../../utils/invoice.ts';
import { TrackedOrder } from '../../types/index.ts';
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
  ShieldCheck,
  Loader2,
  Download,
  CreditCard,
} from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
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
  } = useApp();

  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<
    'whatsapp_confirm' | 'upi_on_delivery' | 'cash_on_pickup' | 'razorpay_online'
  >('whatsapp_confirm');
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
  const [generatedMessage, setGeneratedMessage] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<TrackedOrder | null>(null);
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  const [createdPhoneLast4, setCreatedPhoneLast4] = useState<string | null>(null);
  const [razorpayIntentRef, setRazorpayIntentRef] = useState<string | null>(null);

  const idempotencyKeyRef = useRef<string>(
    `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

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
    pincode.trim().length >= 6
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
        : 'Self Pickup (Choco by Ammu, Visakhapatnam)';

    const giftCardSection = formatGiftCardSummary(giftCard);
    const payable = grandTotalOverride ?? totals.grandTotal;
    const deliveryText =
      fulfillmentType === 'pickup'
        ? 'Free (Self Pickup)'
        : businessConfig.localDeliveryFee === null
        ? 'Confirmed by Studio'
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
      `Items (${cartCount} packs · ${cartPiecesCount} chocolates):`,
      itemsSummary,
      ``,
      `Subtotal: ${businessConfig.currencySymbol}${totals.activeSubtotal}`,
      `Delivery: ${deliveryText}`,
      `Estimated Total: ${businessConfig.currencySymbol}${payable}`,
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
    if (!customerName.trim() || customerName.trim().length < 2) {
      return 'Please enter your full name.';
    }
    const phoneResult = validateIndianPhone(phone);
    if (!phoneResult.valid) {
      return 'Please enter a valid 10-digit Indian mobile number.';
    }
    if (minOrderShortfall > 0) {
      return `Minimum order value is ₹${businessConfig.minOrderValue}. Add ₹${minOrderShortfall} more or send an enquiry via WhatsApp.`;
    }
    if (fulfillmentType === 'delivery' && !locality.trim()) {
      return 'Please specify your delivery locality in Visakhapatnam.';
    }
    if (
      fulfillmentType === 'delivery' &&
      pincode.trim() &&
      (!/^\d{6}$/.test(pincode.trim()) ||
        (pincodeValidation && !pincodeValidation.serviceable))
    ) {
      return `PIN code ${pincode.trim()} is outside our primary Visakhapatnam delivery list (${businessConfig.serviceablePincodes.join(
        ', '
      )}). Switch to Studio Self-Pickup or enquire on WhatsApp.`;
    }
    if ((paymentMethod === 'upi_on_delivery' || paymentMethod === 'cash_on_pickup') && !isCodAvailable) {
      return businessConfig.codEnabled === false
        ? 'Pay on Delivery / Cash on Pickup is currently disabled.'
        : `Pay on Delivery is capped at ₹${businessConfig.codMaxAmount}.`;
    }
    if (giftCard.enabled && !giftCard.message.trim()) {
      return 'Please write a short gift note for your bespoke card (or switch the card off).';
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
      showToast(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitCheckoutOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        fulfillmentType,
        locality: locality.trim(),
        pincode: pincode.trim() || undefined,
        address: address.trim() || undefined,
        landmark: landmark.trim() || undefined,
        deliverySlot,
        policyAccepted: true,
        requiredDate: preferredDate || 'Earliest Fresh Batch',
        wrapperPreference,
        paymentMethod,
        notes: orderNotes.trim() || undefined,
        giftCard: giftCard.enabled ? giftCard : undefined,
        idempotencyKey: idempotencyKeyRef.current,
      });

      const order = result.order;
      const fullMessage = buildOrderMessage(order.orderId, order.grandTotal);
      setCreatedOrder(order);
      setCreatedOrderId(order.orderId);
      setCreatedPhoneLast4(order.phoneLast4 || null);
      setGeneratedMessage(fullMessage);
      // Only rotate idempotency key after confirmed order persistence
      idempotencyKeyRef.current = `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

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
        } else {
          setSubmitError(
            payData?.error ||
              'Order saved! Payment gateway is awaiting activation—you can confirm via WhatsApp.'
          );
        }
      }

      showToast(`Order ${order.orderId} saved! Total: ₹${order.grandTotal}`);
    } catch (err) {
      // Preserve cart & same idempotencyKeyRef for safe retry on network/validation failure
      const msg = err instanceof Error ? err.message : 'Unable to submit order right now.';
      setSubmitError(msg);
      showToast(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappHref = `${businessConfig.whatsappUrl}?text=${encodeURIComponent(
    generatedMessage || buildOrderMessage(createdOrderId || undefined)
  )}`;

  const copyOrderSummary = () => {
    const msg = generatedMessage || buildOrderMessage(createdOrderId || undefined);
    setGeneratedMessage(msg);
    navigator.clipboard.writeText(msg);
    showToast('Formatted order & gift card summary copied!');
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 overflow-hidden flex items-end sm:items-stretch justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeCart}
            className="fixed inset-0 bg-[#21130F]/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-lg bg-[#FAF5EC] h-[94vh] sm:h-full max-h-screen rounded-t-3xl sm:rounded-none shadow-2xl flex flex-col border-t sm:border-t-0 sm:border-l border-[#C4A477]/45"
          >
            <div className="w-12 h-1.5 bg-[#C4A477]/55 rounded-full mx-auto my-2.5 sm:hidden shrink-0" />

            {/* Header */}
            <div className="px-4 py-3.5 sm:p-6 border-b border-[#C4A477]/35 bg-[#FFFDF9] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FAF5EC] border border-[#C4A477]/45 flex items-center justify-center text-[#593829]">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="cart-drawer-title"
                    className="text-lg sm:text-xl font-bold font-serif-luxury text-[#21130F] leading-tight"
                  >
                    Your Order & Gift Checkout
                  </h2>
                  <span className="text-[11px] text-[#593829]">
                    {cartCount} {cartCount === 1 ? 'pack' : 'packs'} ({cartPiecesCount} chocolates) ·{' '}
                    {businessConfig.brandName}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeCart}
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full hover:bg-[#FAF5EC] text-[#382018] cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {cart.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#FFFDF9] border border-[#C4A477]/45 flex items-center justify-center text-[#593829]">
                    <ShoppingBag className="w-8 h-8 opacity-60" />
                  </div>
                  <h3 className="text-xl font-serif-luxury font-bold text-[#21130F]">
                    Your Chocolate Bag is Empty
                  </h3>
                  <p className="text-xs text-[#382018]/75 max-w-xs mx-auto leading-relaxed">
                    Browse handcrafted Berry, Dry Fruit, White Chocolate Strips, Lollipop, and
                    Coffee packs—and include a complimentary bespoke gift message card.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeCart();
                      setActiveTab('shop');
                    }}
                    className="mt-2 inline-flex items-center gap-2 px-6 py-3 min-h-[46px] bg-[#21130F] text-[#FAF5EC] rounded-xl text-xs font-semibold hover:bg-[#382018] cursor-pointer"
                  >
                    <span>Browse Chocolates</span>
                    <ArrowRight className="w-4 h-4 text-[#C4A477]" />
                  </button>
                </div>
              ) : (
                <>
                  {isOrderingDisabled && (
                    <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#B98459]/60 text-xs text-[#382018] flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-[#B98459] shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-semibold">Production Preview Mode</strong>
                        Direct online checkout is currently paused pending owner activation. You can
                        build your gift card and send your complete order enquiry directly on
                        WhatsApp ({businessConfig.businessPhone}).
                      </div>
                    </div>
                  )}

                  {/* Owner-Configured Bulk Eligibility (Only shown when bulkMinPacks is set) */}
                  {bulkEligible && (
                    <div className="p-3.5 bg-[#FFFDF9] rounded-2xl border border-[#C4A477]/45 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-emerald-800">
                          Bulk Pricing Eligible ({businessConfig.bulkMinPacks}+ packs)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPricingTier(pricingTier === 'bulk' ? 'customer' : 'bulk')
                          }
                          className="text-xs font-bold text-[#21130F] underline cursor-pointer"
                        >
                          {pricingTier === 'bulk' ? 'Switch to Regular' : 'Apply Bulk Rate'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Line Items */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-1">
                      <span className="text-xs uppercase tracking-wider font-bold text-[#593829]">
                        Selected Packs ({cartCount})
                      </span>
                      <button
                        type="button"
                        onClick={clearCart}
                        className="px-2 text-xs text-[#593829] hover:text-[#21130F] underline underline-offset-4 cursor-pointer"
                      >
                        Clear Bag
                      </button>
                    </div>

                    {cart.map((item) => {
                      const key =
                        item.cartItemKey || `${item.product.id}-${item.selectedWrapper || ''}`;
                      const useBulk =
                        totals.effectiveTier === 'bulk' &&
                        typeof item.product.bulkRetailPrice === 'number' &&
                        !item.product.bulkPriceUnspecified;
                      const unitRate = useBulk
                        ? (item.product.bulkRetailPrice as number)
                        : item.product.customerPrice;

                      return (
                        <div
                          key={key}
                          className="p-3 sm:p-3.5 bg-[#FFFDF9] border border-[#C4A477]/40 rounded-2xl flex gap-3 items-center justify-between"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#EFE4D4] border border-[#C4A477]/35 shrink-0">
                              <img
                                src={item.product.image}
                                alt={item.product.name}
                                width={56}
                                height={56}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-sm font-bold font-serif-luxury text-[#21130F] truncate">
                                {item.product.name}
                              </h4>
                              <p className="text-[11px] text-[#593829]">{item.product.packLabel}</p>
                              <div className="text-xs text-[#593829] font-mono tabular-nums">
                                ₹{unitRate} × {item.quantity} ={' '}
                                <strong className="text-[#21130F]">
                                  ₹{unitRate * item.quantity}
                                </strong>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <div className="flex items-center border border-[#C4A477]/55 rounded-xl bg-white">
                              <button
                                type="button"
                                onClick={() => updateQuantity(key, item.quantity - 1)}
                                className="min-h-[40px] min-w-[34px] flex items-center justify-center hover:bg-[#FAF5EC] text-[#21130F] cursor-pointer rounded-l-xl"
                                aria-label={`Decrease ${item.product.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2 text-xs font-bold font-mono text-[#21130F] tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(key, item.quantity + 1)}
                                className="min-h-[40px] min-w-[34px] flex items-center justify-center hover:bg-[#FAF5EC] text-[#21130F] cursor-pointer rounded-r-xl"
                                aria-label={`Increase ${item.product.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(key)}
                              className="min-h-[40px] min-w-[34px] flex items-center justify-center text-[#593829] hover:text-rose-700 cursor-pointer"
                              aria-label={`Remove ${item.product.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* BESPOKE GIFT MESSAGE CARD BUILDER (Preserved) */}
                  <GiftCardBuilder
                    giftCard={giftCard}
                    onChange={setGiftCard}
                    onReset={resetGiftCard}
                  />

                  {/* Order Totals */}
                  <div className="p-4 bg-[#FFFDF9] rounded-2xl space-y-2 text-xs border border-[#C4A477]/50">
                    <div className="flex items-center justify-between text-[#593829]">
                      <span>Items Subtotal ({cartCount} packs)</span>
                      <span className="font-mono tabular-nums">
                        {businessConfig.currencySymbol}
                        {totals.activeSubtotal}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#593829]">
                      <span>
                        {fulfillmentType === 'pickup'
                          ? 'Studio Self-Pickup'
                          : 'Visakhapatnam Delivery'}
                      </span>
                      <span className="font-mono tabular-nums">
                        {fulfillmentType === 'pickup'
                          ? 'Free'
                          : businessConfig.localDeliveryFee === null
                          ? 'Confirmed by studio'
                          : totals.deliveryFee === 0
                          ? 'Free'
                          : `${businessConfig.currencySymbol}${totals.deliveryFee}`}
                      </span>
                    </div>
                    {giftCard.enabled && (
                      <div className="flex items-center justify-between text-emerald-800">
                        <span>Bespoke Printed Gift Card</span>
                        <span className="font-semibold">Complimentary</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-[#C4A477]/35 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-[#21130F] uppercase tracking-wider">
                          Total
                        </span>
                        <span className="block text-[10px] text-[#593829]">
                          Authoritatively verified server-side
                        </span>
                      </div>
                      <span className="text-2xl font-bold font-mono text-[#21130F] tabular-nums">
                        {businessConfig.currencySymbol}
                        {totals.grandTotal}
                      </span>
                    </div>
                  </div>

                  {/* Checkout Form */}
                  <form
                    onSubmit={handleCheckoutSubmit}
                    className="space-y-4 pt-2 border-t border-[#C4A477]/35"
                    noValidate
                  >
                    <h3 className="text-xs uppercase tracking-wider font-bold text-[#382018]">
                      Customer & Fulfilment Details
                    </h3>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('delivery')}
                        className={`min-h-[44px] py-2 px-3 text-xs rounded-xl border cursor-pointer ${
                          fulfillmentType === 'delivery'
                            ? 'border-[#21130F] bg-[#21130F] text-[#FAF5EC] font-semibold'
                            : 'border-[#C4A477]/45 bg-white text-[#382018]'
                        }`}
                      >
                        Visakhapatnam Delivery
                      </button>
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('pickup')}
                        className={`min-h-[44px] py-2 px-3 text-xs rounded-xl border cursor-pointer ${
                          fulfillmentType === 'pickup'
                            ? 'border-[#21130F] bg-[#21130F] text-[#FAF5EC] font-semibold'
                            : 'border-[#C4A477]/45 bg-white text-[#382018]'
                        }`}
                      >
                        Studio Self-Pickup
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#382018] mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="e.g. Priya Sharma"
                          className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#382018] mb-1">
                          Mobile / WhatsApp (10 digits) *
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#382018] mb-1">
                        Email (Optional — for status updates)
                      </label>
                      <input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                      />
                    </div>

                    {fulfillmentType === 'delivery' && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-[#382018] mb-1">
                              Delivery Locality *
                            </label>
                            <input
                              type="text"
                              required
                              value={locality}
                              onChange={(e) => setLocality(e.target.value)}
                              placeholder="e.g. MVP Colony, Siripuram"
                              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#382018] mb-1">
                              Pincode (Visakhapatnam)
                            </label>
                            <input
                              type="text"
                              maxLength={6}
                              value={pincode}
                              onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ''))}
                              placeholder="e.g. 530017"
                              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F] font-mono"
                            />
                            {pincodeValidation && (
                              <p
                                className={`text-[10px] mt-1 font-medium ${
                                  pincodeValidation.serviceable
                                    ? 'text-emerald-800'
                                    : 'text-amber-800'
                                }`}
                              >
                                {pincodeValidation.serviceable
                                  ? 'Within primary Visakhapatnam delivery zone.'
                                  : 'Outside standard pincodes — we will confirm on WhatsApp.'}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-[#382018] mb-1">
                              Flat / House No. & Street
                            </label>
                            <input
                              type="text"
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              placeholder="e.g. Apt 402, Lotus Residency"
                              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#382018] mb-1">
                              Landmark (Optional)
                            </label>
                            <input
                              type="text"
                              value={landmark}
                              onChange={(e) => setLandmark(e.target.value)}
                              placeholder="e.g. Near VUDA Park Gate"
                              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#382018] mb-1">
                          Requested Date
                        </label>
                        <input
                          type="date"
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#382018] mb-1">
                          Preferred Time Slot
                        </label>
                        <select
                          value={deliverySlot}
                          onChange={(e) => setDeliverySlot(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                        >
                          <option value="Morning (10 AM – 1 PM)">Morning (10 AM – 1 PM)</option>
                          <option value="Afternoon (1 PM – 4 PM)">Afternoon (1 PM – 4 PM)</option>
                          <option value="Evening (4 PM – 7 PM)">Evening (4 PM – 7 PM)</option>
                          <option value="Studio Scheduled">Studio Scheduled</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#382018] mb-1">
                          Packaging Style
                        </label>
                        <select
                          value={wrapperPreference}
                          onChange={(e) => setWrapperPreference(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                        >
                          {WRAPPER_OPTIONS.map((w) => (
                            <option key={w.id} value={w.name}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#382018]">
                        Payment Method
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {[
                          { id: 'whatsapp_confirm', label: 'Confirm via WhatsApp', enabled: true },
                          { id: 'upi_on_delivery', label: 'UPI on Delivery', enabled: isCodAvailable },
                          { id: 'cash_on_pickup', label: 'Cash on Pickup', enabled: isCodAvailable },
                          ...(businessConfig.featureFlags.enableOnlinePayments
                            ? [{ id: 'razorpay_online', label: 'Pay Online (Razorpay)', enabled: true }]
                            : []),
                        ]
                          .filter((opt) => opt.enabled)
                          .map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setPaymentMethod(
                                  opt.id as
                                    | 'whatsapp_confirm'
                                    | 'upi_on_delivery'
                                    | 'cash_on_pickup'
                                    | 'razorpay_online'
                                )
                              }
                              className={`min-h-[42px] px-2 py-2 rounded-xl border text-[11px] font-medium cursor-pointer flex items-center justify-center gap-1 ${
                                paymentMethod === opt.id
                                  ? 'bg-[#21130F] text-[#FAF5EC] border-[#21130F]'
                                  : 'bg-white text-[#382018] border-[#C4A477]/45'
                              }`}
                            >
                              {opt.id === 'razorpay_online' && <CreditCard className="w-3.5 h-3.5" />}
                              <span>{opt.label}</span>
                            </button>
                          ))}
                      </div>
                      <p className="text-[10px] text-[#593829] flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {businessConfig.featureFlags.enableOnlinePayments
                            ? 'Razorpay online payments active with server-side signature verification.'
                            : 'Online card/UPI gateway activates only after merchant KYC verification.'}
                        </span>
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#382018] mb-1">
                        Order / Allergy Notes
                      </label>
                      <input
                        type="text"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="e.g. Nut allergy note or gift ribbon colour"
                        className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/50 text-[#21130F]"
                      />
                    </div>

                    {/* Explicit Un-ticked Policy Acknowledgement (No dark patterns) */}
                    <label className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/45 flex items-start gap-2.5 text-xs text-[#382018] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={policyAccepted}
                        onChange={(e) => setPolicyAccepted(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[#21130F] shrink-0"
                      />
                      <span>
                        I have reviewed my pack quantities, bespoke card message, and agree to the{' '}
                        <button
                          type="button"
                          onClick={() => {
                            closeCart();
                            openLegalPolicy('terms');
                          }}
                          className="underline font-semibold text-[#21130F] cursor-pointer"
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
                          className="underline font-semibold text-[#21130F] cursor-pointer"
                        >
                          Visakhapatnam Delivery
                        </button>
                        , and{' '}
                        <button
                          type="button"
                          onClick={() => {
                            closeCart();
                            openLegalPolicy('cancellation');
                          }}
                          className="underline font-semibold text-[#21130F] cursor-pointer"
                        >
                          Cancellation
                        </button>{' '}
                        policies.
                      </span>
                    </label>

                    {minOrderShortfall > 0 && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
                        Minimum online checkout order value is ₹{businessConfig.minOrderValue}. Add ₹
                        {minOrderShortfall} more or send a draft enquiry on WhatsApp.
                      </div>
                    )}

                    {submitError && (
                      <div
                        role="alert"
                        className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{submitError}</span>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="space-y-2.5 pt-1">
                      {isOrderingDisabled ? (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full min-h-[50px] py-3 px-4 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>
                            Send Draft Order Enquiry via WhatsApp ({businessConfig.businessPhone})
                          </span>
                        </a>
                      ) : (
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full min-h-[50px] py-3 px-4 bg-[#21130F] hover:bg-[#382018] disabled:opacity-60 text-[#FAF5EC] rounded-xl font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {isSubmitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-[#C4A477]" />
                          )}
                          <span>
                            {isSubmitting
                              ? 'Placing Order...'
                              : submitError
                              ? `Retry Order Submission (${businessConfig.currencySymbol}${totals.grandTotal})`
                              : `Place Order (${businessConfig.currencySymbol}${totals.grandTotal})`}
                          </span>
                        </button>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {!isOrderingDisabled && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full min-h-[44px] py-2.5 px-3 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-2"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>
                              {createdOrderId ? 'Send Order on WhatsApp' : 'Send Draft via WhatsApp'}
                            </span>
                          </a>
                        )}

                        {businessConfig.emailConfirmed && businessConfig.ownerEmail && (
                          <a
                            href={`mailto:${businessConfig.ownerEmail}?subject=${encodeURIComponent(
                              `Choco by Ammu Order ${createdOrderId || 'Enquiry'}`
                            )}&body=${encodeURIComponent(
                              generatedMessage || buildOrderMessage(createdOrderId || undefined)
                            )}`}
                            className="w-full min-h-[44px] py-2.5 px-3 bg-[#382018] hover:bg-[#593829] text-[#FAF5EC] rounded-xl font-semibold text-xs flex items-center justify-center gap-2"
                          >
                            <Mail className="w-4 h-4 text-[#C4A477]" />
                            <span>Email Studio</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={copyOrderSummary}
                          className="w-full min-h-[44px] py-2.5 px-3 bg-[#FFFDF9] hover:bg-[#EFE4D4]/70 text-[#21130F] border border-[#C4A477]/60 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Copy className="w-4 h-4 text-[#593829]" />
                          <span>Copy Summary</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Order Confirmation Box */}
                  {generatedMessage && createdOrderId && (
                    <div className="p-4 bg-[#FFFDF9] rounded-2xl space-y-3 text-xs border border-emerald-700/40">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-emerald-900 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                          <span>Order {createdOrderId} Placed</span>
                        </span>
                        {createdPhoneLast4 && (
                          <span className="font-mono text-[11px] text-[#593829]">
                            Verify code: ••••{createdPhoneLast4}
                          </span>
                        )}
                      </div>
                      {razorpayIntentRef && (
                        <div className="p-2.5 rounded-lg bg-[#EFE4D4]/70 border border-[#C4A477]/50 text-[11px] text-[#21130F] font-mono">
                          Razorpay Order Intent Ready: {razorpayIntentRef} (Awaiting payment)
                        </div>
                      )}
                      <pre className="p-3 bg-[#FAF5EC] rounded-xl border border-[#C4A477]/40 font-mono text-[11px] text-[#21130F] whitespace-pre-wrap max-h-40 overflow-y-auto">
                        {generatedMessage}
                      </pre>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {createdOrder && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadOrderDocument(createdOrder, 'acknowledgement', businessConfig)
                            }
                            className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#EFE4D4] hover:bg-[#E4D3BC] text-[#21130F] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-4 h-4 text-[#593829]" />
                            <span>Download Acknowledgement</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            closeCart();
                            setActiveTab('track');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Track Order ({createdOrderId})</span>
                          <ArrowRight className="w-4 h-4 text-[#C4A477]" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
