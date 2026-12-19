import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppBotReply,
  calculateOrderTotals,
  exportProductsToCsv,
  isValidOrderTransition,
  parseProductsCsv,
} from '../commerce.ts';
import { DEFAULT_BUSINESS_CONFIG, INITIAL_PRODUCT_SEEDS } from '../../data/catalogSeed.ts';
import { ChocolateProduct } from '../../types/index.ts';

function toProduct(id: string): ChocolateProduct {
  const seed = INITIAL_PRODUCT_SEEDS.find((p) => p.id === id);
  if (!seed) throw new Error(`Seed ${id} not found`);
  return {
    ...seed,
    image: `/assets/${seed.id}.webp`,
    galleryImages: [`/assets/${seed.id}.webp`],
  };
}

describe('Verified Pack-Based Commerce Pricing', () => {
  it('computes exact regular pack prices without fabricating an auto-12 discount', () => {
    const berryWhite = toProduct('berry-white-chocolate'); // Pack of 3, ₹100 / ₹80 bulk
    const dryFruit = toProduct('dry-fruits-chocolate'); // Pack of 4, ₹60 / ₹50 bulk
    const strips = toProduct('white-chocolate-strips'); // Pack of 6, ₹120 / ₹100 bulk
    const lollipop = toProduct('plain-chocolate-lollipop'); // Pack of 5, ₹100 / ₹80 bulk
    const coffee10 = toProduct('coffee-chocolate'); // Pack of 10, ₹150 / bulk null

    const totals = calculateOrderTotals(
      [
        { product: berryWhite, quantity: 2 }, // 200
        { product: dryFruit, quantity: 3 }, // 180
        { product: strips, quantity: 1 }, // 120
        { product: lollipop, quantity: 2 }, // 200
        { product: coffee10, quantity: 1 }, // 150
      ],
      'customer',
      'pickup',
      { bulkMinPacks: null }
    );

    expect(totals.totalPacks).toBe(9);
    expect(totals.totalPieces).toBe(2 * 3 + 3 * 4 + 1 * 6 + 2 * 5 + 1 * 10);
    expect(totals.customerSubtotal).toBe(850);
    expect(totals.activeSubtotal).toBe(850);
    expect(totals.grandTotal).toBe(850);
    expect(totals.effectiveTier).toBe('customer');
    expect(totals.savings).toBe(0);
  });

  it('applies verified bulk pack prices when bulkMinPacks is configured and falls back to regular when bulk is unspecified', () => {
    const berryDark = toProduct('berry-dark-chocolate'); // ₹100 / ₹80
    const coffee10 = toProduct('coffee-chocolate'); // ₹150 / null (unspecified)

    const totals = calculateOrderTotals(
      [
        { product: berryDark, quantity: 5 }, // 5*80 = 400 (regular 500)
        { product: coffee10, quantity: 2 }, // 2*150 = 300 (regular 300)
      ],
      'bulk',
      'pickup',
      { bulkMinPacks: 5 }
    );

    expect(totals.effectiveTier).toBe('bulk');
    expect(totals.customerSubtotal).toBe(800);
    expect(totals.activeSubtotal).toBe(700);
    expect(totals.savings).toBe(100);
  });

  it('respects configurable local delivery fees without inventing charges when unset', () => {
    const berryWhite = toProduct('berry-white-chocolate');
    const unconfigured = calculateOrderTotals(
      [{ product: berryWhite, quantity: 3 }],
      'customer',
      'delivery',
      { ...DEFAULT_BUSINESS_CONFIG, localDeliveryFee: null }
    );
    expect(unconfigured.deliveryFee).toBe(0);
    expect(unconfigured.deliveryFeeConfirmed).toBe(false);

    const configuredBelowThreshold = calculateOrderTotals(
      [{ product: berryWhite, quantity: 3 }],
      'customer',
      'delivery',
      { localDeliveryFee: 40, freeDeliveryThreshold: 500 }
    );
    expect(configuredBelowThreshold.deliveryFee).toBe(40);
    expect(configuredBelowThreshold.deliveryFeeConfirmed).toBe(true);

    const configuredAboveThreshold = calculateOrderTotals(
      [{ product: berryWhite, quantity: 5 }],
      'customer',
      'delivery',
      { localDeliveryFee: 40, freeDeliveryThreshold: 500 }
    );
    expect(configuredAboveThreshold.deliveryFee).toBe(0);
    expect(configuredAboveThreshold.deliveryFeeConfirmed).toBe(true);
  });
});

describe('Order Stage Transitions & RBAC Rules', () => {
  it('enforces valid progression and blocks manager-prohibited cancellations and refunds', () => {
    expect(isValidOrderTransition('Pending', 'Confirmed', 'manager').allowed).toBe(true);
    expect(isValidOrderTransition('Pending', 'Delivered', 'owner').allowed).toBe(false);
    expect(isValidOrderTransition('Confirmed', 'Cancelled', 'manager').allowed).toBe(false);
    expect(isValidOrderTransition('Confirmed', 'Cancelled', 'owner').allowed).toBe(true);
    expect(isValidOrderTransition('Delivered', 'Refunded', 'manager').allowed).toBe(false);
    expect(isValidOrderTransition('Delivered', 'Refunded', 'owner').allowed).toBe(true);
  });
});

describe('WhatsApp Guided Bot Engine', () => {
  it('lists verified studio pack prices on menu selection 1 and supports STOP opt-out', () => {
    const catalog = INITIAL_PRODUCT_SEEDS.map((s) => ({
      ...s,
      image: '',
    }));
    const menuReply = buildWhatsAppBotReply('1', {
      products: catalog,
      domain: DEFAULT_BUSINESS_CONFIG.domain,
      phoneDisplay: DEFAULT_BUSINESS_CONFIG.businessPhone,
      bulkMinPacks: DEFAULT_BUSINESS_CONFIG.bulkMinPacks,
    });
    expect(menuReply.action).toBe('catalog');
    expect(menuReply.reply).toContain('Berry White Chocolate');
    expect(menuReply.reply).toContain('₹100');
    expect(menuReply.reply).toContain('Dry Fruit Chocolate');
    expect(menuReply.reply).toContain('₹60');

    const stopReply = buildWhatsAppBotReply('STOP', {
      products: catalog,
      domain: DEFAULT_BUSINESS_CONFIG.domain,
      phoneDisplay: DEFAULT_BUSINESS_CONFIG.businessPhone,
      bulkMinPacks: DEFAULT_BUSINESS_CONFIG.bulkMinPacks,
    });
    expect(stopReply.action).toBe('opt_out');
    expect(stopReply.optedOut).toBe(true);
  });
});

describe('CSV Catalog Export & Import Roundtrip', () => {
  it('exports and re-parses verified pack catalog cleanly', () => {
    const products = INITIAL_PRODUCT_SEEDS.slice(0, 3).map((s) => ({ ...s, image: '' }));
    const csv = exportProductsToCsv(products);
    const parsed = parseProductsCsv(csv);
    expect(parsed.length).toBe(3);
    expect(parsed[0].name).toBe('Berry White Chocolate');
    expect(parsed[0].customerPrice).toBe(100);
    expect(parsed[0].bulkRetailPrice).toBe(80);
  });
});
