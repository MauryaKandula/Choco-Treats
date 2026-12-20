import {
  ChocolateProduct,
  GiftMessageCard,
  PricingTier,
  GiftCardTheme,
  OrderStatusStage,
  BusinessConfig,
  TrackedOrder,
} from '../types/index.ts';

export const GIFT_CARD_THEMES: {
  id: GiftCardTheme;
  name: string;
  description: string;
  surfaceClass: string;
  borderClass: string;
  accentClass: string;
  textClass: string;
  mutedClass: string;
  sealBg: string;
  sealText: string;
}[] = [
  {
    id: 'ivory-linen',
    name: 'Warm Ivory Linen',
    description: 'Textured cotton ivory cardstock with espresso calligraphy',
    surfaceClass: 'bg-[#FAF5EC]',
    borderClass: 'border-[#C4A477]/70',
    accentClass: 'text-[#B98459]',
    textClass: 'text-[#21130F]',
    mutedClass: 'text-[#593829]',
    sealBg: 'bg-[#382018]',
    sealText: 'text-[#FAF5EC]',
  },
  {
    id: 'cocoa-gold',
    name: 'Deep Cocoa & Gold Foil',
    description: 'Rich espresso card with champagne gold foil lettering',
    surfaceClass: 'bg-[#21130F]',
    borderClass: 'border-[#C4A477]/65',
    accentClass: 'text-[#C4A477]',
    textClass: 'text-[#FAF5EC]',
    mutedClass: 'text-[#E7D8C3]',
    sealBg: 'bg-[#C4A477]',
    sealText: 'text-[#21130F]',
  },
  {
    id: 'champagne-embossed',
    name: 'Champagne Embossed',
    description: 'Warm gilded parchment finish for weddings & anniversaries',
    surfaceClass: 'bg-gradient-to-br from-[#F7EEDD] to-[#EFE1C6]',
    borderClass: 'border-[#B98459]/60',
    accentClass: 'text-[#593829]',
    textClass: 'text-[#21130F]',
    mutedClass: 'text-[#593829]/90',
    sealBg: 'bg-[#593829]',
    sealText: 'text-[#FAF5EC]',
  },
  {
    id: 'rose-velvet',
    name: 'Blush Rose & Cocoa',
    description: 'Soft rose-tinted stationery crafted for heartfelt celebrations',
    surfaceClass: 'bg-gradient-to-br from-[#FDF5F3] to-[#F3E3DE]',
    borderClass: 'border-[#C4A477]/60',
    accentClass: 'text-[#7D4C35]',
    textClass: 'text-[#382018]',
    mutedClass: 'text-[#593829]/85',
    sealBg: 'bg-[#593829]',
    sealText: 'text-[#FAF5EC]',
  },
];

export const GIFT_CARD_PRESETS: { occasion: string; message: string }[] = [
  {
    occasion: 'Birthday Celebration',
    message:
      'Wishing you a year filled with warmth, joy, and sweet little luxuries in every moment.',
  },
  {
    occasion: 'Anniversary',
    message:
      'Here is to another year of shared laughter, quiet evenings, and life’s sweetest indulgences.',
  },
  {
    occasion: 'Thank You',
    message:
      'A small handcrafted token of gratitude for your kindness and support. Enjoy every bite!',
  },
  {
    occasion: 'Festive Occasion',
    message:
      'May your celebrations shine bright with prosperity, warmth, and handcrafted sweetness.',
  },
  {
    occasion: 'Corporate Gifting',
    message:
      'With warm appreciation for our partnership. Wishing you continued success and excellence.',
  },
];

export const ORDER_STAGE_FLOW: OrderStatusStage[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready',
  'Out for Delivery',
  'Delivered',
];

export const VALID_ORDER_TRANSITIONS: Record<OrderStatusStage, OrderStatusStage[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Preparing', 'Cancelled'],
  Preparing: ['Ready', 'Cancelled'],
  Ready: ['Out for Delivery', 'Delivered', 'Cancelled'],
  'Out for Delivery': ['Delivered', 'Cancelled'],
  Delivered: ['Refunded'],
  Cancelled: ['Refunded'],
  Refunded: [],
};

export const MANAGER_PERMITTED_TRANSITIONS: Record<OrderStatusStage, OrderStatusStage[]> = {
  Pending: ['Confirmed'],
  Confirmed: ['Preparing'],
  Preparing: ['Ready'],
  Ready: ['Out for Delivery', 'Delivered'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: [],
  Refunded: [],
};

export const ORDER_STAGE_NOTES: Record<OrderStatusStage, string> = {
  Pending: 'Order received and awaiting confirmation by Choco by Ammu studio.',
  Confirmed: 'Order confirmed and scheduled for small-batch preparation.',
  Preparing: 'Your handcrafted chocolates are currently being tempered and moulded.',
  Ready: 'Batch packed and ready for studio self-pickup or local dispatch.',
  'Out for Delivery': 'Order dispatched for local Visakhapatnam delivery.',
  Delivered: 'Order delivered. Enjoy your handcrafted Choco by Ammu treats!',
  Cancelled: 'Order cancelled per studio review.',
  Refunded: 'Order refunded by Store Owner.',
};

export function isValidOrderTransition(
  from: OrderStatusStage,
  to: OrderStatusStage,
  role: 'owner' | 'manager' = 'owner'
): { allowed: boolean; reason?: string } {
  if (from === to) {
    return { allowed: false, reason: `Order is already in ${from} status.` };
  }
  const ownerAllowed = (VALID_ORDER_TRANSITIONS[from] || []).includes(to);
  if (!ownerAllowed) {
    return {
      allowed: false,
      reason: `Cannot transition order from ${from} directly to ${to}.`,
    };
  }
  if (role === 'manager') {
    const mgrAllowed = (MANAGER_PERMITTED_TRANSITIONS[from] || []).includes(to);
    if (!mgrAllowed) {
      return {
        allowed: false,
        reason: `Managers are not permitted to transition orders to ${to}. Owner privileges required.`,
      };
    }
  }
  return { allowed: true };
}

export interface PricingCalculationResult {
  totalPacks: number;
  totalPieces: number;
  customerSubtotal: number;
  bulkSubtotal: number;
  activeSubtotal: number;
  savings: number;
  deliveryFee: number;
  deliveryFeeConfirmed: boolean;
  grandTotal: number;
  effectiveTier: PricingTier;
  bulkEligible: boolean;
  bulkThresholdConfigured: boolean;
}

/**
 * Authoritative pack-based order total calculation.
 * Never invents an automatic bulk threshold: bulk pricing only activates if
 * `config.bulkMinPacks` is configured (> 0) AND `totalPacks >= config.bulkMinPacks`,
 * AND the product has a confirmed `bulkRetailPrice`.
 * Delivery charges remain ₹0 (and `deliveryFeeConfirmed: false`) until configured by the owner.
 */
export function calculateOrderTotals(
  items: {
    product: Pick<ChocolateProduct, 'customerPrice' | 'bulkRetailPrice' | 'packSize'>;
    quantity: number;
  }[],
  requestedTier: PricingTier,
  fulfillmentType: 'delivery' | 'pickup',
  config: {
    bulkMinPacks?: number | null;
    localDeliveryFee?: number | null;
    freeDeliveryThreshold?: number | null;
  } = {}
): PricingCalculationResult {
  const bulkMinPacks =
    typeof config.bulkMinPacks === 'number' && config.bulkMinPacks > 0
      ? Math.floor(config.bulkMinPacks)
      : null;

  let totalPacks = 0;
  let totalPieces = 0;
  let customerSubtotalPaise = 0;
  let bulkSubtotalPaise = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    if (qty === 0) continue;
    const packSize = Math.max(1, Math.floor(item.product.packSize || 1));
    const regularPaise = Math.round(Math.max(0, item.product.customerPrice) * 100);
    const bulkPaise =
      typeof item.product.bulkRetailPrice === 'number' && item.product.bulkRetailPrice > 0
        ? Math.round(item.product.bulkRetailPrice * 100)
        : regularPaise;

    totalPacks += qty;
    totalPieces += qty * packSize;
    customerSubtotalPaise += regularPaise * qty;
    bulkSubtotalPaise += bulkPaise * qty;
  }

  const bulkThresholdConfigured = bulkMinPacks !== null;
  const bulkEligible = bulkMinPacks !== null && totalPacks >= bulkMinPacks;
  const effectiveTier: PricingTier =
    requestedTier === 'bulk' && bulkEligible ? 'bulk' : 'customer';

  const activeSubtotalPaise = effectiveTier === 'bulk' ? bulkSubtotalPaise : customerSubtotalPaise;
  const savingsPaise =
    effectiveTier === 'bulk' ? Math.max(0, customerSubtotalPaise - bulkSubtotalPaise) : 0;

  const hasConfiguredDelivery =
    typeof config.localDeliveryFee === 'number' && config.localDeliveryFee >= 0;
  const freeThresholdPaise =
    typeof config.freeDeliveryThreshold === 'number' && config.freeDeliveryThreshold > 0
      ? Math.round(config.freeDeliveryThreshold * 100)
      : null;

  let deliveryFeePaise = 0;
  let deliveryFeeConfirmed = fulfillmentType === 'pickup';

  if (fulfillmentType === 'delivery' && hasConfiguredDelivery) {
    deliveryFeeConfirmed = true;
    if (
      activeSubtotalPaise === 0 ||
      (freeThresholdPaise !== null && activeSubtotalPaise >= freeThresholdPaise)
    ) {
      deliveryFeePaise = 0;
    } else {
      deliveryFeePaise = Math.round((config.localDeliveryFee as number) * 100);
    }
  }

  return {
    totalPacks,
    totalPieces,
    customerSubtotal: customerSubtotalPaise / 100,
    bulkSubtotal: bulkSubtotalPaise / 100,
    activeSubtotal: activeSubtotalPaise / 100,
    savings: savingsPaise / 100,
    deliveryFee: deliveryFeePaise / 100,
    deliveryFeeConfirmed,
    grandTotal: (activeSubtotalPaise + deliveryFeePaise) / 100,
    effectiveTier,
    bulkEligible,
    bulkThresholdConfigured,
  };
}

export function validateIndianPhone(raw: string): { valid: boolean; normalized: string; last4: string } {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return { valid: true, normalized: `+91${digits}`, last4: digits.slice(-4) };
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return { valid: true, normalized: `+${digits}`, last4: digits.slice(-4) };
  }
  return { valid: false, normalized: digits, last4: '' };
}

export function validateVisakhapatnamPincode(
  pincode: string,
  serviceablePincodes: string[]
): { validFormat: boolean; serviceable: boolean } {
  const clean = pincode.trim();
  const validFormat = /^\d{6}$/.test(clean);
  if (!validFormat) {
    return { validFormat: false, serviceable: false };
  }
  return {
    validFormat: true,
    serviceable: serviceablePincodes.includes(clean),
  };
}

export function formatGiftCardSummary(card?: GiftMessageCard): string | null {
  if (!card || !card.enabled) return null;
  const themeName =
    GIFT_CARD_THEMES.find((t) => t.id === card.theme)?.name || 'Warm Ivory Linen';
  const parts = [
    `Bespoke Gift Message Card (${themeName}):`,
    `  Occasion: ${card.occasion || 'Personal Gift'}`,
    card.recipientName.trim() ? `  To: ${card.recipientName.trim()}` : null,
    card.message.trim() ? `  Message: "${card.message.trim()}"` : null,
    card.senderName.trim() ? `  From: ${card.senderName.trim()}` : null,
  ].filter(Boolean);
  return parts.join('\n');
}

/**
 * Privacy-minimized alert text for SMS, Email, and WhatsApp Business notifications.
 * Avoids leaking customer phone numbers, full addresses, or sensitive personal data.
 */
export function formatBusinessOrderAlert(params: {
  orderReference: string;
  orderTime: string;
  itemSummary: string;
  amount: number;
  paymentStatus: string;
  fulfillmentType: 'delivery' | 'pickup';
  adminUrl: string;
}): string {
  return [
    `New Choco by Ammu order ${params.orderReference} (${params.orderTime})`,
    `Items: ${params.itemSummary}`,
    `Total: ₹${params.amount} | Payment: ${params.paymentStatus} | Method: ${params.fulfillmentType}`,
    `Review securely: ${params.adminUrl}`,
  ].join('\n');
}

export function formatBusinessSmsMessage(params: {
  orderReference: string;
  itemCount: number;
  amount: number;
}): string {
  return `New Choco by Ammu order: ${params.orderReference}. Packs: ${params.itemCount}. Total: ₹${params.amount}. View the secure admin portal for details.`;
}

/**
 * Official WhatsApp Business Cloud API guided conversational menu engine.
 * Connected strictly to live verified catalog & business configuration.
 */
export interface WhatsAppBotReply {
  reply: string;
  action: 'menu' | 'catalog' | 'prices' | 'gift_box' | 'track_prompt' | 'track_lookup' | 'bulk' | 'delivery' | 'handoff' | 'opt_out' | 'opt_in';
  trackOrderId?: string;
  trackLast4?: string;
  handoffRequested?: boolean;
  optedOut?: boolean;
}

export function buildWhatsAppBotReply(
  incomingText: string,
  ctx: {
    products: Pick<
      ChocolateProduct,
      'name' | 'packLabel' | 'customerPrice' | 'bulkRetailPrice' | 'bulkPriceUnspecified' | 'requiresClarification' | 'isActive' | 'publishState'
    >[];
    domain: string;
    phoneDisplay: string;
    bulkMinPacks?: number | null;
  }
): WhatsAppBotReply {
  const raw = incomingText.trim();
  const normalized = raw.toLowerCase();

  if (['stop', 'unsubscribe', 'optout', 'opt out'].includes(normalized)) {
    return {
      reply: `You have been opted out of automated Choco by Ammu WhatsApp updates. Reply START anytime or contact us directly at ${ctx.phoneDisplay}.`,
      action: 'opt_out',
      optedOut: true,
    };
  }

  const activeCatalog = ctx.products.filter(
    (p) => p.isActive && p.publishState === 'published'
  );

  const mainMenu = [
    'Welcome to Choco by Ammu!',
    '',
    '1. Explore Chocolates',
    '2. Check Prices',
    '3. Build a Gift Box',
    '4. Track My Order',
    '5. Bulk and Corporate Orders',
    '6. Delivery Enquiries',
    '7. Speak to a Person',
    '',
    'Reply with a number (1–7) or type HUMAN at any time to speak with our team.',
  ].join('\n');

  if (normalized === 'start') {
    return {
      reply: `Welcome back to Choco by Ammu updates!\n\n${mainMenu}`,
      action: 'opt_in',
    };
  }

  if (!raw || ['hi', 'hello', 'hey', 'menu'].includes(normalized)) {
    return { reply: mainMenu, action: 'menu' };
  }

  if (
    normalized === '7' ||
    normalized.includes('human') ||
    normalized.includes('person') ||
    normalized.includes('agent')
  ) {
    return {
      reply: `We have noted your request to speak directly with Choco by Ammu (${ctx.phoneDisplay}). A team member will reply shortly.`,
      action: 'handoff',
      handoffRequested: true,
    };
  }

  if (normalized === '1' || normalized.includes('explore') || normalized.includes('catalog')) {
    const lines = activeCatalog.map(
      (p) =>
        `• ${p.name} (${p.packLabel}) — ₹${p.customerPrice}${
          p.requiresClarification ? ' [Mix/flavour confirmed on enquiry]' : ''
        }`
    );
    return {
      reply: [
        'Handcrafted Chocolates by Choco by Ammu:',
        ...lines,
        '',
        `Browse full details at ${ctx.domain}/shop`,
        'Reply 2 for full Regular & Bulk prices, or 7 to speak to a person.',
      ].join('\n'),
      action: 'catalog',
    };
  }

  if (normalized === '2' || normalized.includes('price') || normalized.includes('rate')) {
    const lines = activeCatalog.map((p) => {
      const bulkPart =
        p.bulkRetailPrice && !p.bulkPriceUnspecified
          ? ` | Bulk: ₹${p.bulkRetailPrice}`
          : ' | Bulk: On enquiry';
      return `• ${p.name} (${p.packLabel}): ₹${p.customerPrice}${bulkPart}`;
    });
    return {
      reply: [
        'Choco by Ammu Verified Pack Pricing:',
        ...lines,
        '',
        ctx.bulkMinPacks
          ? `Bulk rates apply from ${ctx.bulkMinPacks} packs onwards.`
          : 'Minimum bulk quantity is confirmed upon enquiry.',
        'Reply 5 for bulk/corporate orders or 7 to speak to a person.',
      ].join('\n'),
      action: 'prices',
    };
  }

  if (normalized === '3' || normalized.includes('gift') || normalized.includes('box')) {
    return {
      reply: [
        'Build a Custom Gift Box & Bespoke Gift Card:',
        `Customize assortments, foil presentation, and a personalized gift message card at ${ctx.domain}/customize`,
        'For custom hampers, reply 7 to speak directly with our studio.',
      ].join('\n'),
      action: 'gift_box',
    };
  }

  if (normalized === '4' || normalized.startsWith('track')) {
    const match = raw.match(/(CBA-[A-Z0-9-]+)\s+(\d{4})/i);
    if (match) {
      return {
        reply: '',
        action: 'track_lookup',
        trackOrderId: match[1].toUpperCase(),
        trackLast4: match[2],
      };
    }

    return {
      reply: [
        'To protect your privacy, order tracking requires BOTH your Order ID and the last 4 digits of your phone number.',
        'Reply in this format:',
        'TRACK CBA-XXXXXX 1234',
        `Or track online at ${ctx.domain}/track`,
      ].join('\n'),
      action: 'track_prompt',
    };
  }

  if (normalized === '5' || normalized.includes('bulk') || normalized.includes('corporate')) {
    return {
      reply: [
        'Bulk, Event & Corporate Orders:',
        'Bulk pack pricing is available for Berry White/Dark (₹80/pack of 3), Dry Fruit (₹50/pack of 4), White Chocolate Strips (₹100/pack of 6), Plain Chocolate Lollipop (₹80/pack of 5), and 50-pc Coffee packs (₹600, mix confirmed on enquiry).',
        `Submit your event or retailer brief at ${ctx.domain}/bulk or reply 7 to speak with our team.`,
      ].join('\n'),
      action: 'bulk',
    };
  }

  if (normalized === '6' || normalized.includes('delivery') || normalized.includes('shipping')) {
    return {
      reply: [
        'Delivery & Pickup — Visakhapatnam, Andhra Pradesh:',
        'Delivery availability and local charges are confirmed directly with each order. Complimentary studio self-pickup is also available.',
        `Contact: ${ctx.phoneDisplay} — Reply 7 to confirm delivery for your pincode.`,
      ].join('\n'),
      action: 'delivery',
    };
  }

  return { reply: mainMenu, action: 'menu' };
}

export function parseProductsCsv(csvText: string): Partial<ChocolateProduct>[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (row: string): string[] => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"' && row[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const parsed: Partial<ChocolateProduct>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = cols[idx] ?? '';
    });

    if (!record.name && !record.sku) continue;

    const customerPrice = Number(record.customerprice || record.retail_price || 0);
    const bulkRaw = record.bulkretailprice || record.wholesale_price || '';
    const bulkRetailPrice = bulkRaw === '' ? null : Number(bulkRaw);
    const packSize = Number(record.packsize || record.pack_size || 1);
    const stockQuantity = Number(record.stockquantity || record.stock || 0);

    parsed.push({
      id: record.id || undefined,
      sku: record.sku || `CBA-IMP-${i}`,
      name: record.name || `Imported Item ${i}`,
      slug:
        record.slug ||
        (record.name || `item-${i}`)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      category: ([
        'berries',
        'nuts',
        'white',
        'lollipops',
        'coffee',
        'classic',
        'fruits',
        'gifts',
      ].includes(record.category)
        ? record.category
        : 'classic') as ChocolateProduct['category'],
      packSize: Number.isFinite(packSize) && packSize > 0 ? Math.floor(packSize) : 1,
      packLabel: record.packlabel || `Pack of ${Number.isFinite(packSize) && packSize > 0 ? Math.floor(packSize) : 1}`,
      shortDescription:
        record.shortdescription ||
        record.description ||
        'Owner-imported catalog item pending description verification.',
      detailedDescription: record.detaileddescription || record.shortdescription || '',
      customerPrice: Number.isFinite(customerPrice) && customerPrice >= 0 ? customerPrice : 0,
      bulkRetailPrice:
        bulkRetailPrice !== null && Number.isFinite(bulkRetailPrice) && bulkRetailPrice > 0
          ? bulkRetailPrice
          : null,
      netQuantity: record.netquantity || record.net_quantity || 'Pending verification',
      ingredientsSummary: record.ingredients || 'Pending owner verification',
      allergens: record.allergens
        ? record.allergens
            .split(';')
            .map((s) => s.trim())
            .filter(Boolean)
        : ['Pending verification'],
      stockQuantity: Number.isFinite(stockQuantity) && stockQuantity >= 0 ? stockQuantity : 0,
      publishState:
        record.publishstate === 'published'
          ? 'published'
          : record.publishstate === 'archived'
          ? 'archived'
          : 'draft',
    });
  }

  return parsed;
}

export function exportProductsToCsv(products: ChocolateProduct[]): string {
  const headers = [
    'id',
    'sku',
    'name',
    'slug',
    'category',
    'packSize',
    'packLabel',
    'customerPrice',
    'bulkRetailPrice',
    'netQuantity',
    'stockQuantity',
    'publishState',
    'shortDescription',
    'ingredients',
    'allergens',
  ];

  const escape = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };

  const rows = products.map((p) =>
    [
      p.id,
      p.sku,
      p.name,
      p.slug,
      p.category,
      p.packSize,
      p.packLabel,
      p.customerPrice,
      p.bulkRetailPrice ?? '',
      p.netQuantity,
      p.stockQuantity,
      p.publishState,
      p.shortDescription,
      p.ingredientsSummary,
      p.allergens.join('; '),
    ]
      .map(escape)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
