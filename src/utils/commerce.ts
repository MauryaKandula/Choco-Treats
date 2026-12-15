import {
  ChocolateProduct,
  GiftMessageCard,
  PricingTier,
  GiftCardTheme,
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
    message: 'Wishing you a year filled with warmth, joy, and sweet little luxuries in every moment.',
  },
  {
    occasion: 'Anniversary',
    message: 'Here is to another year of shared laughter, quiet evenings, and life’s sweetest indulgences.',
  },
  {
    occasion: 'Thank You',
    message: 'A small handcrafted token of gratitude for your kindness and support. Enjoy every bite!',
  },
  {
    occasion: 'Festive Occasion',
    message: 'May your celebrations shine bright with prosperity, warmth, and handcrafted sweetness.',
  },
  {
    occasion: 'Corporate Gifting',
    message: 'With warm appreciation for our partnership. Wishing you continued success and excellence.',
  },
];

export interface PricingCalculationResult {
  totalUnits: number;
  customerSubtotal: number;
  bulkSubtotal: number;
  activeSubtotal: number;
  savings: number;
  deliveryFee: number;
  grandTotal: number;
  effectiveTier: PricingTier;
}

export function calculateOrderTotals(
  items: { product: Pick<ChocolateProduct, 'customerPrice' | 'bulkRetailPrice'>; quantity: number }[],
  requestedTier: PricingTier,
  fulfillmentType: 'delivery' | 'pickup',
  config: {
    bulkThresholdPieces?: number;
    localDeliveryFee?: number;
    freeDeliveryThreshold?: number;
  } = {}
): PricingCalculationResult {
  const bulkThreshold = config.bulkThresholdPieces ?? 12;
  const localDeliveryFee = config.localDeliveryFee ?? 40;
  const freeDeliveryThreshold = config.freeDeliveryThreshold ?? 350;

  let totalUnits = 0;
  let customerSubtotal = 0;
  let bulkSubtotal = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    if (qty === 0) continue;
    totalUnits += qty;
    customerSubtotal += item.product.customerPrice * qty;
    bulkSubtotal += item.product.bulkRetailPrice * qty;
  }

  // Bulk pricing applies if explicitly selected AND (12+ items OR bulk inquiry tier)
  const effectiveTier: PricingTier =
    totalUnits >= bulkThreshold || requestedTier === 'bulk' ? requestedTier : 'customer';

  const activeSubtotal = effectiveTier === 'bulk' ? bulkSubtotal : customerSubtotal;
  const savings = Math.max(0, customerSubtotal - bulkSubtotal);
  const deliveryFee =
    fulfillmentType === 'pickup' || activeSubtotal === 0 || activeSubtotal >= freeDeliveryThreshold
      ? 0
      : localDeliveryFee;

  return {
    totalUnits,
    customerSubtotal,
    bulkSubtotal,
    activeSubtotal,
    savings,
    deliveryFee,
    grandTotal: activeSubtotal + deliveryFee,
    effectiveTier,
  };
}

export function validateIndianPhone(raw: string): { valid: boolean; normalized: string } {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return { valid: true, normalized: `+91${digits}` };
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return { valid: true, normalized: `+${digits}` };
  }
  return { valid: false, normalized: digits };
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
    `💌 *Bespoke Gift Message Card (${themeName}):*`,
    `   Occasion: ${card.occasion || 'Personal Gift'}`,
    card.recipientName.trim() ? `   To: ${card.recipientName.trim()}` : null,
    card.message.trim() ? `   Message: "${card.message.trim()}"` : null,
    card.senderName.trim() ? `   From: ${card.senderName.trim()}` : null,
  ].filter(Boolean);
  return parts.join('\n');
}

export function formatBusinessSmsMessage(params: {
  orderReference: string;
  itemCount: number;
  amount: number;
}): string {
  return `New Choco by Ammu order: ${params.orderReference}. Items: ${params.itemCount}. Total: ₹${params.amount}. View the secure order dashboard for details.`;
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

    const customerPrice = Number(record.customerprice || record.retail_price || 25);
    const bulkRetailPrice = Number(record.bulkretailprice || record.wholesale_price || 15);
    const stockQuantity = Number(record.stockquantity || record.stock || 50);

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
      category: (['classic', 'coffee', 'nuts', 'fruits', 'kunafa', 'gifts', 'experimental'].includes(
        record.category
      )
        ? record.category
        : 'classic') as ChocolateProduct['category'],
      shortDescription: record.shortdescription || record.description || 'Owner-imported catalog item pending description verification.',
      detailedDescription: record.detaileddescription || record.shortdescription || '',
      customerPrice: Number.isFinite(customerPrice) && customerPrice > 0 ? customerPrice : 25,
      bulkRetailPrice: Number.isFinite(bulkRetailPrice) && bulkRetailPrice > 0 ? bulkRetailPrice : 15,
      netQuantity: record.netquantity || record.net_quantity || 'Pending verification',
      ingredientsSummary: record.ingredients || 'Pending owner verification',
      allergens: record.allergens ? record.allergens.split(';').map((s) => s.trim()).filter(Boolean) : ['Pending verification'],
      stockQuantity: Number.isFinite(stockQuantity) && stockQuantity >= 0 ? stockQuantity : 0,
      publishState: record.publishstate === 'published' ? 'published' : 'draft',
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
    'customerPrice',
    'bulkRetailPrice',
    'netQuantity',
    'stockQuantity',
    'publishState',
    'shortDescription',
    'ingredients',
    'allergens',
  ];

  const escape = (val: string | number) => {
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
      p.customerPrice,
      p.bulkRetailPrice,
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
