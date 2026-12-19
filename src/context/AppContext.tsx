import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ChocolateProduct,
  CartItem,
  BusinessConfig,
  ActiveTab,
  CustomBoxOrder,
  PricingTier,
  TrackedOrder,
  GiftMessageCard,
  LegalPolicySlug,
  CertificateRecord,
} from '../types/index.ts';
import {
  DEFAULT_BUSINESS_CONFIG,
  INITIAL_PRODUCTS,
  INITIAL_CERTIFICATES,
  PRODUCT_IMAGES,
} from '../data/chocolates.ts';
import { calculateOrderTotals } from '../utils/commerce.ts';

const DEFAULT_GIFT_CARD: GiftMessageCard = {
  enabled: false,
  occasion: 'Birthday Celebration',
  recipientName: '',
  senderName: '',
  message: '',
  theme: 'ivory-linen',
};

const LEGAL_SLUGS: LegalPolicySlug[] = [
  'terms',
  'privacy',
  'shipping',
  'refunds',
  'cancellation',
  'food-safety',
  'grievance',
  'cookies',
  'ip',
];

function parseRouteFromPath(pathname: string): {
  tab: ActiveTab;
  legalSlug?: LegalPolicySlug;
  productSlug?: string;
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/index.html') return { tab: 'home' };
  if (clean === '/shop' || clean === '/collections' || clean === '/search') return { tab: 'shop' };
  if (clean.startsWith('/product/')) {
    return { tab: 'shop', productSlug: decodeURIComponent(clean.replace('/product/', '')) };
  }
  if (
    clean === '/customize' ||
    clean === '/custom-box' ||
    clean === '/custom-boxes' ||
    clean === '/gifting'
  ) {
    return { tab: 'customize' };
  }
  if (
    clean === '/bulk' ||
    clean === '/bulk-orders' ||
    clean === '/corporate-gifting' ||
    clean === '/wholesale'
  ) {
    return { tab: 'bulk' };
  }
  if (clean === '/track' || clean === '/track-order' || clean === '/order-tracking') {
    return { tab: 'track' };
  }
  if (clean === '/story' || clean === '/our-story' || clean === '/about') {
    return { tab: 'story' };
  }
  if (clean === '/certifications' || clean === '/food-safety') return { tab: 'certifications' };
  if (clean === '/contact' || clean === '/faq') return { tab: 'contact' };
  if (clean === '/admin') return { tab: 'admin' };
  if (clean === '/privacy-policy') return { tab: 'legal', legalSlug: 'privacy' };
  if (clean === '/terms') return { tab: 'legal', legalSlug: 'terms' };
  if (clean === '/shipping-policy') return { tab: 'legal', legalSlug: 'shipping' };
  if (clean === '/refund-policy') return { tab: 'legal', legalSlug: 'refunds' };
  if (clean.startsWith('/legal/')) {
    const slug = clean.replace('/legal/', '') as LegalPolicySlug;
    if (LEGAL_SLUGS.includes(slug)) {
      return { tab: 'legal', legalSlug: slug };
    }
  }
  return { tab: 'not-found' };
}

function tabToPath(tab: ActiveTab, legalSlug?: LegalPolicySlug): string {
  switch (tab) {
    case 'home':
      return '/';
    case 'shop':
      return '/shop';
    case 'customize':
      return '/custom-box';
    case 'bulk':
      return '/bulk-orders';
    case 'track':
      return '/track-order';
    case 'story':
      return '/about';
    case 'certifications':
      return '/certifications';
    case 'contact':
      return '/contact';
    case 'admin':
      return '/admin';
    case 'legal':
      return `/legal/${legalSlug || 'terms'}`;
    default:
      return '/';
  }
}

const ROUTE_TITLES: Record<ActiveTab, string> = {
  home: 'Choco by Ammu — Handcrafted Artisan Chocolates | Visakhapatnam',
  shop: 'Shop Artisan Chocolates — Choco by Ammu',
  customize: 'Custom Gift Box Builder — Choco by Ammu',
  bulk: 'Bulk & Corporate Gifting — Choco by Ammu',
  track: 'Track Your Order — Choco by Ammu',
  story: 'Our Story & Craftsmanship — Choco by Ammu',
  certifications: 'Certifications & Food Safety — Choco by Ammu',
  contact: 'Contact & FAQ — Choco by Ammu',
  legal: 'Legal Policies & Grievance Redressal — Choco by Ammu',
  admin: 'Admin & Operations Portal — Choco by Ammu',
  'not-found': 'Page Not Found — Choco by Ammu',
};

const ROUTE_DESCRIPTIONS: Record<ActiveTab, string> = {
  home: 'Small-batch handcrafted artisan chocolates by Choco by Ammu in Visakhapatnam. Verified pack pricing for Berry, Dry Fruit, White Strips, Lollipop, and Coffee chocolates.',
  shop: 'Browse handcrafted Choco by Ammu chocolate packs with transparent regular and bulk pricing in Visakhapatnam.',
  customize: 'Assemble custom artisan chocolate gift boxes paired with complimentary bespoke printed gift message cards.',
  bulk: 'Event favours, festive boxes, and corporate bulk chocolate orders in Visakhapatnam by Choco by Ammu.',
  track: 'Verify and track your Choco by Ammu order status and manage email delivery updates.',
  story: 'Discover how Choco by Ammu tempers and hand-packs small-batch chocolates in Visakhapatnam.',
  certifications: 'Verified food safety, business registrations, and transparency standards at Choco by Ammu.',
  contact: 'Contact Choco by Ammu in Visakhapatnam on +91 8977927589 or WhatsApp, or browse answers to common questions.',
  legal: 'Terms, DPDP privacy policy, Visakhapatnam delivery, refund, cancellation, food safety, and grievance policies.',
  admin: 'Restricted staff and store owner operations portal.',
  'not-found': 'The requested page could not be found on Choco by Ammu.',
};

interface SubmitOrderPayload {
  customerName: string;
  phone: string;
  customerEmail?: string;
  fulfillmentType: 'delivery' | 'pickup';
  locality: string;
  pincode?: string;
  address?: string;
  landmark?: string;
  deliverySlot?: string;
  policyAccepted?: boolean;
  requiredDate: string;
  wrapperPreference: string;
  paymentMethod:
    | 'whatsapp_confirm'
    | 'upi_on_delivery'
    | 'cash_on_pickup'
    | 'pay_on_delivery'
    | 'razorpay_online'
    | 'razorpay';
  notes?: string;
  giftCard?: GiftMessageCard;
  idempotencyKey: string;
}

interface SubmitOrderResult {
  order: TrackedOrder;
  notificationsQueued: number;
}

export interface RecentPlacedOrderRef {
  orderId: string;
  phoneLast4: string;
  trackingToken?: string;
}

interface AppContextType {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  activeLegalPolicy: LegalPolicySlug;
  openLegalPolicy: (slug: LegalPolicySlug) => void;
  products: ChocolateProduct[];
  certificates: CertificateRecord[];
  refreshServerData: () => Promise<void>;
  cart: CartItem[];
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (
    product: ChocolateProduct,
    quantity?: number,
    selectedWrapper?: string,
    notes?: string
  ) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  getProductQuantity: (productId: string) => number;
  cartCount: number;
  cartPiecesCount: number;
  cartSubtotal: number;
  cartBulkSubtotal: number;
  cartSavings: number;
  activeCartTotal: number;
  pricingTier: PricingTier;
  setPricingTier: (tier: PricingTier) => void;
  cartPulseKey: number;
  hasUnconfirmedPrices: boolean;
  // Bespoke Gift Message Card state inside Cart Drawer
  giftCard: GiftMessageCard;
  setGiftCard: React.Dispatch<React.SetStateAction<GiftMessageCard>>;
  resetGiftCard: () => void;
  // Wishlist / Saved state
  wishlistIds: string[];
  wishlistProducts: ChocolateProduct[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  clearWishlist: () => void;
  isWishlistOpen: boolean;
  openWishlist: () => void;
  closeWishlist: () => void;
  // Verified Order Tracking & Checkout Submission
  recentOrderRef: RecentPlacedOrderRef | null;
  setRecentOrderRef: (ref: RecentPlacedOrderRef | null) => void;
  submitCheckoutOrder: (payload: SubmitOrderPayload) => Promise<SubmitOrderResult>;
  // Business Config & Modals
  businessConfig: BusinessConfig;
  updateBusinessConfig: (updates: Partial<BusinessConfig>) => void;
  selectedProductForModal: ChocolateProduct | null;
  setSelectedProductForModal: (product: ChocolateProduct | null) => void;
  activePolicyModal: 'delivery' | 'storage' | 'cancellation' | 'privacy' | null;
  setActivePolicyModal: (modal: 'delivery' | 'storage' | 'cancellation' | 'privacy' | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  addCustomBoxToCart: (order: CustomBoxOrder) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'chocobyammu_cart_v2';
const GIFT_CARD_STORAGE_KEY = 'chocobyammu_gift_card_v2';
const WISHLIST_STORAGE_KEY = 'chocobyammu_wishlist_v2';
const TIER_STORAGE_KEY = 'chocobyammu_pricing_tier_v2';
const RECENT_ORDER_SESSION_KEY = 'chocobyammu_recent_order_ref_v2';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialRoute =
    typeof window !== 'undefined'
      ? parseRouteFromPath(window.location.pathname)
      : { tab: 'home' as ActiveTab };

  const [activeTab, setActiveTabState] = useState<ActiveTab>(initialRoute.tab);
  const [activeLegalPolicy, setActiveLegalPolicy] = useState<LegalPolicySlug>(
    initialRoute.legalSlug || 'terms'
  );
  const [products, setProducts] = useState<ChocolateProduct[]>(INITIAL_PRODUCTS);
  const [certificates, setCertificates] = useState<CertificateRecord[]>(INITIAL_CERTIFICATES);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [selectedProductForModal, setSelectedProductForModalState] =
    useState<ChocolateProduct | null>(() => {
      if (initialRoute.productSlug) {
        return INITIAL_PRODUCTS.find((p) => p.slug === initialRoute.productSlug) || null;
      }
      return null;
    });

  const setSelectedProductForModal = useCallback(
    (product: ChocolateProduct | null) => {
      setSelectedProductForModalState(product);
      if (typeof window !== 'undefined') {
        if (product) {
          const targetPath = `/product/${encodeURIComponent(product.slug)}`;
          if (window.location.pathname !== targetPath) {
            window.history.pushState({ tab: activeTab, productSlug: product.slug }, '', targetPath);
          }
        } else if (window.location.pathname.startsWith('/product/')) {
          const backPath = tabToPath(activeTab, activeTab === 'legal' ? activeLegalPolicy : undefined);
          window.history.pushState({ tab: activeTab }, '', backPath);
        }
      }
    },
    [activeTab, activeLegalPolicy]
  );

  const [activePolicyModal, setActivePolicyModal] = useState<
    'delivery' | 'storage' | 'cancellation' | 'privacy' | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const [businessConfig, setBusinessConfig] = useState<BusinessConfig>(DEFAULT_BUSINESS_CONFIG);

  const [recentOrderRef, setRecentOrderRefState] = useState<RecentPlacedOrderRef | null>(() => {
    try {
      const saved = sessionStorage.getItem(RECENT_ORDER_SESSION_KEY);
      return saved ? (JSON.parse(saved) as RecentPlacedOrderRef) : null;
    } catch {
      return null;
    }
  });

  const setRecentOrderRef = useCallback((ref: RecentPlacedOrderRef | null) => {
    setRecentOrderRefState(ref);
    try {
      if (ref) {
        sessionStorage.setItem(RECENT_ORDER_SESSION_KEY, JSON.stringify(ref));
      } else {
        sessionStorage.removeItem(RECENT_ORDER_SESSION_KEY);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  const setActiveTab = useCallback(
    (tab: ActiveTab) => {
      setActiveTabState(tab);
      setSelectedProductForModalState(null);
      if (typeof window !== 'undefined') {
        const nextPath = tabToPath(tab, tab === 'legal' ? activeLegalPolicy : undefined);
        if (window.location.pathname !== nextPath) {
          window.history.pushState({ tab }, '', nextPath);
        }
      }
    },
    [activeLegalPolicy]
  );

  const openLegalPolicy = useCallback((slug: LegalPolicySlug) => {
    setActiveLegalPolicy(slug);
    setActiveTabState('legal');
    setSelectedProductForModalState(null);
    if (typeof window !== 'undefined') {
      const nextPath = `/legal/${slug}`;
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ tab: 'legal', slug }, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const prod = selectedProductForModal;
    const title = prod
      ? `${prod.name} (${prod.packLabel}) — Choco by Ammu`
      : ROUTE_TITLES[activeTab] || ROUTE_TITLES.home;
    const description = prod
      ? `${prod.shortDescription} Price ₹${prod.customerPrice} (${prod.packLabel}) in Visakhapatnam.`
      : ROUTE_DESCRIPTIONS[activeTab] || ROUTE_DESCRIPTIONS.home;

    document.title = title;

    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (metaDesc) metaDesc.content = description;

    let metaRobots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!metaRobots) {
      metaRobots = document.createElement('meta');
      metaRobots.name = 'robots';
      document.head.appendChild(metaRobots);
    }
    metaRobots.content = activeTab === 'admin' ? 'noindex, nofollow' : 'index, follow';

    const pathPart = prod
      ? `/product/${encodeURIComponent(prod.slug)}`
      : tabToPath(activeTab, activeTab === 'legal' ? activeLegalPolicy : undefined);
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      canonical.href = `https://chocobyammu.com${pathPart}`;
    }

    // Dynamic Product + Offer + BreadcrumbList JSON-LD for active product pages
    const scriptId = 'dynamic-product-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (prod) {
      const schemaEl = (existingScript || document.createElement('script')) as HTMLScriptElement;
      schemaEl.id = scriptId;
      schemaEl.type = 'application/ld+json';
      schemaEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Product',
            name: `${prod.name} (${prod.packLabel})`,
            sku: prod.sku,
            description: prod.shortDescription,
            image: `https://chocobyammu.com${prod.image}`,
            brand: { '@type': 'Brand', name: 'Choco by Ammu' },
            offers: {
              '@type': 'Offer',
              url: `https://chocobyammu.com/product/${encodeURIComponent(prod.slug)}`,
              priceCurrency: 'INR',
              price: String(prod.customerPrice),
              availability:
                prod.stockQuantity > 0 && !prod.requiresClarification
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/LimitedAvailability',
            },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://chocobyammu.com/' },
              { '@type': 'ListItem', position: 2, name: 'Shop', item: 'https://chocobyammu.com/shop' },
              {
                '@type': 'ListItem',
                position: 3,
                name: prod.name,
                item: `https://chocobyammu.com/product/${encodeURIComponent(prod.slug)}`,
              },
            ],
          },
        ],
      });
      if (!existingScript) document.head.appendChild(schemaEl);
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [activeTab, activeLegalPolicy, selectedProductForModal]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromPath(window.location.pathname);
      setActiveTabState(parsed.tab);
      if (parsed.legalSlug) setActiveLegalPolicy(parsed.legalSlug);
      if (parsed.productSlug) {
        const match = products.find((p) => p.slug === parsed.productSlug) || null;
        setSelectedProductForModalState(match);
      } else {
        setSelectedProductForModalState(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [products]);

  const refreshServerData = useCallback(async () => {
    try {
      const [cfgRes, prodRes, certRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/products'),
        fetch('/api/certificates'),
      ]);
      if (cfgRes.ok) {
        const data = await cfgRes.json();
        if (data?.config) {
          setBusinessConfig((prev) => ({
            ...prev,
            ...data.config,
            featureFlags: {
              ...prev.featureFlags,
              ...(data.config.featureFlags || {}),
            },
          }));
        }
      }
      if (prodRes.ok) {
        const data = await prodRes.json();
        if (Array.isArray(data?.products) && data.products.length > 0) {
          setProducts((prev) =>
            data.products.map((srv: ChocolateProduct & { imageKey?: string }) => {
              const localMatch =
                prev.find((p) => p.id === srv.id) ||
                INITIAL_PRODUCTS.find((p) => p.id === srv.id);
              const fallbackImg =
                (srv.imageKey &&
                  PRODUCT_IMAGES[srv.imageKey as keyof typeof PRODUCT_IMAGES]) ||
                localMatch?.image ||
                INITIAL_PRODUCTS[0].image;
              return {
                ...(localMatch || INITIAL_PRODUCTS[0]),
                ...srv,
                image: fallbackImg,
                galleryImages: localMatch?.galleryImages || [fallbackImg],
              };
            })
          );
        }
      }
      if (certRes.ok) {
        const data = await certRes.json();
        if (Array.isArray(data?.certificates)) {
          setCertificates(data.certificates);
        }
      }
    } catch {
      // Offline / static preview fallback: retain bundled verified catalog
    }
  }, []);

  useEffect(() => {
    refreshServerData();
  }, [refreshServerData]);

  // Cart state persisted to localStorage (only valid active catalog products)
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (!saved) return [];
      const parsed: CartItem[] = JSON.parse(saved);
      return parsed
        .map((item) => {
          const catalogMatch = INITIAL_PRODUCTS.find((p) => p.id === item.product.id);
          return catalogMatch ? { ...item, product: catalogMatch } : null;
        })
        .filter((x): x is CartItem => x !== null);
    } catch {
      return [];
    }
  });

  const [giftCard, setGiftCard] = useState<GiftMessageCard>(() => {
    try {
      const saved = localStorage.getItem(GIFT_CARD_STORAGE_KEY);
      return saved ? { ...DEFAULT_GIFT_CARD, ...JSON.parse(saved) } : DEFAULT_GIFT_CARD;
    } catch {
      return DEFAULT_GIFT_CARD;
    }
  });

  const resetGiftCard = () => setGiftCard(DEFAULT_GIFT_CARD);

  const [pricingTier, setPricingTier] = useState<PricingTier>(() => {
    try {
      const saved = localStorage.getItem(TIER_STORAGE_KEY);
      return saved === 'bulk' ? 'bulk' : 'customer';
    } catch {
      return 'customer';
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(GIFT_CARD_STORAGE_KEY, JSON.stringify(giftCard));
    } catch {
      // ignore
    }
  }, [giftCard]);

  useEffect(() => {
    try {
      localStorage.setItem(TIER_STORAGE_KEY, pricingTier);
    } catch {
      // ignore
    }
  }, [pricingTier]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartPiecesCount = cart.reduce(
    (sum, item) => sum + item.quantity * (item.product.packSize || 1),
    0
  );

  const submitCheckoutOrder = async (payload: SubmitOrderPayload): Promise<SubmitOrderResult> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        pricingTier,
        items: cart.map((item) => ({
          productId: item.product.id,
          name: item.product.name,
          quantity: item.quantity,
          selectedWrapper: item.selectedWrapper,
          customizationNotes: item.customizationNotes,
        })),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Could not place order. Please review your details.');
    }

    const persisted: TrackedOrder = data.order;
    if (!persisted?.orderId || !persisted.trackingToken || !Array.isArray(persisted.items)) {
      throw new Error('Order not verified. Retry to check the same order.');
    }
    setRecentOrderRef({
      orderId: persisted.orderId,
      phoneLast4: persisted.phoneLast4 || '',
      trackingToken: persisted.trackingToken,
    });
    refreshServerData();
    return {
      order: persisted,
      notificationsQueued: Number(data.notificationsQueued || 0),
    };
  };

  const toggleWishlist = (productId: string) => {
    const targetProduct = products.find((p) => p.id === productId);
    const exists = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    if (targetProduct) {
      showToast(
        exists
          ? `Removed ${targetProduct.name} from Saved`
          : `Saved ${targetProduct.name}`
      );
    }
  };

  const isInWishlist = (productId: string) => wishlistIds.includes(productId);

  const clearWishlist = () => {
    setWishlistIds([]);
    showToast('Cleared saved chocolates');
  };

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const getProductQuantity = (productId: string): number => {
    return cart
      .filter((item) => item.product.id === productId)
      .reduce((sum, item) => sum + item.quantity, 0);
  };

  const addToCart = (
    product: ChocolateProduct,
    quantity = 1,
    selectedWrapper?: string,
    notes?: string
  ) => {
    if (!product.priceConfirmed || product.requiresClarification) {
      showToast(`"${product.name}" is currently enquiry-only. Contact us on WhatsApp.`);
      return;
    }
    const itemKey = `${product.id}::${selectedWrapper || ''}::${notes || ''}`;
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          (item.cartItemKey ||
            `${item.product.id}::${item.selectedWrapper || ''}::${item.customizationNotes || ''}`) ===
          itemKey
      );
      if (existingIndex > -1) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + quantity,
        };
        return next;
      }
      return [
        ...prev,
        { cartItemKey: itemKey, product, quantity, selectedWrapper, customizationNotes: notes },
      ];
    });
    setCartPulseKey((k) => k + 1);
    showToast(`Added ${quantity} × ${product.name} (${product.packLabel})`);
  };

  const updateQuantity = (productIdOrKey: string, quantity: number) => {
    setCartPulseKey((k) => k + 1);
    if (quantity <= 0) {
      removeFromCart(productIdOrKey);
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.cartItemKey === productIdOrKey || item.product.id === productIdOrKey
      );
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], quantity };
      return next;
    });
  };

  const removeFromCart = (productIdOrKey: string) => {
    setCartPulseKey((k) => k + 1);
    setCart((prev) =>
      prev.filter(
        (item) => item.cartItemKey !== productIdOrKey && item.product.id !== productIdOrKey
      )
    );
  };

  const clearCart = () => setCart([]);

  // Custom Gift Box builder adds selected verified packs to bag and pre-fills bespoke gift card
  const addCustomBoxToCart = (boxOrder: CustomBoxOrder) => {
    const selections = boxOrder.selectedPacks || boxOrder.selectedFlavors || {};
    for (const [productId, quantity] of Object.entries(selections)) {
      const prod = products.find((p) => p.id === productId);
      if (prod && prod.priceConfirmed && !prod.requiresClarification && quantity > 0) {
        addToCart(
          prod,
          quantity,
          boxOrder.wrapperStyle,
          `Gift Box (${boxOrder.occasion})${boxOrder.desiredDate ? ` · Date: ${boxOrder.desiredDate}` : ''}`
        );
      }
    }

    if (boxOrder.customText && boxOrder.customText.trim()) {
      setGiftCard((prev) => ({
        ...prev,
        enabled: true,
        occasion: boxOrder.occasion || prev.occasion,
        message: boxOrder.customText.trim(),
      }));
    }

    setIsCartOpen(true);
  };

  const updateBusinessConfig = (updates: Partial<BusinessConfig>) => {
    setBusinessConfig((prev) => ({ ...prev, ...updates }));
  };

  const totals = calculateOrderTotals(cart, pricingTier, 'pickup', {
    bulkMinPacks: businessConfig.bulkMinPacks,
    localDeliveryFee: businessConfig.localDeliveryFee,
    freeDeliveryThreshold: businessConfig.freeDeliveryThreshold,
  });

  const hasUnconfirmedPrices =
    !businessConfig.showConfirmedPrices ||
    cart.some((item) => !item.product.priceConfirmed || item.product.requiresClarification);

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        activeLegalPolicy,
        openLegalPolicy,
        products,
        certificates,
        refreshServerData,
        cart,
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        getProductQuantity,
        cartCount,
        cartPiecesCount,
        cartSubtotal: totals.customerSubtotal,
        cartBulkSubtotal: totals.bulkSubtotal,
        cartSavings: totals.savings,
        activeCartTotal: totals.activeSubtotal,
        pricingTier,
        setPricingTier,
        cartPulseKey,
        hasUnconfirmedPrices,
        giftCard,
        setGiftCard,
        resetGiftCard,
        wishlistIds,
        wishlistProducts,
        toggleWishlist,
        isInWishlist,
        clearWishlist,
        isWishlistOpen,
        openWishlist: () => setIsWishlistOpen(true),
        closeWishlist: () => setIsWishlistOpen(false),
        recentOrderRef,
        setRecentOrderRef,
        submitCheckoutOrder,
        businessConfig,
        updateBusinessConfig,
        selectedProductForModal,
        setSelectedProductForModal,
        activePolicyModal,
        setActivePolicyModal,
        toastMessage,
        showToast,
        addCustomBoxToCart,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
