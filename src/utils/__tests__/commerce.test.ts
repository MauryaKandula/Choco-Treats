import { describe, expect, it } from 'vitest';
import {
  calculateOrderTotals,
  exportProductsToCsv,
  formatBusinessSmsMessage,
  formatGiftCardSummary,
  parseProductsCsv,
  validateIndianPhone,
  validateVisakhapatnamPincode,
} from '../commerce.ts';
import { DEFAULT_BUSINESS_CONFIG, INITIAL_PRODUCT_SEEDS } from '../../data/catalogSeed.ts';
import { ChocolateProduct } from '../../types/index.ts';

describe('Choco by Ammu — Authoritative Pricing & Tier Matrix', () => {
  it('verifies all 7 pricing tiers match exact retail and bulk specifications', () => {
    const byId = new Map(INITIAL_PRODUCT_SEEDS.map((p) => [p.id, p]));

    expect(byId.get('classic-milk')?.customerPrice).toBe(15);
    expect(byId.get('classic-milk')?.bulkRetailPrice).toBe(12);

    expect(byId.get('coffee-chocolate')?.customerPrice).toBe(15);
    expect(byId.get('coffee-chocolate')?.bulkRetailPrice).toBe(12);
    expect(byId.get('coffee-crunch')?.customerPrice).toBe(15);
    expect(byId.get('coffee-crunch')?.bulkRetailPrice).toBe(12);

    expect(byId.get('badam-chocolate')?.customerPrice).toBe(20);
    expect(byId.get('badam-chocolate')?.bulkRetailPrice).toBe(15);
    expect(byId.get('pista-chocolate')?.customerPrice).toBe(20);
    expect(byId.get('pista-chocolate')?.bulkRetailPrice).toBe(15);
    expect(byId.get('cashew-chocolate')?.customerPrice).toBe(20);
    expect(byId.get('cashew-chocolate')?.bulkRetailPrice).toBe(15);

    expect(byId.get('raspberry-chocolate')?.customerPrice).toBe(25);
    expect(byId.get('raspberry-chocolate')?.bulkRetailPrice).toBe(20);
    expect(byId.get('blueberry-chocolate')?.customerPrice).toBe(25);
    expect(byId.get('blueberry-chocolate')?.bulkRetailPrice).toBe(20);

    expect(byId.get('kunafa-classic')?.customerPrice).toBe(30);
    expect(byId.get('kunafa-classic')?.bulkRetailPrice).toBe(25);
    expect(byId.get('blueberry-kunafa')?.customerPrice).toBe(30);
    expect(byId.get('blueberry-kunafa')?.bulkRetailPrice).toBe(25);
    expect(byId.get('raspberry-kunafa')?.customerPrice).toBe(30);
    expect(byId.get('raspberry-kunafa')?.bulkRetailPrice).toBe(25);

    expect(byId.get('custom-mould-recipe-pack')?.customerPrice).toBe(100);
    expect(byId.get('custom-mould-recipe-pack')?.bulkRetailPrice).toBe(80);

    expect(byId.get('artisan-gift-box')?.customerPrice).toBe(240);
    expect(byId.get('artisan-gift-box')?.bulkRetailPrice).toBe(180);
  });

  it('calculates customer subtotal, local delivery fee, and bulk savings accurately', () => {
    const coffee = INITIAL_PRODUCT_SEEDS.find((p) => p.id === 'coffee-chocolate')!;
    const badam = INITIAL_PRODUCT_SEEDS.find((p) => p.id === 'badam-chocolate')!;
    const kunafa = INITIAL_PRODUCT_SEEDS.find((p) => p.id === 'kunafa-classic')!;

    const result = calculateOrderTotals(
      [
        { product: coffee, quantity: 5 },
        { product: badam, quantity: 5 },
        { product: kunafa, quantity: 2 },
      ],
      'customer',
      'delivery',
      {
        bulkThresholdPieces: 12,
        localDeliveryFee: 40,
        freeDeliveryThreshold: 350,
      }
    );

    expect(result.totalUnits).toBe(12);
    expect(result.customerSubtotal).toBe(235);
    expect(result.bulkSubtotal).toBe(185);
    expect(result.activeSubtotal).toBe(235);
    expect(result.savings).toBe(50);
    expect(result.deliveryFee).toBe(40);
    expect(result.grandTotal).toBe(275);
    expect(result.effectiveTier).toBe('customer');
  });

  it('waives delivery fee on pickup or orders at/above free delivery threshold', () => {
    const box = INITIAL_PRODUCT_SEEDS.find((p) => p.id === 'artisan-gift-box')!;

    const pickupOrder = calculateOrderTotals(
      [{ product: box, quantity: 1 }],
      'customer',
      'pickup',
      { localDeliveryFee: 40, freeDeliveryThreshold: 350 }
    );
    expect(pickupOrder.deliveryFee).toBe(0);
    expect(pickupOrder.grandTotal).toBe(240);

    const freeDeliveryOrder = calculateOrderTotals(
      [{ product: box, quantity: 2 }],
      'customer',
      'delivery',
      { localDeliveryFee: 40, freeDeliveryThreshold: 350 }
    );
    expect(freeDeliveryOrder.activeSubtotal).toBe(480);
    expect(freeDeliveryOrder.deliveryFee).toBe(0);
    expect(freeDeliveryOrder.grandTotal).toBe(480);
  });

  it('applies bulk pricing when bulk tier is requested', () => {
    const box = INITIAL_PRODUCT_SEEDS.find((p) => p.id === 'artisan-gift-box')!;
    const result = calculateOrderTotals(
      [{ product: box, quantity: 2 }],
      'bulk',
      'delivery',
      { localDeliveryFee: 40, freeDeliveryThreshold: 350 }
    );

    expect(result.effectiveTier).toBe('bulk');
    expect(result.activeSubtotal).toBe(360);
    expect(result.savings).toBe(120);
    expect(result.deliveryFee).toBe(0);
    expect(result.grandTotal).toBe(360);
  });
});

describe('Indian Contact & Visakhapatnam Pincode Validation', () => {
  it('validates and normalizes 10-digit and +91 Indian mobile numbers', () => {
    expect(validateIndianPhone('8121216789')).toEqual({
      valid: true,
      normalized: '+918121216789',
    });
    expect(validateIndianPhone('+91 81212 16789')).toEqual({
      valid: true,
      normalized: '+918121216789',
    });
    expect(validateIndianPhone('1234567890').valid).toBe(false);
    expect(validateIndianPhone('81212').valid).toBe(false);
  });

  it('checks Visakhapatnam serviceable pincodes properly', () => {
    expect(
      validateVisakhapatnamPincode('530001', DEFAULT_BUSINESS_CONFIG.serviceablePincodes)
    ).toEqual({ validFormat: true, serviceable: true });

    expect(
      validateVisakhapatnamPincode('500001', DEFAULT_BUSINESS_CONFIG.serviceablePincodes)
    ).toEqual({ validFormat: true, serviceable: false });

    expect(
      validateVisakhapatnamPincode('5300', DEFAULT_BUSINESS_CONFIG.serviceablePincodes)
    ).toEqual({ validFormat: false, serviceable: false });
  });
});

describe('Bespoke Gift Message Card & Business SMS Formatting', () => {
  it('returns null when gift card is disabled and formats full stationery summary when enabled', () => {
    expect(
      formatGiftCardSummary({
        enabled: false,
        theme: 'ivory-linen',
        occasion: 'Birthday',
        recipientName: 'Priya',
        senderName: 'Amanya',
        message: 'Happy Birthday!',
      })
    ).toBeNull();

    const formatted = formatGiftCardSummary({
      enabled: true,
      theme: 'cocoa-gold',
      occasion: 'Anniversary',
      recipientName: 'Ananya',
      senderName: 'Karthik',
      message: 'Sweetest memories together.',
    });

    expect(formatted).toContain('Deep Cocoa & Gold Foil');
    expect(formatted).toContain('Occasion: Anniversary');
    expect(formatted).toContain('To: Ananya');
    expect(formatted).toContain('Message: "Sweetest memories together."');
    expect(formatted).toContain('From: Karthik');
  });

  it('formats the privacy-minimized Business SMS template for +918121216789', () => {
    const sms = formatBusinessSmsMessage({
      orderReference: 'CBA-2026-1042',
      itemCount: 12,
      amount: 275,
    });

    expect(sms).toBe(
      'New Choco by Ammu order: CBA-2026-1042. Items: 12. Total: ₹275. View the secure order dashboard for details.'
    );
  });
});

describe('Google Drive Catalog CSV Export & Import Round-Trip', () => {
  it('exports and re-parses catalog records safely including commas in descriptions', () => {
    const sampleProducts: ChocolateProduct[] = INITIAL_PRODUCT_SEEDS.slice(0, 2).map((seed) => ({
      ...seed,
      image: '/placeholder.jpg',
      galleryImages: ['/placeholder.jpg'],
    }));

    const csv = exportProductsToCsv(sampleProducts);
    const parsed = parseProductsCsv(csv);

    expect(parsed).toHaveLength(2);
    expect(parsed[0].sku).toBe('CBA-MLK-001');
    expect(parsed[0].customerPrice).toBe(15);
    expect(parsed[0].bulkRetailPrice).toBe(12);
    expect(parsed[0].publishState).toBe('published');
    expect(parsed[1].sku).toBe('CBA-COF-002');
    expect(parsed[1].allergens).toContain('Contains Caffeine');
  });
});

describe('Authentic Google Drive Asset Integration & Inquiry-Only Guards', () => {
  it('maps Coffee Chocolate to both authentic tray packing and foil wrap images', () => {
    const coffee = INITIAL_PRODUCT_SEEDS.find((p) => p.id === 'coffee-chocolate');
    expect(coffee?.imageKey).toBe('coffeeChocolatePacking');
    expect(coffee?.galleryKeys).toEqual(['coffeeChocolatePacking', 'coffeeChocolates']);
  });

  it('includes the 4 newly added authentic Drive products as inquiry-only with zero fabricated prices or stock', () => {
    const newIds = [
      'dry-fruits-chocolate',
      'berry-dark-chocolate',
      'berry-white-chocolate',
      'white-chocolate-strips',
    ];
    for (const id of newIds) {
      const item = INITIAL_PRODUCT_SEEDS.find((p) => p.id === id);
      expect(item).toBeDefined();
      expect(item?.priceConfirmed).toBe(false);
      expect(item?.customerPrice).toBe(0);
      expect(item?.bulkRetailPrice).toBe(0);
      expect(item?.stockQuantity).toBe(0);
    }

    // Verify all product IDs and slugs across the full catalog are unique
    const ids = INITIAL_PRODUCT_SEEDS.map((p) => p.id);
    const slugs = INITIAL_PRODUCT_SEEDS.map((p) => p.slug);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
