import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  ChocolateProduct,
  CartItem,
  BusinessConfig,
  ActiveTab,
  CustomBoxOrder,
  PricingTier,
  TrackedOrder,
  OrderStatusStage,
  OrderEmailNotification,
  GiftMessageCard,
  LegalPolicySlug,
  CertificateRecord,
} from '../types/index.ts';
import {
  DEFAULT_BUSINESS_CONFIG,
  INITIAL_PRODUCTS,
  INITIAL_CERTIFICATES,
  giftBoxImg,
} from '../data/chocolates.ts';
import { calculateOrderTotals } from '../utils/commerce.ts';

const STAGE_ORDER: OrderStatusStage[] = ['Placed', 'Tempering', 'Packaging', 'Out for Delivery'];

const STAGE_NOTES: Record<OrderStatusStage, string> = {
  'Pending Confirmation': 'Order received and awaiting kitchen confirmation from Amanya.',
  Placed:
    'Order confirmed! Queued for our next small-batch kitchen tempering run with fresh ingredients.',
  Confirmed: 'Batch slot confirmed. Preparing roasted nuts, cocoa butter, and foil wraps.',
  Tempering:
    'Amanya is currently hand-tempering your chocolate batch at 31.5°C for a silky sheen and crisp snap.',
  Packaging:
    'Chocolates have set in their moulds and are being hand-wrapped in metallic foil with occasion ribbons & gift cards.',
  'Ready for Pickup': 'Your chocolates are packed and ready for collection at our Visakhapatnam studio.',
  'Out for Delivery':
    'Packed in an insulated cool-pouch and out for local delivery in Visakhapatnam.',
  Delivered: 'Delivered! Thank you for choosing Choco by Ammu.',
  Cancelled: 'Order cancelled.',
};

const DEFAULT_GIFT_CARD: GiftMessageCard = {
  enabled: false,
  occasion: 'Birthday Celebration',
  recipientName: '',
  senderName: '',
  message: '',
  theme: 'ivory-linen',
};

const INITIAL_MOCK_ORDERS: TrackedOrder[] = [
  {
    orderId: 'CBA-1024',
    customerName: 'Ananya Rao',
    phone: '+919848••••45',
    fulfillmentType: 'delivery',
    locality: 'MVP Colony (530017)',
    pincode: '530017',
    createdAt: 'Today, 10:15 AM',
    requiredDate: 'Today Evening',
    pricingTier: 'bulk',
    subtotal: 252,
    deliveryFee: 40,
    grandTotal: 292,
    savings: 58,
    wrapperPreference: 'Antique Bronze Foil',
    paymentMethod: 'whatsapp_confirm',
    paymentStatus: 'pending',
    notes: 'Extra espresso aroma on the Coffee Crunch pieces',
    giftCard: {
      enabled: true,
      occasion: 'Birthday Celebration',
      recipientName: 'Meghana',
      senderName: 'Ananya',
      message: 'Wishing you a year filled with warmth, joy, and sweet little luxuries!',
      theme: 'cocoa-gold',
    },
    currentStage: 'Tempering',
    batchNote: STAGE_NOTES['Tempering'],
    items: [
      { name: 'Coffee Crunch', quantity: 6, unitPrice: 12 },
      { name: 'Kunafa Chocolate (Classic Pistachio)', quantity: 4, unitPrice: 25 },
      { name: 'Raspberry Chocolate', quantity: 4, unitPrice: 20 },
    ],
  },
  {
    orderId: 'CBA-2048',
    customerName: 'Vikram Aditya',
    phone: '+919866••••56',
    fulfillmentType: 'delivery',
    locality: 'Lawsons Bay Colony (530002)',
    pincode: '530002',
    createdAt: 'Today, 09:00 AM',
    requiredDate: 'Tomorrow',
    pricingTier: 'bulk',
    subtotal: 450,
    deliveryFee: 0,
    grandTotal: 450,
    savings: 150,
    wrapperPreference: 'Silver Foil & Sky Blue Ribbon',
    paymentMethod: 'upi_on_delivery',
    paymentStatus: 'awaiting_payment',
    notes: 'Include custom anniversary calligraphy card',
    giftCard: {
      enabled: true,
      occasion: 'Anniversary',
      recipientName: 'Kavya',
      senderName: 'Vikram',
      message: 'Happy Anniversary! Here is to many more sweet milestones together.',
      theme: 'champagne-embossed',
    },
    currentStage: 'Packaging',
    batchNote: STAGE_NOTES['Packaging'],
    items: [
      {
        name: 'Artisan Celebration Gift Box (12 Assorted Pieces + Ribbon)',
        quantity: 2,
        unitPrice: 180,
      },
      { name: 'Badam Chocolate (Almond)', quantity: 6, unitPrice: 15 },
    ],
  },
  {
    orderId: 'CBA-4096',
    customerName: 'Meera Krishnan',
    phone: '+919989••••21',
    fulfillmentType: 'delivery',
    locality: 'Seethammadhara (530013)',
    pincode: '530013',
    createdAt: 'Yesterday, 06:30 PM',
    requiredDate: 'Today',
    pricingTier: 'bulk',
    subtotal: 208,
    deliveryFee: 40,
    grandTotal: 248,
    savings: 52,
    wrapperPreference: 'Emerald Green Foil',
    paymentMethod: 'upi_on_delivery',
    paymentStatus: 'pending',
    notes: 'Call at gate upon arrival',
    currentStage: 'Out for Delivery',
    batchNote: STAGE_NOTES['Out for Delivery'],
    items: [
      { name: 'Blueberry Kunafa Chocolate', quantity: 4, unitPrice: 25 },
      { name: 'Pista Chocolate (Pistachio)', quantity: 4, unitPrice: 15 },
      { name: 'Milk Chocolate (Classic Creamy)', quantity: 4, unitPrice: 12 },
    ],
  },
];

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
  if (clean === '/customize' || clean === '/custom-boxes' || clean === '/gifting') {
    return { tab: 'customize' };
  }
  if (clean === '/bulk' || clean === '/corporate-gifting' || clean === '/wholesale') {
    return { tab: 'bulk' };
  }
  if (clean === '/track' || clean === '/order-tracking') return { tab: 'track' };
  if (clean === '/story' || clean === '/our-story') return { tab: 'story' };
  if (clean === '/certifications' || clean === '/food-safety') return { tab: 'certifications' };
  if (clean === '/contact' || clean === '/faq') return { tab: 'contact' };
  if (clean === '/admin') return { tab: 'admin' };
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
      return '/customize';
    case 'bulk':
      return '/bulk';
    case 'track':
      return '/track';
    case 'story':
      return '/story';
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
  customize: 'Custom Chocolate Box Builder — Choco by Ammu',
  bulk: 'Bulk, Retail & Corporate Gifting — Choco by Ammu',
  track: 'Track Your Order — Choco by Ammu',
  story: 'Our Story & Craftsmanship — Choco by Ammu',
  certifications: 'Certifications & Food Safety — Choco by Ammu',
  contact: 'Contact & FAQ — Choco by Ammu',
  legal: 'Legal Policies & Grievance Redressal — Choco by Ammu',
  admin: 'Owner Operations Dashboard — Choco by Ammu',
  'not-found': 'Page Not Found — Choco by Ammu',
};

interface SubmitOrderPayload {
  customerName: string;
  phone: string;
  customerEmail?: string;
  fulfillmentType: 'delivery' | 'pickup';
  locality: string;
  pincode?: string;
  address?: string;
  requiredDate: string;
  wrapperPreference: string;
  paymentMethod: 'whatsapp_confirm' | 'upi_on_delivery' | 'cash_on_pickup';
  notes?: string;
  giftCard?: GiftMessageCard;
  idempotencyKey: string;
}

interface SubmitOrderResult {
  order: TrackedOrder;
  fromServer: boolean;
  smsStatusLabel?: string;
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
  // Order Tracking & Real Checkout Submission
  trackedOrders: TrackedOrder[];
  activeTrackingOrderId: string;
  setActiveTrackingOrderId: (id: string) => void;
  submitCheckoutOrder: (payload: SubmitOrderPayload) => Promise<SubmitOrderResult>;
  createTrackedOrder: (
    orderData: Omit<
      TrackedOrder,
      'orderId' | 'createdAt' | 'currentStage' | 'batchNote' | 'deliveryFee' | 'grandTotal' | 'fulfillmentType' | 'paymentMethod' | 'paymentStatus'
    >
  ) => TrackedOrder;
  advanceOrderStage: (orderId: string) => void;
  subscribeOrderEmail: (orderId: string, email: string) => void;
  unsubscribeOrderEmail: (orderId: string) => void;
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

const CART_STORAGE_KEY = 'chocobyammu_cart_v1';
const GIFT_CARD_STORAGE_KEY = 'chocobyammu_gift_card_v1';
const WISHLIST_STORAGE_KEY = 'chocobyammu_wishlist_v1';
const TIER_STORAGE_KEY = 'chocobyammu_pricing_tier_v1';
const ORDERS_STORAGE_KEY = 'chocobyammu_tracked_orders_v1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialRoute =
    typeof window !== 'undefined' ? parseRouteFromPath(window.location.pathname) : { tab: 'home' as ActiveTab };

  const [activeTab, setActiveTabState] = useState<ActiveTab>(initialRoute.tab);
  const [activeLegalPolicy, setActiveLegalPolicy] = useState<LegalPolicySlug>(
    initialRoute.legalSlug || 'terms'
  );
  const [products, setProducts] = useState<ChocolateProduct[]>(INITIAL_PRODUCTS);
  const [certificates, setCertificates] = useState<CertificateRecord[]>(INITIAL_CERTIFICATES);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [selectedProductForModal, setSelectedProductForModal] = useState<ChocolateProduct | null>(() => {
    if (initialRoute.productSlug) {
      return INITIAL_PRODUCTS.find((p) => p.slug === initialRoute.productSlug) || null;
    }
    return null;
  });
  const [activePolicyModal, setActivePolicyModal] = useState<
    'delivery' | 'storage' | 'cancellation' | 'privacy' | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const [activeTrackingOrderId, setActiveTrackingOrderId] = useState<string>('CBA-1024');
  const [businessConfig, setBusinessConfig] = useState<BusinessConfig>(DEFAULT_BUSINESS_CONFIG);

  // Sync browser History API & page title on navigation
  const setActiveTab = useCallback((tab: ActiveTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const nextPath = tabToPath(tab, tab === 'legal' ? activeLegalPolicy : undefined);
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ tab }, '', nextPath);
      }
    }
  }, [activeLegalPolicy]);

  const openLegalPolicy = useCallback((slug: LegalPolicySlug) => {
    setActiveLegalPolicy(slug);
    setActiveTabState('legal');
    if (typeof window !== 'undefined') {
      const nextPath = `/legal/${slug}`;
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ tab: 'legal', slug }, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = ROUTE_TITLES[activeTab] || ROUTE_TITLES.home;
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canonical) {
        const pathPart = tabToPath(activeTab, activeTab === 'legal' ? activeLegalPolicy : undefined);
        canonical.href = `https://chocobyammu.com${pathPart}`;
      }
    }
  }, [activeTab, activeLegalPolicy]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromPath(window.location.pathname);
      setActiveTabState(parsed.tab);
      if (parsed.legalSlug) setActiveLegalPolicy(parsed.legalSlug);
      if (parsed.productSlug) {
        const match = products.find((p) => p.slug === parsed.productSlug) || null;
        setSelectedProductForModal(match);
      } else {
        setSelectedProductForModal(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [products]);

  // Hydrate server config, live product stock/prices, and certificates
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
          setBusinessConfig((prev) => ({ ...prev, ...data.config }));
        }
      }
      if (prodRes.ok) {
        const data = await prodRes.json();
        if (Array.isArray(data?.products) && data.products.length > 0) {
          setProducts((prev) =>
            data.products.map((srv: ChocolateProduct & { imageKey?: string }) => {
              const localMatch = prev.find((p) => p.id === srv.id) || INITIAL_PRODUCTS.find((p) => p.id === srv.id);
              return {
                ...(localMatch || INITIAL_PRODUCTS[0]),
                ...srv,
                image: localMatch?.image || INITIAL_PRODUCTS[0].image,
                galleryImages: localMatch?.galleryImages || INITIAL_PRODUCTS[0].galleryImages,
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
      // Static preview fallback: continue with bundled catalog cleanly
    }
  }, []);

  useEffect(() => {
    refreshServerData();
  }, [refreshServerData]);

  // Cart state persisted to localStorage (only product IDs/quantities, no personal PII)
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (!saved) return [];
      const parsed: CartItem[] = JSON.parse(saved);
      return parsed.map((item) => {
        const catalogMatch = INITIAL_PRODUCTS.find((p) => p.id === item.product.id);
        return catalogMatch ? { ...item, product: catalogMatch } : item;
      });
    } catch {
      return [];
    }
  });

  // Bespoke Gift Message Card state persisted in localStorage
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

  const [trackedOrders, setTrackedOrders] = useState<TrackedOrder[]>(() => {
    try {
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (!saved) return INITIAL_MOCK_ORDERS;
      const parsed: TrackedOrder[] = JSON.parse(saved);
      return parsed.length > 0 ? parsed : INITIAL_MOCK_ORDERS;
    } catch {
      return INITIAL_MOCK_ORDERS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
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

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(trackedOrders));
    } catch {
      // ignore
    }
  }, [trackedOrders]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const prevCartCountRef = useRef(cartCount);
  useEffect(() => {
    const threshold = businessConfig.bulkThresholdPieces || 12;
    if (prevCartCountRef.current < threshold && cartCount >= threshold && pricingTier !== 'bulk') {
      setPricingTier('bulk');
      showToast(`Bulk Rate unlocked (${threshold}+ items)! Saving on every piece.`);
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount, businessConfig.bulkThresholdPieces, pricingTier]);

  const submitCheckoutOrder = async (payload: SubmitOrderPayload): Promise<SubmitOrderResult> => {
    // Attempt real server-side validated order creation first
    try {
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
            boxSize: item.product.unit.includes('24') ? 24 : item.product.unit.includes('12') ? 12 : 6,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not place order. Please review your details.');
      }

      const persisted: TrackedOrder = data.order;
      setTrackedOrders((prev) => [
        persisted,
        ...prev.filter((o) => o.orderId !== persisted.orderId),
      ]);
      setActiveTrackingOrderId(persisted.orderId);
      refreshServerData();
      return {
        order: persisted,
        fromServer: true,
        smsStatusLabel: data?.smsNotification?.provider,
      };
    } catch (err) {
      // If server explicitly rejected (400/403/409/429/503), surface that real error!
      if (err instanceof Error && !err.message.toLowerCase().includes('fetch')) {
        throw err;
      }

      // Network fallback for static-only hosting preview
      const totals = calculateOrderTotals(cart, pricingTier, payload.fulfillmentType, {
        bulkThresholdPieces: businessConfig.bulkThresholdPieces,
        localDeliveryFee: businessConfig.localDeliveryFee,
        freeDeliveryThreshold: businessConfig.freeDeliveryThreshold,
      });
      const orderId = `CBA-${Math.floor(3000 + Math.random() * 6000)}`;
      const fallbackOrder: TrackedOrder = {
        orderId,
        customerName: payload.customerName,
        phone: payload.phone,
        customerEmail: payload.customerEmail,
        fulfillmentType: payload.fulfillmentType,
        locality:
          payload.fulfillmentType === 'delivery'
            ? `${payload.locality}${payload.pincode ? ` (${payload.pincode})` : ''}`
            : 'Self Pickup (Kitchen Studio)',
        pincode: payload.pincode,
        address: payload.address,
        createdAt: 'Just now',
        requiredDate: payload.requiredDate || 'Earliest Fresh Batch',
        pricingTier: totals.effectiveTier,
        subtotal: totals.activeSubtotal,
        deliveryFee: totals.deliveryFee,
        grandTotal: totals.grandTotal,
        savings: totals.effectiveTier === 'bulk' ? totals.savings : 0,
        wrapperPreference: payload.wrapperPreference,
        paymentMethod: payload.paymentMethod,
        paymentStatus: 'pending',
        notes: payload.notes,
        giftCard: payload.giftCard?.enabled ? payload.giftCard : undefined,
        currentStage: 'Placed',
        batchNote: STAGE_NOTES['Placed'],
        items: cart.map((item) => ({
          productId: item.product.id,
          sku: item.product.sku,
          name: item.product.name,
          quantity: item.quantity,
          unitPrice:
            totals.effectiveTier === 'bulk'
              ? item.product.bulkRetailPrice
              : item.product.customerPrice,
          selectedWrapper: item.selectedWrapper,
          customizationNotes: item.customizationNotes,
        })),
      };
      setTrackedOrders((prev) => [fallbackOrder, ...prev]);
      setActiveTrackingOrderId(orderId);
      return { order: fallbackOrder, fromServer: false };
    }
  };

  const createTrackedOrder: AppContextType['createTrackedOrder'] = (orderData) => {
    const randomNum = Math.floor(3000 + Math.random() * 6000);
    const orderId = `CBA-${randomNum}`;
    const newOrder: TrackedOrder = {
      ...orderData,
      orderId,
      fulfillmentType: 'delivery',
      deliveryFee: 0,
      grandTotal: orderData.subtotal,
      paymentMethod: 'whatsapp_confirm',
      paymentStatus: 'pending',
      createdAt: 'Just now',
      currentStage: 'Placed',
      batchNote: STAGE_NOTES['Placed'],
    };
    setTrackedOrders((prev) => [newOrder, ...prev]);
    setActiveTrackingOrderId(orderId);
    return newOrder;
  };

  const advanceOrderStage = (orderId: string) => {
    setTrackedOrders((prev) =>
      prev.map((order) => {
        if (order.orderId.toUpperCase() !== orderId.toUpperCase()) return order;
        const currentIdx = Math.max(0, STAGE_ORDER.indexOf(order.currentStage));
        const nextIdx = (currentIdx + 1) % STAGE_ORDER.length;
        const nextStage = STAGE_ORDER[nextIdx];
        const nextNote = STAGE_NOTES[nextStage];

        let updatedHistory = order.notificationHistory || [];
        if (order.notificationEmail) {
          const timeStr = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });
          const newDispatch: OrderEmailNotification = {
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            stage: nextStage,
            recipientEmail: order.notificationEmail,
            sentAt: `Today, ${timeStr}`,
            subject: `[Choco by Ammu #${order.orderId}] Status Update: ${nextStage}`,
            messagePreview: nextNote,
          };
          updatedHistory = [newDispatch, ...updatedHistory];
          showToast(
            `Order ${order.orderId} → ${nextStage} · Status alert logged for ${order.notificationEmail}`
          );
        } else {
          showToast(`Order ${order.orderId} updated to: ${nextStage}`);
        }

        return {
          ...order,
          currentStage: nextStage,
          batchNote: nextNote,
          notificationHistory: updatedHistory,
        };
      })
    );
  };

  const subscribeOrderEmail = (orderId: string, email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;

    fetch('/api/orders/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, email: cleanEmail, action: 'subscribe' }),
    }).catch(() => {});

    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setTrackedOrders((prev) =>
      prev.map((order) => {
        if (order.orderId.toUpperCase() !== orderId.toUpperCase()) return order;

        const welcomeDispatch: OrderEmailNotification = {
          id: `notif-${Date.now()}`,
          stage: order.currentStage,
          recipientEmail: cleanEmail,
          sentAt: `Today, ${timeStr}`,
          subject: `[Choco by Ammu #${order.orderId}] Live Alerts Enabled (${order.currentStage})`,
          messagePreview: `Subscribed to tempering & delivery alerts. Current status: ${order.batchNote}`,
        };

        return {
          ...order,
          notificationEmail: cleanEmail,
          notificationHistory: [welcomeDispatch, ...(order.notificationHistory || [])],
        };
      })
    );

    showToast(`Automated status updates enabled for ${cleanEmail}`);
  };

  const unsubscribeOrderEmail = (orderId: string) => {
    fetch('/api/orders/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, action: 'unsubscribe' }),
    }).catch(() => {});

    setTrackedOrders((prev) =>
      prev.map((order) => {
        if (order.orderId.toUpperCase() !== orderId.toUpperCase()) return order;
        return {
          ...order,
          notificationEmail: undefined,
        };
      })
    );
    showToast(`Email notifications paused for #${orderId}`);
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
          : `Saved ${targetProduct.name} to your Wishlist`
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
    quantity: number = 1,
    selectedWrapper?: string,
    notes?: string
  ) => {
    const itemKey = `${product.id}::${selectedWrapper || ''}::${notes || ''}`;
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => (item.cartItemKey || `${item.product.id}::${item.selectedWrapper || ''}::${item.customizationNotes || ''}`) === itemKey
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
    showToast(`Added ${quantity} × ${product.name}`);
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

  const clearCart = () => {
    setCart([]);
  };

  const addCustomBoxToCart = (boxOrder: CustomBoxOrder) => {
    const custPrice = boxOrder.boxSize === 6 ? 100 : boxOrder.boxSize === 12 ? 240 : 460;
    const bulkPrice = boxOrder.boxSize === 6 ? 80 : boxOrder.boxSize === 12 ? 180 : 350;

    const mouldText = boxOrder.mouldPreference ? ` · Mould: ${boxOrder.mouldPreference}` : '';
    const recipeText = boxOrder.recipePreference ? ` · Recipe: ${boxOrder.recipePreference}` : '';

    const uniqueId = `custom-box-${Date.now()}`;
    const customProduct: ChocolateProduct = {
      id: uniqueId,
      sku: `CBA-CUST-${boxOrder.boxSize}`,
      name:
        boxOrder.boxSize === 6
          ? `Custom 6-Piece Pack (${boxOrder.occasion})`
          : `Custom ${boxOrder.boxSize}-Piece Gift Box (${boxOrder.occasion})`,
      slug: uniqueId,
      category: 'gifts',
      tierLabel: boxOrder.boxSize === 6 ? 'Bespoke 6-Pack' : 'Curated Gift Box',
      shortDescription: `Bespoke assortment for ${boxOrder.occasion} with personalized ribbon & message`,
      detailedDescription: `Custom crafted assortment (${boxOrder.boxSize} pieces). Wrapper style: ${boxOrder.wrapperStyle}${mouldText}${recipeText}. Personalized message: "${boxOrder.customText}". Desired Date: ${boxOrder.desiredDate || 'Flexible'}.`,
      image: giftBoxImg,
      imageAlt: 'Customized luxury chocolate gift box by Choco by Ammu',
      customerPrice: custPrice,
      bulkRetailPrice: bulkPrice,
      tentativeMrp: custPrice,
      tentativeRetailPrice: custPrice,
      priceConfirmed: !boxOrder.requiresQuotation,
      unit: `${boxOrder.boxSize}-piece box`,
      netQuantity: `Approx. ${boxOrder.boxSize * 22}g (${boxOrder.boxSize} pieces)`,
      flavorNotes: ['Bespoke Customer Selection'],
      ingredientsSummary: 'Handcrafted artisan chocolates based on chosen flavors.',
      allergens: ['Milk / Dairy', 'Tree Nuts (Almond/Pista/Cashew)'],
      crossContaminationNote: 'Prepared in a small-batch kitchen handling milk, nuts, coffee, and wheat.',
      dietaryInfo: 'Vegetarian (Eggless)',
      shelfLife: 'Best before 21 days from batch date',
      storageInstructions: 'Store cool and dry (16°C–22°C).',
      stockQuantity: 50,
      minOrderQuantity: 1,
      leadTimeHours: 24,
      weightEstimate: `Approx. ${boxOrder.boxSize * 22}g`,
      packagingStyle: boxOrder.wrapperStyle,
      featured: false,
      isExperimental: false,
      isActive: true,
      publishState: 'published',
    };

    // If user wrote a custom gift note in Custom Box Builder, pre-populate the Cart Drawer Bespoke Gift Card!
    if (boxOrder.customText && boxOrder.customText.trim()) {
      setGiftCard((prev) => ({
        ...prev,
        enabled: true,
        occasion: boxOrder.occasion || prev.occasion,
        message: boxOrder.customText.trim(),
      }));
    }

    addToCart(
      customProduct,
      1,
      boxOrder.wrapperStyle,
      `Occasion: ${boxOrder.occasion}${mouldText}${recipeText}. Date: ${boxOrder.desiredDate || 'TBD'}`
    );
    setIsCartOpen(true);
  };

  const updateBusinessConfig = (updates: Partial<BusinessConfig>) => {
    setBusinessConfig((prev) => ({ ...prev, ...updates }));
  };

  const totals = calculateOrderTotals(cart, pricingTier, 'pickup', {
    bulkThresholdPieces: businessConfig.bulkThresholdPieces,
  });

  const hasUnconfirmedPrices =
    !businessConfig.showConfirmedPrices || cart.some((item) => item.product.isExperimental);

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
        trackedOrders,
        activeTrackingOrderId,
        setActiveTrackingOrderId,
        submitCheckoutOrder,
        createTrackedOrder,
        advanceOrderStage,
        subscribeOrderEmail,
        unsubscribeOrderEmail,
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
