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
    cartSubtotal,
    cartBulkSubtotal,
    cartSavings,
    pricingTier,
    setPricingTier,
    giftCard,
    setGiftCard,
    resetGiftCard,
    businessConfig,
    showToast,
    setActiveTab,
    submitCheckoutOrder,
  } = useApp();

  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<
    'whatsapp_confirm' | 'upi_on_delivery' | 'cash_on_pickup'
  >('whatsapp_confirm');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [locality, setLocality] = useState('');
  const [pincode, setPincode] = useState('');
  const [address, setAddress] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [wrapperPreference, setWrapperPreference] = useState(WRAPPER_OPTIONS[0].name);
  const [orderNotes, setOrderNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [generatedMessage, setGeneratedMessage] = useState<string | null>(null);
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  const [smsStatusNote, setSmsStatusNote] = useState<string | null>(null);

  // Idempotency key per cart session to prevent accidental duplicate submissions
  const idempotencyKeyRef = useRef<string>(`idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const totals = calculateOrderTotals(cart, pricingTier, fulfillmentType, {
    bulkThresholdPieces: businessConfig.bulkThresholdPieces,
    localDeliveryFee: businessConfig.localDeliveryFee,
    freeDeliveryThreshold: businessConfig.freeDeliveryThreshold,
  });

  const tierLabel =
    pricingTier === 'bulk' ? 'Bulk / Retailer Rate (12+ pcs)' : 'Individual / Customer Rate';

  const pincodeValidation =
    pincode.trim().length >= 6
      ? validateVisakhapatnamPincode(pincode, businessConfig.serviceablePincodes)
      : null;

  const isOrderingDisabled =
    businessConfig.releaseMode === 'production_preview' ||
    !businessConfig.featureFlags.enableCommercialOrdering ||
    businessConfig.featureFlags.maintenanceMode;

  const buildOrderMessage = (orderIdToUse?: string, grandTotalOverride?: number, deliveryFeeOverride?: number) => {
    const itemsSummary = cart
      .map((item) => {
        const unitRate =
          pricingTier === 'bulk'
            ? item.product.bulkRetailPrice ?? 15
            : item.product.customerPrice ?? 20;
        const unitSuffix = item.product.unit.includes('pack')
          ? '/pack'
          : item.product.unit.includes('box')
          ? '/box'
          : '/pc';
        const extraWrapper = item.selectedWrapper ? ` [${item.selectedWrapper}]` : '';
        const extraNote = item.customizationNotes ? ` (${item.customizationNotes})` : '';
        return `• ${item.product.name} × ${item.quantity} (₹${unitRate}${unitSuffix}) = ₹${
          unitRate * item.quantity
        }${extraWrapper}${extraNote}`;
      })
      .join('\n');

    const localityLine =
      fulfillmentType === 'delivery'
        ? `${locality.trim() || 'Visakhapatnam'}${pincode.trim() ? ` (${pincode.trim()})` : ''}${
            address.trim() ? ` — ${address.trim()}` : ''
          }`
        : 'Self Pickup (Choco by Ammu Studio, Visakhapatnam)';

    const giftCardSection = formatGiftCardSummary(giftCard);
    const fee = deliveryFeeOverride ?? totals.deliveryFee;
    const payable = grandTotalOverride ?? totals.grandTotal;

    const lines = [
      `🍫 *NEW CHOCO BY AMMU ORDER*`,
      `--------------------------------`,
      orderIdToUse ? `🆔 *Order ID:* ${orderIdToUse}` : null,
      `👤 *Customer:* ${customerName.trim() || 'Guest Customer'}`,
      `📞 *Mobile:* ${phone.trim() || 'Not provided'}`,
      customerEmail.trim() ? `✉️ *Email:* ${customerEmail.trim()}` : null,
      `📍 *Fulfillment:* ${localityLine}`,
      `📅 *Required Date:* ${preferredDate || 'Earliest Fresh Batch'}`,
      ``,
      `🛍️ *Order Items (${tierLabel}):*`,
      itemsSummary,
      ``,
      `💰 *Subtotal:* ${businessConfig.currencySymbol}${totals.activeSubtotal}`,
      `🚚 *Local Delivery:* ${fee === 0 ? 'Free' : `${businessConfig.currencySymbol}${fee}`}`,
      `✨ *Total Payable:* ${businessConfig.currencySymbol}${payable}${
        pricingTier === 'bulk' && totals.savings > 0
          ? ` (Saved ${businessConfig.currencySymbol}${totals.savings} with Bulk pricing!)`
          : ''
      }`,
      `🎁 *Packaging:* ${wrapperPreference}`,
      giftCardSection,
      `📝 *Notes:* ${orderNotes.trim() || 'Standard artisan preparation'}`,
      `--------------------------------`,
      `Sent via chocobyammu.com · Please confirm fresh batch slot & timing!`,
    ].filter((l) => l !== null);

    return lines.join('\n');
  };

  const validateCheckoutForm = (): string | null => {
    if (!customerName.trim() || customerName.trim().length < 2) {
      return 'Please enter your full name.';
    }
    const phoneResult = validateIndianPhone(phone);
    if (!phoneResult.valid) {
      return 'Please enter a valid 10-digit Indian mobile number.';
    }
    if (fulfillmentType === 'delivery' && !locality.trim()) {
      return 'Please specify your delivery locality in Visakhapatnam.';
    }
    if (giftCard.enabled && !giftCard.message.trim()) {
      return 'Please write a short gift note for your bespoke card (or switch the card off).';
    }
    return null;
  };

  const handleCheckoutSubmit = async (e: React.FormEvent, channel: 'whatsapp' | 'confirm_only' = 'whatsapp') => {
    e.preventDefault();
    setSubmitError(null);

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
        requiredDate: preferredDate || 'Earliest Fresh Batch',
        wrapperPreference,
        paymentMethod,
        notes: orderNotes.trim() || undefined,
        giftCard: giftCard.enabled ? giftCard : undefined,
        idempotencyKey: idempotencyKeyRef.current,
      });

      const order = result.order;
      const fullMessage = buildOrderMessage(order.orderId, order.grandTotal, order.deliveryFee);
      setCreatedOrderId(order.orderId);
      setGeneratedMessage(fullMessage);
      setSmsStatusNote(result.smsStatusLabel || null);

      // Rotate idempotency key for future separate orders
      idempotencyKeyRef.current = `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      showToast(`Order #${order.orderId} saved! Payable: ₹${order.grandTotal}`);

      if (channel === 'whatsapp') {
        const cleanNumber = (businessConfig.whatsappNumber || '918121216789').replace(/[^0-9]/g, '');
        const url = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(fullMessage)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit order right now.';
      setSubmitError(msg);
      showToast(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppEnquiryOnly = () => {
    const msg = buildOrderMessage(createdOrderId || undefined);
    setGeneratedMessage(msg);
    const cleanNumber = (businessConfig.whatsappNumber || '918121216789').replace(/[^0-9]/g, '');
    const url = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleEmailSubmit = () => {
    const validationError = validateCheckoutForm();
    if (validationError) {
      setSubmitError(validationError);
      showToast(validationError);
      return;
    }
    const fullMessage = buildOrderMessage(createdOrderId || undefined);
    setGeneratedMessage(fullMessage);
    const subject = encodeURIComponent(
      `Choco by Ammu Order ${createdOrderId || 'Enquiry'} from ${customerName}`
    );
    window.location.href = `mailto:${businessConfig.ownerEmail}?subject=${subject}&body=${encodeURIComponent(
      fullMessage
    )}`;
  };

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
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={closeCart}
            className="fixed inset-0 bg-[#21130F]/60 backdrop-blur-sm"
          />

          {/* Slide-over Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-lg bg-[#FAF5EC] h-[94vh] sm:h-full max-h-screen rounded-t-3xl sm:rounded-none shadow-2xl flex flex-col border-t sm:border-t-0 sm:border-l border-[#C4A477]/45"
          >
            {/* Mobile Drag Handle */}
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
                    {cartCount} {cartCount === 1 ? 'item' : 'items'} · {businessConfig.brandName}
                  </span>
                </div>
              </div>

              <motion.button
                type="button"
                onClick={closeCart}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-[#FAF5EC] text-[#382018] transition-colors cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </motion.button>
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
                    Explore handcrafted small-batch Milk, Coffee, Dry Fruit, Berry, and Kunafa
                    chocolates—and include a complimentary bespoke gift message card.
                  </p>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      closeCart();
                      setActiveTab('shop');
                    }}
                    className="mt-2 inline-flex items-center gap-2 px-6 py-3.5 min-h-[48px] bg-[#382018] text-[#FAF5EC] rounded-xl text-xs font-semibold hover:bg-[#593829] transition-all cursor-pointer shadow-xs"
                  >
                    <span>Browse Chocolates</span>
                    <ArrowRight className="w-4 h-4 text-[#C4A477]" />
                  </motion.button>
                </div>
              ) : (
                <>
                  {/* Release Mode Banner if Preview Mode */}
                  {isOrderingDisabled && (
                    <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#B98459]/60 text-xs text-[#382018] flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-[#B98459] shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-semibold">Production Preview Mode</strong>
                        Direct checkout is paused pending final business launch approval. You can still
                        build your gift card and send an inquiry via WhatsApp (+91 8121216789).
                      </div>
                    </div>
                  )}

                  {/* Pricing Tier Switcher */}
                  <div className="p-3.5 soft-surface-card rounded-2xl space-y-3 border border-[#C4A477]/45">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold uppercase tracking-wider text-[11px] text-[#593829]">
                        Pricing Tier
                      </span>
                      {cartCount >= 12 && (
                        <span className="text-[11px] font-semibold text-emerald-800">
                          12+ pieces · Bulk eligible
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPricingTier('customer')}
                        className={`min-h-[48px] px-3 py-2 rounded-xl text-xs text-center border transition-all cursor-pointer ${
                          pricingTier === 'customer'
                            ? 'bg-[#382018] text-[#FAF5EC] border-[#382018] font-semibold'
                            : 'bg-white text-[#382018] border-[#C4A477]/45 hover:bg-[#FAF5EC]'
                        }`}
                      >
                        <span className="block">Individual Rate</span>
                        <span className="block font-mono text-[11px] opacity-85 tabular-nums">
                          {businessConfig.currencySymbol}{cartSubtotal}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPricingTier('bulk')}
                        className={`min-h-[48px] px-3 py-2 rounded-xl text-xs text-center border transition-all cursor-pointer ${
                          pricingTier === 'bulk'
                            ? 'bg-emerald-800 text-[#FAF5EC] border-emerald-800 font-semibold'
                            : 'bg-white text-[#382018] border-[#C4A477]/45 hover:bg-[#FAF5EC]'
                        }`}
                      >
                        <span className="block">Bulk Rate (12+ pcs)</span>
                        <span className="block font-mono text-[11px] opacity-90 tabular-nums">
                          {businessConfig.currencySymbol}{cartBulkSubtotal}
                        </span>
                      </button>
                    </div>

                    {cartSavings > 0 && (
                      <div className="px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/40 flex items-center justify-between gap-2 text-xs text-[#382018]">
                        <span>
                          {pricingTier === 'bulk' ? (
                            <>
                              Saving <strong className="font-mono text-emerald-800">₹{cartSavings}</strong> with Bulk pricing
                            </>
                          ) : (
                            <>
                              Save <strong className="font-mono text-emerald-800">₹{cartSavings}</strong> on Bulk / Retailer orders
                            </>
                          )}
                        </span>
                        {pricingTier === 'customer' && (
                          <button
                            type="button"
                            onClick={() => setPricingTier('bulk')}
                            className="text-[11px] font-bold text-emerald-800 underline underline-offset-2 cursor-pointer"
                          >
                            Apply
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Line Items */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-1">
                      <span className="text-xs uppercase tracking-wider font-bold text-[#593829]">
                        Selected Chocolates ({cartCount})
                      </span>
                      <button
                        type="button"
                        onClick={clearCart}
                        className="min-h-[40px] px-2 text-xs text-[#593829] hover:text-[#21130F] underline underline-offset-4 cursor-pointer"
                      >
                        Clear Bag
                      </button>
                    </div>

                    <AnimatePresence initial={false}>
                      {cart.map((item) => {
                        const key = item.cartItemKey || `${item.product.id}-${item.selectedWrapper || ''}`;
                        const activeUnitRate =
                          pricingTier === 'bulk'
                            ? item.product.bulkRetailPrice
                            : item.product.customerPrice;

                        return (
                          <motion.div
                            layout
                            key={key}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            className="p-3 sm:p-3.5 soft-surface-card rounded-2xl flex gap-3 items-center justify-between"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#EFE4D4] border border-[#C4A477]/40 shrink-0 aspect-square">
                                <img
                                  src={item.product.image}
                                  alt={item.product.name}
                                  width={56}
                                  height={56}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold font-serif-luxury text-[#21130F] truncate">
                                  {item.product.name}
                                </h4>
                                <div className="text-xs text-[#593829] font-mono tabular-nums">
                                  ₹{activeUnitRate} × {item.quantity} ={' '}
                                  <strong className="text-[#21130F]">
                                    ₹{activeUnitRate * item.quantity}
                                  </strong>
                                </div>
                                {item.selectedWrapper && (
                                  <div className="text-[10px] text-[#593829] truncate">
                                    Foil: {item.selectedWrapper}
                                  </div>
                                )}
                                {item.customizationNotes && (
                                  <div className="text-[10px] text-[#382018]/75 truncate italic">
                                    {item.customizationNotes}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <div className="flex items-center border border-[#C4A477]/55 rounded-xl bg-white">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(key, item.quantity - 1)}
                                  className="min-h-[44px] min-w-[36px] flex items-center justify-center hover:bg-[#FAF5EC] text-[#382018] cursor-pointer rounded-l-xl"
                                  aria-label={`Decrease quantity of ${item.product.name}`}
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-2 text-xs font-bold font-mono text-[#21130F] min-w-[24px] text-center tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(key, item.quantity + 1)}
                                  className="min-h-[44px] min-w-[36px] flex items-center justify-center hover:bg-[#FAF5EC] text-[#382018] cursor-pointer rounded-r-xl"
                                  aria-label={`Increase quantity of ${item.product.name}`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeFromCart(key)}
                                className="min-h-[44px] min-w-[36px] flex items-center justify-center text-[#593829] hover:text-red-700 cursor-pointer"
                                aria-label={`Remove ${item.product.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>

                  {/* BESPOKE GIFT MESSAGE CARD BUILDER */}
                  <GiftCardBuilder
                    giftCard={giftCard}
                    onChange={setGiftCard}
                    onReset={resetGiftCard}
                  />

                  {/* Transparent Payable Breakdown */}
                  <div className="p-4 soft-surface-card rounded-2xl space-y-2 text-xs border border-[#C4A477]/50">
                    <div className="flex items-center justify-between text-[#593829]">
                      <span>Items Subtotal ({pricingTier === 'bulk' ? 'Bulk' : 'Individual'})</span>
                      <span className="font-mono tabular-nums">
                        {businessConfig.currencySymbol}{totals.activeSubtotal}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#593829]">
                      <span>
                        {fulfillmentType === 'pickup'
                          ? 'Studio Self-Pickup'
                          : `Visakhapatnam Delivery (Free ₹${businessConfig.freeDeliveryThreshold}+)`}
                      </span>
                      <span className="font-mono tabular-nums">
                        {totals.deliveryFee === 0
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
                          Total Payable
                        </span>
                        <span className="block text-[10px] text-[#593829]">
                          Verified server-side upon confirmation
                        </span>
                      </div>
                      <span className="text-2xl font-bold font-mono text-[#21130F] tabular-nums">
                        {businessConfig.currencySymbol}{totals.grandTotal}
                      </span>
                    </div>
                  </div>

                  {/* Checkout Details Form */}
                  <form
                    onSubmit={(e) => handleCheckoutSubmit(e, 'whatsapp')}
                    className="space-y-4 pt-2 border-t border-[#C4A477]/35"
                    noValidate
                  >
                    <h3 className="text-xs uppercase tracking-wider font-bold text-[#382018]">
                      Customer & Fulfilment Details
                    </h3>

                    {/* Fulfillment Mode */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('delivery')}
                        className={`min-h-[46px] py-2.5 px-3 text-xs rounded-xl border text-center transition-all cursor-pointer ${
                          fulfillmentType === 'delivery'
                            ? 'border-[#21130F] bg-[#382018] text-[#FAF5EC] font-semibold'
                            : 'border-[#C4A477]/45 bg-white text-[#382018]'
                        }`}
                      >
                        Visakhapatnam Delivery
                      </button>
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('pickup')}
                        className={`min-h-[46px] py-2.5 px-3 text-xs rounded-xl border text-center transition-all cursor-pointer ${
                          fulfillmentType === 'pickup'
                            ? 'border-[#21130F] bg-[#382018] text-[#FAF5EC] font-semibold'
                            : 'border-[#C4A477]/45 bg-white text-[#382018]'
                        }`}
                      >
                        Free Studio Pickup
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
                          className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F]"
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
                          className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#382018] mb-1">
                        Email (Optional — for order receipt & status updates)
                      </label>
                      <input
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F]"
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
                              className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F]"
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
                              className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F] font-mono"
                            />
                            {pincodeValidation && (
                              <p
                                className={`text-[10px] mt-1 font-medium ${
                                  pincodeValidation.serviceable ? 'text-emerald-800' : 'text-amber-800'
                                }`}
                              >
                                {pincodeValidation.serviceable
                                  ? 'Within primary Visakhapatnam cool-pouch delivery zone.'
                                  : 'Outside standard pincodes — we will confirm delivery feasibility on WhatsApp.'}
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#382018] mb-1">
                            Flat / House No. & Landmark
                          </label>
                          <input
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="e.g. Apt 402, Lotus Residency"
                            className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                          />
                        </div>
                      </>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#382018] mb-1">
                          Requested Date
                        </label>
                        <input
                          type="date"
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#382018] mb-1">
                          Wrapper Foil Style
                        </label>
                        <select
                          value={wrapperPreference}
                          onChange={(e) => setWrapperPreference(e.target.value)}
                          className="w-full min-h-[46px] px-3 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                        >
                          {WRAPPER_OPTIONS.map((w) => (
                            <option key={w.id} value={w.name}>
                              {w.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Payment Preference */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#382018]">
                        Payment Preference
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'whatsapp_confirm', label: 'Confirm via WhatsApp' },
                          { id: 'upi_on_delivery', label: 'UPI on Delivery' },
                          { id: 'cash_on_pickup', label: 'Cash on Pickup' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setPaymentMethod(
                                opt.id as 'whatsapp_confirm' | 'upi_on_delivery' | 'cash_on_pickup'
                              )
                            }
                            className={`min-h-[42px] px-2 py-2 rounded-xl border text-[11px] font-medium transition-all cursor-pointer ${
                              paymentMethod === opt.id
                                ? 'bg-[#382018] text-[#FAF5EC] border-[#382018]'
                                : 'bg-white text-[#382018] border-[#C4A477]/45'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-[10px] text-[#593829] flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#593829] shrink-0" />
                        <span>
                          Online Razorpay UPI/Cards remain disabled until KYC verification. Zero hidden fees.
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
                        placeholder="e.g. Nut allergy alert, ribbon colour, or custom mould note"
                        className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/45 text-[#21130F]"
                      />
                    </div>

                    {submitError && (
                      <div
                        role="alert"
                        className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    {/* Primary & Secondary Actions */}
                    <div className="space-y-2.5 pt-1">
                      {isOrderingDisabled ? (
                        <button
                          type="button"
                          onClick={handleWhatsAppEnquiryOnly}
                          className="w-full min-h-[52px] py-3.5 px-4 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-semibold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Send Preview Inquiry via WhatsApp (+91 8121216789)</span>
                        </button>
                      ) : (
                        <motion.button
                          type="submit"
                          disabled={isSubmitting}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.97 }}
                          className="w-full min-h-[52px] py-3.5 px-4 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white rounded-xl font-semibold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {isSubmitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <MessageCircle className="w-4 h-4 fill-white/20" />
                          )}
                          <span>
                            {isSubmitting
                              ? 'Confirming Order...'
                              : `Place Order & Open WhatsApp (${businessConfig.currencySymbol}${totals.grandTotal})`}
                          </span>
                        </motion.button>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={handleEmailSubmit}
                          className="w-full min-h-[46px] py-2.5 px-3 bg-[#382018] hover:bg-[#593829] text-[#FAF5EC] rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Mail className="w-4 h-4 text-[#C4A477]" />
                          <span>Email {businessConfig.ownerName}</span>
                        </button>

                        <button
                          type="button"
                          onClick={copyOrderSummary}
                          className="w-full min-h-[46px] py-2.5 px-3 bg-[#FFFDF9] hover:bg-[#FAF5EC] text-[#382018] border border-[#C4A477]/60 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Copy className="w-4 h-4 text-[#593829]" />
                          <span>Copy Summary</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Order Confirmation & Live Tracker Shortcut */}
                  {generatedMessage && (
                    <div className="p-4 soft-surface-card rounded-2xl space-y-3 text-xs border border-emerald-600/35">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-emerald-900 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                          <span>
                            Order {createdOrderId ? `#${createdOrderId}` : ''} Confirmed
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={copyOrderSummary}
                          className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1 bg-white border border-[#C4A477]/45 rounded-lg text-xs font-semibold text-[#382018] hover:bg-[#FAF5EC] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </button>
                      </div>
                      {smsStatusNote && (
                        <p className="text-[11px] text-[#593829]">
                          Owner alert status (+91 8121216789): <strong>{smsStatusNote}</strong>
                        </p>
                      )}
                      <pre className="p-3 bg-white rounded-xl border border-[#C4A477]/40 font-mono text-[11px] text-[#382018] whitespace-pre-wrap max-h-44 overflow-y-auto">
                        {generatedMessage}
                      </pre>
                      {createdOrderId && (
                        <button
                          type="button"
                          onClick={() => {
                            closeCart();
                            setActiveTab('track');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>Track Live Status (#{createdOrderId})</span>
                          <ArrowRight className="w-4 h-4 text-[#C4A477]" />
                        </button>
                      )}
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
