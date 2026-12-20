import {
  CartItem,
  ChocolateProduct,
  CustomBoxOrder,
  GiftMessageCard,
} from '../types/index.ts';

export const MAX_WRAPPER_LENGTH = 80;
export const MAX_CUSTOM_NOTE_LENGTH = 240;
export const MAX_GIFT_OCCASION_LENGTH = 60;
export const MAX_GIFT_MESSAGE_LENGTH = 240;

export function sanitizeField(raw: string | undefined, maxLen: number): string {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isProductPurchasable(product: ChocolateProduct | undefined | null): boolean {
  if (!product) return false;
  return Boolean(
    product.isActive &&
      product.publishState === 'published' &&
      !product.isExperimental &&
      product.priceConfirmed &&
      !product.requiresClarification &&
      product.customerPrice > 0 &&
      product.stockQuantity > 0
  );
}

export function computeStartingPackPrice(products: ChocolateProduct[]): number | null {
  const prices = products
    .filter((p) => isProductPurchasable(p))
    .map((p) => p.customerPrice);
  if (prices.length === 0) return null;
  return Math.min(...prices);
}

export function buildStandardLineKey(productId: string): string {
  return `std::${productId}`;
}

export function buildVariantLineKey(
  productId: string,
  selectedWrapper?: string,
  customizationNotes?: string
): string {
  const wrapper = sanitizeField(selectedWrapper, MAX_WRAPPER_LENGTH);
  const note = sanitizeField(customizationNotes, MAX_CUSTOM_NOTE_LENGTH);
  if (!wrapper && !note) return buildStandardLineKey(productId);
  return `var::${productId}::${wrapper}::${note}`;
}

export function buildGiftLineKey(giftGroupId: string, productId: string): string {
  return `gift::${giftGroupId}::${productId}`;
}

export function normalizeCartItemKey(item: CartItem): string {
  if (item.cartItemKey) return item.cartItemKey;
  if (item.giftGroupId) return buildGiftLineKey(item.giftGroupId, item.product.id);
  return buildVariantLineKey(item.product.id, item.selectedWrapper, item.customizationNotes);
}

export function isOrdinaryLine(item: CartItem): boolean {
  const key = normalizeCartItemKey(item);
  if (item.lineKind === 'standard') return true;
  if (item.lineKind === 'custom_box' || item.lineKind === 'custom_variant') return false;
  if (item.giftGroupId) return false;
  return key === buildStandardLineKey(item.product.id) || (!item.selectedWrapper && !item.customizationNotes);
}

export function getCombinedSkuQuantity(cart: CartItem[], productId: string): number {
  return cart
    .filter((item) => item.product.id === productId)
    .reduce((sum, item) => sum + Math.max(0, Math.floor(item.quantity)), 0);
}

export function getOrdinaryProductQuantity(cart: CartItem[], productId: string): number {
  return cart
    .filter((item) => item.product.id === productId && isOrdinaryLine(item))
    .reduce((sum, item) => sum + Math.max(0, Math.floor(item.quantity)), 0);
}

export interface CartMutationResult {
  ok: boolean;
  cart: CartItem[];
  error?: string;
}

/**
 * Adds or increments the ordinary (non-gift, non-custom-wrapped) line for a product.
 * Enforces combined stock across all lines sharing the same SKU.
 */
export function addOrdinaryPackToCart(
  cart: CartItem[],
  product: ChocolateProduct,
  delta = 1
): CartMutationResult {
  const addQty = Math.floor(delta);
  if (addQty <= 0) return { ok: true, cart };

  if (!product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0) {
    return {
      ok: false,
      cart,
      error: `"${product.name}" is currently enquiry-only. Contact us on WhatsApp.`,
    };
  }
  if (!product.isActive || product.publishState !== 'published') {
    return { ok: false, cart, error: `"${product.name}" is currently unavailable.` };
  }
  if (product.stockQuantity <= 0) {
    return { ok: false, cart, error: `"${product.name}" is currently sold out.` };
  }

  const combinedQty = getCombinedSkuQuantity(cart, product.id);
  if (combinedQty + addQty > product.stockQuantity) {
    const remaining = Math.max(0, product.stockQuantity - combinedQty);
    return {
      ok: false,
      cart,
      error:
        remaining > 0
          ? `Only ${remaining} more pack${remaining === 1 ? '' : 's'} of ${product.name} available across your bag.`
          : `All ${product.stockQuantity} available pack${product.stockQuantity === 1 ? '' : 's'} of ${product.name} are already in your bag.`,
    };
  }

  const key = buildStandardLineKey(product.id);
  const existingIdx = cart.findIndex((item) => normalizeCartItemKey(item) === key);
  if (existingIdx >= 0) {
    const next = [...cart];
    next[existingIdx] = {
      ...next[existingIdx],
      cartItemKey: key,
      lineKind: 'standard',
      product,
      quantity: next[existingIdx].quantity + addQty,
      reconciliation: undefined,
    };
    return { ok: true, cart: next };
  }

  return {
    ok: true,
    cart: [
      ...cart,
      {
        cartItemKey: key,
        lineKind: 'standard',
        product,
        quantity: addQty,
      },
    ],
  };
}

/**
 * Sets quantity on ONLY the ordinary line for a product.
 * Leaves any custom gift boxes or custom-wrapped lines untouched.
 */
export function setOrdinaryPackQuantity(
  cart: CartItem[],
  product: ChocolateProduct,
  nextOrdinaryQty: number
): CartMutationResult {
  const desired = Math.floor(nextOrdinaryQty);
  const key = buildStandardLineKey(product.id);
  if (desired <= 0) {
    return {
      ok: true,
      cart: cart.filter((item) => normalizeCartItemKey(item) !== key),
    };
  }

  const otherLinesQty = cart
    .filter((item) => item.product.id === product.id && normalizeCartItemKey(item) !== key)
    .reduce((sum, item) => sum + item.quantity, 0);

  if (otherLinesQty + desired > product.stockQuantity) {
    const maxOrdinary = Math.max(0, product.stockQuantity - otherLinesQty);
    return {
      ok: false,
      cart,
      error: `Only ${maxOrdinary} pack${maxOrdinary === 1 ? '' : 's'} of ${product.name} can be added alongside other items in your bag.`,
    };
  }

  const existingIdx = cart.findIndex((item) => normalizeCartItemKey(item) === key);
  if (existingIdx >= 0) {
    const next = [...cart];
    next[existingIdx] = {
      ...next[existingIdx],
      cartItemKey: key,
      lineKind: 'standard',
      product,
      quantity: desired,
      reconciliation: undefined,
    };
    return { ok: true, cart: next };
  }

  return addOrdinaryPackToCart(cart, product, desired);
}

/**
 * Adds a custom-wrapped or annotated pack from Product Detail view as a distinct line.
 */
export function addVariantPackToCart(
  cart: CartItem[],
  product: ChocolateProduct,
  quantity = 1,
  selectedWrapper?: string,
  customizationNotes?: string
): CartMutationResult {
  const cleanWrapper = sanitizeField(selectedWrapper, MAX_WRAPPER_LENGTH) || undefined;
  const cleanNote = sanitizeField(customizationNotes, MAX_CUSTOM_NOTE_LENGTH) || undefined;

  if (!cleanWrapper && !cleanNote) {
    return addOrdinaryPackToCart(cart, product, quantity);
  }

  const addQty = Math.floor(quantity);
  if (addQty <= 0) return { ok: true, cart };

  if (!product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0) {
    return {
      ok: false,
      cart,
      error: `"${product.name}" is currently enquiry-only. Contact us on WhatsApp.`,
    };
  }
  if (!product.isActive || product.publishState !== 'published' || product.stockQuantity <= 0) {
    return { ok: false, cart, error: `"${product.name}" is currently unavailable.` };
  }

  const combinedQty = getCombinedSkuQuantity(cart, product.id);
  if (combinedQty + addQty > product.stockQuantity) {
    const remaining = Math.max(0, product.stockQuantity - combinedQty);
    return {
      ok: false,
      cart,
      error: `Only ${remaining} more pack${remaining === 1 ? '' : 's'} of ${product.name} available.`,
    };
  }

  const key = buildVariantLineKey(product.id, cleanWrapper, cleanNote);
  const existingIdx = cart.findIndex((item) => normalizeCartItemKey(item) === key);
  if (existingIdx >= 0) {
    const next = [...cart];
    next[existingIdx] = {
      ...next[existingIdx],
      cartItemKey: key,
      lineKind: 'custom_variant',
      product,
      quantity: next[existingIdx].quantity + addQty,
      selectedWrapper: cleanWrapper,
      customizationNotes: cleanNote,
      reconciliation: undefined,
    };
    return { ok: true, cart: next };
  }

  return {
    ok: true,
    cart: [
      ...cart,
      {
        cartItemKey: key,
        lineKind: 'custom_variant',
        product,
        quantity: addQty,
        selectedWrapper: cleanWrapper,
        customizationNotes: cleanNote,
      },
    ],
  };
}

export interface CustomBoxAddResult extends CartMutationResult {
  giftGroupId?: string;
  giftCard?: GiftMessageCard;
  addedPacks: number;
  addedPieces: number;
  addedTotal: number;
}

export function buildCustomBoxNote(order: CustomBoxOrder): string {
  const raw = [
    `Gift Box: ${sanitizeField(order.occasion, 45) || 'Personal Gift'}`,
    order.mouldPreference ? `Mould: ${sanitizeField(order.mouldPreference, 40)}` : null,
    order.customText?.trim() ? `Card: "${sanitizeField(order.customText, 55)}"` : null,
    order.desiredDate?.trim() ? `Date: ${sanitizeField(order.desiredDate, 20)}` : null,
    order.specialInstructions?.trim()
      ? `Note: ${sanitizeField(order.specialInstructions, 65)}`
      : null,
  ]
    .filter(Boolean)
    .join(' | ');
  return sanitizeField(raw, MAX_CUSTOM_NOTE_LENGTH);
}

/**
 * Single validated, atomic insertion for a Custom Gift Box.
 * Gives the gift box a unique stable giftGroupId so separate gifts and ordinary packs
 * remain strictly isolated and never double-insert.
 */
export function addCustomBoxAtomically(
  cart: CartItem[],
  products: ChocolateProduct[],
  boxOrder: CustomBoxOrder,
  existingGiftCard: GiftMessageCard,
  explicitGiftGroupId?: string
): CustomBoxAddResult {
  const selections = boxOrder.selectedPacks || boxOrder.selectedFlavors || {};
  const entries = Object.entries(selections).filter(([, qty]) => Math.floor(Number(qty)) > 0);

  if (entries.length === 0) {
    return {
      ok: false,
      cart,
      addedPacks: 0,
      addedPieces: 0,
      addedTotal: 0,
      error: 'Select at least one chocolate pack for your gift box.',
    };
  }

  const resolved: { product: ChocolateProduct; quantity: number }[] = [];
  for (const [productId, rawQty] of entries) {
    const qty = Math.floor(Number(rawQty));
    const product = products.find((p) => p.id === productId);
    if (!product || !product.isActive || product.publishState !== 'published') {
      return {
        ok: false,
        cart,
        addedPacks: 0,
        addedPieces: 0,
        addedTotal: 0,
        error: 'One of the selected packs is no longer available.',
      };
    }
    if (!product.priceConfirmed || product.requiresClarification || product.customerPrice <= 0) {
      return {
        ok: false,
        cart,
        addedPacks: 0,
        addedPieces: 0,
        addedTotal: 0,
        error: `"${product.name}" is enquiry-only and cannot be added directly to the bag.`,
      };
    }
    const existingForSku = getCombinedSkuQuantity(cart, product.id);
    if (existingForSku + qty > product.stockQuantity) {
      const remaining = Math.max(0, product.stockQuantity - existingForSku);
      return {
        ok: false,
        cart,
        addedPacks: 0,
        addedPieces: 0,
        addedTotal: 0,
        error: `Only ${remaining} more pack${remaining === 1 ? '' : 's'} of ${product.name} available in stock.`,
      };
    }
    resolved.push({ product, quantity: qty });
  }

  const giftGroupId =
    explicitGiftGroupId || `box-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const cleanWrapper = sanitizeField(boxOrder.wrapperStyle, MAX_WRAPPER_LENGTH) || undefined;
  const cleanOccasion = sanitizeField(boxOrder.occasion, MAX_GIFT_OCCASION_LENGTH) || 'Personal Gift';
  const cleanNote = buildCustomBoxNote(boxOrder);
  const giftGroupLabel = `${cleanOccasion} Gift Box`;

  const newLines: CartItem[] = resolved.map(({ product, quantity }) => ({
    cartItemKey: buildGiftLineKey(giftGroupId, product.id),
    lineKind: 'custom_box',
    giftGroupId,
    giftGroupLabel,
    product,
    quantity,
    selectedWrapper: cleanWrapper,
    customizationNotes: cleanNote,
  }));

  const addedPacks = resolved.reduce((sum, r) => sum + r.quantity, 0);
  const addedPieces = resolved.reduce((sum, r) => sum + r.quantity * (r.product.packSize || 1), 0);
  const addedTotal =
    resolved.reduce((sum, r) => sum + Math.round(r.product.customerPrice * 100) * r.quantity, 0) /
    100;

  const trimmedMsg = sanitizeField(boxOrder.customText, MAX_GIFT_MESSAGE_LENGTH);
  const nextGiftCard: GiftMessageCard = trimmedMsg
    ? {
        ...existingGiftCard,
        enabled: true,
        occasion: cleanOccasion,
        message: trimmedMsg,
      }
    : existingGiftCard;

  return {
    ok: true,
    cart: [...cart, ...newLines],
    giftGroupId,
    giftCard: nextGiftCard,
    addedPacks,
    addedPieces,
    addedTotal,
  };
}

/**
 * Updates quantity strictly by stable line key. Enforces combined stock across all lines.
 */
export function updateCartLineQuantity(
  cart: CartItem[],
  lineKey: string,
  nextQty: number,
  liveProducts?: ChocolateProduct[]
): CartMutationResult {
  const desired = Math.floor(nextQty);
  const idx = cart.findIndex((item) => normalizeCartItemKey(item) === lineKey);
  if (idx === -1) return { ok: true, cart };

  if (desired <= 0) {
    return {
      ok: true,
      cart: cart.filter((_, i) => i !== idx),
    };
  }

  const target = cart[idx];
  const catalogMatch = liveProducts?.find((p) => p.id === target.product.id) || target.product;
  const otherLinesQty = cart
    .filter((_, i) => i !== idx)
    .filter((item) => item.product.id === target.product.id)
    .reduce((sum, item) => sum + item.quantity, 0);

  if (otherLinesQty + desired > catalogMatch.stockQuantity) {
    const maxForLine = Math.max(0, catalogMatch.stockQuantity - otherLinesQty);
    return {
      ok: false,
      cart,
      error: `Only ${maxForLine} pack${maxForLine === 1 ? '' : 's'} of ${catalogMatch.name} available for this line.`,
    };
  }

  const next = [...cart];
  next[idx] = {
    ...target,
    cartItemKey: normalizeCartItemKey(target),
    product: catalogMatch,
    quantity: desired,
    reconciliation:
      target.reconciliation?.status === 'insufficient_stock' ? undefined : target.reconciliation,
  };
  return { ok: true, cart: next };
}

export function removeCartLine(cart: CartItem[], lineKey: string): CartItem[] {
  return cart.filter((item) => normalizeCartItemKey(item) !== lineKey);
}

export function removeGiftGroup(cart: CartItem[], giftGroupId: string): CartItem[] {
  return cart.filter((item) => item.giftGroupId !== giftGroupId);
}

export interface BagReconciliationResult {
  cart: CartItem[];
  requiresReview: boolean;
  notices: string[];
  hasBlockingIssues: boolean;
}

/**
 * Reconciles a stored/existing bag against the current live catalogue.
 * Never revives unavailable products from static defaults or borrows another SKU's image.
 * Preserves recoverable selections and flags price/availability changes for review.
 */
export function reconcileCartWithCatalog(
  rawCart: CartItem[],
  liveProducts: ChocolateProduct[]
): BagReconciliationResult {
  const notices: string[] = [];
  let requiresReview = false;
  let hasBlockingIssues = false;

  // Track combined requested quantity per SKU to detect combined stock conflicts
  const combinedRequestedBySku = new Map<string, number>();
  for (const item of rawCart) {
    if (!item?.product?.id) continue;
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    combinedRequestedBySku.set(
      item.product.id,
      (combinedRequestedBySku.get(item.product.id) || 0) + qty
    );
  }

  const reconciled: CartItem[] = [];
  for (const rawItem of rawCart) {
    if (!rawItem || !rawItem.product || typeof rawItem.product.id !== 'string') {
      continue;
    }

    const normalizedKey = normalizeCartItemKey(rawItem);
    const qty = Math.max(1, Math.floor(Number(rawItem.quantity) || 1));
    const liveMatch = liveProducts.find((p) => p.id === rawItem.product.id);

    if (
      !liveMatch ||
      !liveMatch.isActive ||
      liveMatch.publishState !== 'published' ||
      !liveMatch.priceConfirmed ||
      liveMatch.requiresClarification ||
      liveMatch.customerPrice <= 0
    ) {
      requiresReview = true;
      hasBlockingIssues = true;
      const reason =
        liveMatch && (!liveMatch.priceConfirmed || liveMatch.requiresClarification)
          ? `"${liveMatch.name}" is enquiry-only and cannot be ordered online.`
          : `"${rawItem.product.name}" is no longer available in the current menu.`;
      notices.push(reason);
      reconciled.push({
        ...rawItem,
        cartItemKey: normalizedKey,
        quantity: qty,
        // Never borrow another SKU's photo; keep matched product if liveMatch exists or stored snapshot
        product: liveMatch || rawItem.product,
        reconciliation: {
          status: 'unavailable',
          message: reason,
        },
      });
      continue;
    }

    if (liveMatch.stockQuantity <= 0) {
      requiresReview = true;
      hasBlockingIssues = true;
      const reason = `"${liveMatch.name}" is currently sold out.`;
      notices.push(reason);
      reconciled.push({
        ...rawItem,
        cartItemKey: normalizedKey,
        quantity: qty,
        product: liveMatch,
        reconciliation: {
          status: 'sold_out',
          availableStock: 0,
          message: reason,
        },
      });
      continue;
    }

    const totalForSku = combinedRequestedBySku.get(liveMatch.id) || qty;
    if (totalForSku > liveMatch.stockQuantity) {
      requiresReview = true;
      hasBlockingIssues = true;
      const reason = `Only ${liveMatch.stockQuantity} pack${liveMatch.stockQuantity === 1 ? '' : 's'} of "${liveMatch.name}" available (bag has ${totalForSku}).`;
      notices.push(reason);
      reconciled.push({
        ...rawItem,
        cartItemKey: normalizedKey,
        quantity: qty,
        product: liveMatch,
        reconciliation: {
          status: 'insufficient_stock',
          availableStock: liveMatch.stockQuantity,
          message: reason,
        },
      });
      continue;
    }

    if (
      typeof rawItem.product.customerPrice === 'number' &&
      rawItem.product.customerPrice > 0 &&
      rawItem.product.customerPrice !== liveMatch.customerPrice
    ) {
      requiresReview = true;
      const reason = `"${liveMatch.name}" updated from ₹${rawItem.product.customerPrice} to ₹${liveMatch.customerPrice} per pack.`;
      notices.push(reason);
      reconciled.push({
        ...rawItem,
        cartItemKey: normalizedKey,
        quantity: qty,
        product: liveMatch,
        reconciliation: {
          status: 'price_changed',
          previousPrice: rawItem.product.customerPrice,
          message: reason,
        },
      });
      continue;
    }

    reconciled.push({
      ...rawItem,
      cartItemKey: normalizedKey,
      quantity: qty,
      product: liveMatch,
      reconciliation: undefined,
    });
  }

  return {
    cart: reconciled,
    requiresReview,
    notices: Array.from(new Set(notices)),
    hasBlockingIssues,
  };
}

export function acknowledgeBagPriceChanges(cart: CartItem[]): CartItem[] {
  return cart.map((item) =>
    item.reconciliation?.status === 'price_changed'
      ? { ...item, reconciliation: undefined }
      : item
  );
}
