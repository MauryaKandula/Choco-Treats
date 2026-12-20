import { describe, it, expect } from 'vitest';
import { INITIAL_PRODUCTS } from '../../data/chocolates.ts';
import {
  addCustomBoxAtomically,
  addOrdinaryPackToCart,
  addVariantPackToCart,
  acknowledgeBagPriceChanges,
  computeStartingPackPrice,
  getCombinedSkuQuantity,
  getOrdinaryProductQuantity,
  reconcileCartWithCatalog,
  removeGiftGroup,
  setOrdinaryPackQuantity,
  updateCartLineQuantity,
} from '../cartState.ts';
import { calculateOrderTotals } from '../commerce.ts';
import { CartItem, CustomBoxOrder, GiftMessageCard } from '../../types/index.ts';

const EMPTY_GIFT_CARD: GiftMessageCard = {
  enabled: false,
  occasion: 'Birthday Celebration',
  recipientName: '',
  senderName: '',
  message: '',
  theme: 'ivory-linen',
};

describe('Choco by Ammu Bag State & Pricing Regression Guards', () => {
  const berryWhite = INITIAL_PRODUCTS.find((p) => p.id === 'berry-white-chocolate')!;
  const dryFruits = INITIAL_PRODUCTS.find((p) => p.id === 'dry-fruits-chocolate')!;
  const coffee50 = INITIAL_PRODUCTS.find((p) => p.id === 'coffee-50-pack')!;

  it('preserves all 7 verified Choco by Ammu product prices, pack sizes, bulk rates, and 50-pc coffee restriction', () => {
    const expected: Record<
      string,
      { packSize: number; regular: number; bulk: number | null; enquiryOnly?: boolean }
    > = {
      'dry-fruits-chocolate': { packSize: 4, regular: 60, bulk: 50 },
      'berry-white-chocolate': { packSize: 3, regular: 100, bulk: 80 },
      'berry-dark-chocolate': { packSize: 3, regular: 100, bulk: 80 },
      'plain-chocolate-lollipop': { packSize: 5, regular: 100, bulk: 80 },
      'white-chocolate-strips': { packSize: 6, regular: 120, bulk: 100 },
      'coffee-chocolate': { packSize: 10, regular: 150, bulk: null },
      'coffee-50-pack': { packSize: 50, regular: 700, bulk: 600, enquiryOnly: true },
    };

    for (const [id, spec] of Object.entries(expected)) {
      const prod = INITIAL_PRODUCTS.find((p) => p.id === id);
      expect(prod, `Missing SKU ${id}`).toBeDefined();
      expect(prod!.packSize).toBe(spec.packSize);
      expect(prod!.customerPrice).toBe(spec.regular);
      expect(prod!.bulkRetailPrice).toBe(spec.bulk);
      if (spec.enquiryOnly) {
        expect(prod!.requiresClarification).toBe(true);
        expect(prod!.priceConfirmed).toBe(false);
      } else {
        expect(prod!.priceConfirmed).toBe(true);
      }
    }
  });

  it('calculates exact ₹160 pack subtotal for 1× Berry White (₹100, 3 pcs) + 1× Dry Fruits (₹60, 4 pcs) = 7 pieces', () => {
    let cart: CartItem[] = [];
    const r1 = addOrdinaryPackToCart(cart, berryWhite, 1);
    expect(r1.ok).toBe(true);
    cart = r1.cart;

    const r2 = addOrdinaryPackToCart(cart, dryFruits, 1);
    expect(r2.ok).toBe(true);
    cart = r2.cart;

    expect(cart).toHaveLength(2);
    const totals = calculateOrderTotals(cart, 'customer', 'pickup', {
      bulkMinPacks: null,
      localDeliveryFee: null,
      freeDeliveryThreshold: null,
    });

    expect(totals.totalPacks).toBe(2);
    expect(totals.totalPieces).toBe(7);
    expect(totals.activeSubtotal).toBe(160);
    expect(totals.deliveryFee).toBe(0);
    expect(totals.grandTotal).toBe(160);
    expect(totals.effectiveTier).toBe('customer');
  });

  it('keeps ordinary card stepper isolated from custom gift boxes and variant lines', () => {
    let cart: CartItem[] = [];
    const r1 = addOrdinaryPackToCart(cart, berryWhite, 1);
    cart = r1.cart;

    const boxOrder: CustomBoxOrder = {
      boxSize: 6,
      selectedPacks: { [berryWhite.id]: 1, [dryFruits.id]: 1 },
      selectedFlavors: { [berryWhite.id]: 1, [dryFruits.id]: 1 },
      wrapperStyle: 'Gold Foil',
      mouldPreference: 'Assorted Hearts',
      occasion: 'Birthday Celebration',
      customText: 'Happy Birthday!',
      desiredDate: '',
      specialInstructions: '',
    };

    const boxResult = addCustomBoxAtomically(
      cart,
      INITIAL_PRODUCTS,
      boxOrder,
      EMPTY_GIFT_CARD,
      'box-birthday-1'
    );
    expect(boxResult.ok).toBe(true);
    expect(boxResult.addedPacks).toBe(2);
    expect(boxResult.addedTotal).toBe(160);
    expect(boxResult.giftCard?.enabled).toBe(true);
    expect(boxResult.giftCard?.message).toBe('Happy Birthday!');
    cart = boxResult.cart;

    // Ordinary line has 1 berryWhite; combined SKU across ordinary + custom box has 2
    expect(getOrdinaryProductQuantity(cart, berryWhite.id)).toBe(1);
    expect(getCombinedSkuQuantity(cart, berryWhite.id)).toBe(2);

    // Updating ordinary pack qty via shop card stepper to 3 must NOT touch the gift box line
    const stepUp = setOrdinaryPackQuantity(cart, berryWhite, 3);
    expect(stepUp.ok).toBe(true);
    cart = stepUp.cart;
    expect(getOrdinaryProductQuantity(cart, berryWhite.id)).toBe(3);
    expect(getCombinedSkuQuantity(cart, berryWhite.id)).toBe(4);

    // Removing ordinary pack (setting to 0) must keep the custom gift box intact
    const stepZero = setOrdinaryPackQuantity(cart, berryWhite, 0);
    expect(stepZero.ok).toBe(true);
    cart = stepZero.cart;
    expect(getOrdinaryProductQuantity(cart, berryWhite.id)).toBe(0);
    expect(getCombinedSkuQuantity(cart, berryWhite.id)).toBe(1);
    expect(cart.filter((i) => i.giftGroupId === 'box-birthday-1')).toHaveLength(2);
  });

  it('adds two separate custom gift boxes atomically with isolated group IDs and supports group removal', () => {
    const baseBox: CustomBoxOrder = {
      boxSize: 4,
      selectedPacks: { [dryFruits.id]: 1 },
      selectedFlavors: { [dryFruits.id]: 1 },
      wrapperStyle: 'Matte Black Sleeve',
      mouldPreference: 'Classic Squares',
      occasion: 'Thank You',
      customText: '',
      desiredDate: '',
      specialInstructions: '',
    };

    const first = addCustomBoxAtomically([], INITIAL_PRODUCTS, baseBox, EMPTY_GIFT_CARD, 'gift-1');
    expect(first.ok).toBe(true);
    const second = addCustomBoxAtomically(
      first.cart,
      INITIAL_PRODUCTS,
      { ...baseBox, occasion: 'Anniversary' },
      EMPTY_GIFT_CARD,
      'gift-2'
    );
    expect(second.ok).toBe(true);
    expect(second.cart).toHaveLength(2);
    expect(getCombinedSkuQuantity(second.cart, dryFruits.id)).toBe(2);

    const afterRemove = removeGiftGroup(second.cart, 'gift-1');
    expect(afterRemove).toHaveLength(1);
    expect(afterRemove[0].giftGroupId).toBe('gift-2');
  });

  it('enforces combined stock limit across ordinary, variant, and custom box lines for the same SKU', () => {
    const scarceProduct = { ...berryWhite, stockQuantity: 3 };
    const scarceCatalog = INITIAL_PRODUCTS.map((p) => (p.id === berryWhite.id ? scarceProduct : p));

    let cart = addOrdinaryPackToCart([], scarceProduct, 1).cart;
    const variantRes = addVariantPackToCart(cart, scarceProduct, 1, 'Rose Gold Ribbon');
    expect(variantRes.ok).toBe(true);
    cart = variantRes.cart;

    // 2 already in bag; trying to add 2 more via custom box must fail atomically without modifying cart
    const boxFail = addCustomBoxAtomically(
      cart,
      scarceCatalog,
      {
        boxSize: 6,
        selectedPacks: { [scarceProduct.id]: 2 },
        selectedFlavors: { [scarceProduct.id]: 2 },
        wrapperStyle: 'Gold Foil',
        mouldPreference: 'Assorted',
        occasion: 'Gift',
        customText: '',
        desiredDate: '',
        specialInstructions: '',
      },
      EMPTY_GIFT_CARD
    );
    expect(boxFail.ok).toBe(false);
    expect(boxFail.cart).toHaveLength(2);

    // Increasing variant line by 2 (total 3+1=4 > stock 3) must fail
    const variantKey = cart[1].cartItemKey!;
    const lineFail = updateCartLineQuantity(cart, variantKey, 3, scarceCatalog);
    expect(lineFail.ok).toBe(false);

    // Increasing variant line to 2 (total 1+2=3 === stock 3) must succeed
    const lineOk = updateCartLineQuantity(cart, variantKey, 2, scarceCatalog);
    expect(lineOk.ok).toBe(true);
    expect(getCombinedSkuQuantity(lineOk.cart, scarceProduct.id)).toBe(3);
  });

  it('reconciles persisted bags against live catalog without reviving removed SKUs or borrowing photos', () => {
    const staleCart: CartItem[] = [
      {
        cartItemKey: `std::${berryWhite.id}`,
        lineKind: 'standard',
        product: { ...berryWhite, customerPrice: 90 }, // stale price
        quantity: 2,
      },
      {
        cartItemKey: `std::${dryFruits.id}`,
        lineKind: 'standard',
        product: dryFruits,
        quantity: 1,
      },
      {
        cartItemKey: 'std::deleted-sku',
        lineKind: 'standard',
        product: { ...berryWhite, id: 'deleted-sku', name: 'Retired Pack', image: '/assets/old.jpg' },
        quantity: 1,
      },
    ];

    const liveCatalog = INITIAL_PRODUCTS.map((p) =>
      p.id === dryFruits.id ? { ...p, stockQuantity: 0 } : p
    );

    const reconciled = reconcileCartWithCatalog(staleCart, liveCatalog);
    expect(reconciled.requiresReview).toBe(true);
    expect(reconciled.hasBlockingIssues).toBe(true);

    const priceLine = reconciled.cart.find((c) => c.product.id === berryWhite.id)!;
    expect(priceLine.reconciliation?.status).toBe('price_changed');
    expect(priceLine.product.customerPrice).toBe(berryWhite.customerPrice);

    const soldOutLine = reconciled.cart.find((c) => c.product.id === dryFruits.id)!;
    expect(soldOutLine.reconciliation?.status).toBe('sold_out');

    const retiredLine = reconciled.cart.find((c) => c.product.id === 'deleted-sku')!;
    expect(retiredLine.reconciliation?.status).toBe('unavailable');
    expect(retiredLine.product.image).toBe('/assets/old.jpg');

    const acked = acknowledgeBagPriceChanges(reconciled.cart);
    expect(acked.find((c) => c.product.id === berryWhite.id)?.reconciliation).toBeUndefined();
    expect(acked.find((c) => c.product.id === dryFruits.id)?.reconciliation?.status).toBe('sold_out');
  });

  it('rejects unconfirmed / enquiry-only SKUs from direct bag insertion', () => {
    if (!coffee50) return;
    const res = addOrdinaryPackToCart([], coffee50, 1);
    expect(res.ok).toBe(false);
    expect(res.cart).toHaveLength(0);
  });

  it('computes starting pack price strictly from active, purchasable products', () => {
    const initialMin = computeStartingPackPrice(INITIAL_PRODUCTS);
    expect(initialMin).toBe(60);

    const soldOutDryFruits = INITIAL_PRODUCTS.map((p) =>
      p.id === 'dry-fruits-chocolate' ? { ...p, stockQuantity: 0 } : p
    );
    const expectedNextMin = Math.min(
      ...soldOutDryFruits
        .filter(
          (p) =>
            p.isActive &&
            p.publishState === 'published' &&
            !p.isExperimental &&
            p.priceConfirmed &&
            !p.requiresClarification &&
            p.customerPrice > 0 &&
            p.stockQuantity > 0
        )
        .map((p) => p.customerPrice)
    );
    expect(computeStartingPackPrice(soldOutDryFruits)).toBe(expectedNextMin);
    expect(computeStartingPackPrice([])).toBeNull();
  });

  it('never applies unconfigured bulk thresholds and activates bulk tier only when configured threshold is met', () => {
    const bulkCart: CartItem[] = [
      {
        cartItemKey: `std::${berryWhite.id}`,
        lineKind: 'standard',
        product: berryWhite,
        quantity: 12,
      },
    ];

    const unconfigured = calculateOrderTotals(bulkCart, 'bulk', 'pickup', {
      bulkMinPacks: null,
      localDeliveryFee: null,
      freeDeliveryThreshold: null,
    });
    expect(unconfigured.effectiveTier).toBe('customer');
    expect(unconfigured.bulkEligible).toBe(false);
    expect(unconfigured.grandTotal).toBe(berryWhite.customerPrice * 12);

    const configured = calculateOrderTotals(bulkCart, 'bulk', 'pickup', {
      bulkMinPacks: 10,
      localDeliveryFee: null,
      freeDeliveryThreshold: null,
    });
    expect(configured.effectiveTier).toBe('bulk');
    expect(configured.bulkEligible).toBe(true);
    expect(configured.grandTotal).toBe((berryWhite.bulkRetailPrice || berryWhite.customerPrice) * 12);
    expect(configured.savings).toBeGreaterThan(0);
  });
});
