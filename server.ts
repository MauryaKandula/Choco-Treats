import 'dotenv/config';
import crypto from 'crypto';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  BusinessConfig,
  CertificateRecord,
  GrievanceRecord,
  NotificationLogRecord,
  OrderEmailNotification,
  OrderStatusStage,
  PricingTier,
  ReleaseMode,
  TrackedOrder,
  GiftMessageCard,
} from './src/types/index.ts';
import {
  DEFAULT_BUSINESS_CONFIG,
  INITIAL_CERTIFICATES,
  INITIAL_PRODUCT_SEEDS,
  ProductSeed,
} from './src/data/catalogSeed.ts';
import {
  calculateOrderTotals,
  formatBusinessSmsMessage,
  parseProductsCsv,
  validateIndianPhone,
} from './src/utils/commerce.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const BUSINESS_ORDER_PHONE = process.env.BUSINESS_ORDER_PHONE || '+918121216789';

const STAGE_NOTES: Record<OrderStatusStage, string> = {
  'Pending Confirmation': 'Order received and awaiting kitchen confirmation from Amanya.',
  Placed:
    'Order confirmed! Queued for our next small-batch kitchen tempering run with fresh ingredients.',
  Confirmed: 'Batch slot locked in. Preparing fresh roasted nuts, cocoa butter, and wrappers.',
  Tempering:
    'Amanya is hand-tempering your chocolate batch at 31.5°C for a silky sheen and crisp snap.',
  Packaging:
    'Chocolates have set in their moulds and are being hand-wrapped in foil with ribbons & gift cards.',
  'Ready for Pickup': 'Your order is freshly packed and ready for collection at our Visakhapatnam kitchen studio.',
  'Out for Delivery':
    'Packed in an insulated cool-pouch and dispatched for local delivery in Visakhapatnam.',
  Delivered: 'Delivered! Thank you for choosing Choco by Ammu.',
  Cancelled: 'Order cancelled as requested.',
};

// In-memory authoritative server state (maps 1:1 to migrations/0001_initial_schema.sql for Cloudflare D1)
let serverConfig: BusinessConfig = {
  ...DEFAULT_BUSINESS_CONFIG,
  releaseMode: (process.env.RELEASE_MODE as ReleaseMode) || DEFAULT_BUSINESS_CONFIG.releaseMode,
  featureFlags: {
    enableCommercialOrdering: process.env.ENABLE_COMMERCIAL_ORDERING !== 'false',
    enableOnlinePayments:
      process.env.ENABLE_ONLINE_PAYMENTS === 'true' &&
      Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    enableLiveSms:
      process.env.ENABLE_LIVE_SMS === 'true' && Boolean(process.env.MSG91_AUTH_KEY),
    enableAutomatedWhatsApp: process.env.ENABLE_AUTOMATED_WHATSAPP === 'true',
    enablePublicCertificates: process.env.ENABLE_PUBLIC_CERTIFICATES !== 'false',
    enableExperimentalProducts: process.env.ENABLE_EXPERIMENTAL_PRODUCTS !== 'false',
    maintenanceMode: process.env.MAINTENANCE_MODE === 'true',
  },
};

let serverProducts: ProductSeed[] = [...INITIAL_PRODUCT_SEEDS];
let serverCertificates: CertificateRecord[] = [...INITIAL_CERTIFICATES];
let serverGrievances: GrievanceRecord[] = [];
let serverNotificationLogs: NotificationLogRecord[] = [];
const idempotencyOrderMap = new Map<string, TrackedOrder>();

let serverOrders: TrackedOrder[] = [
  {
    orderId: 'CBA-1024',
    trackingToken: 'demo-token-1024',
    customerName: 'Ananya Rao',
    phone: '+919848012345',
    fulfillmentType: 'delivery',
    locality: 'MVP Colony',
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
    auditHistory: [
      { timestamp: 'Today, 10:15 AM', status: 'Placed', note: 'Order received via storefront', actor: 'customer' },
      { timestamp: 'Today, 11:00 AM', status: 'Tempering', note: STAGE_NOTES['Tempering'], actor: 'owner' },
    ],
    items: [
      { productId: 'coffee-crunch', sku: 'CBA-COF-003', name: 'Coffee Crunch', quantity: 6, unitPrice: 12 },
      { productId: 'kunafa-classic', sku: 'CBA-KNF-009', name: 'Kunafa Chocolate (Classic Pistachio)', quantity: 4, unitPrice: 25 },
      { productId: 'raspberry-chocolate', sku: 'CBA-FRT-007', name: 'Raspberry Chocolate', quantity: 4, unitPrice: 20 },
    ],
  },
  {
    orderId: 'CBA-2048',
    trackingToken: 'demo-token-2048',
    customerName: 'Vikram Aditya',
    phone: '+919866123456',
    fulfillmentType: 'delivery',
    locality: 'Lawsons Bay Colony',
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
    auditHistory: [
      { timestamp: 'Today, 09:00 AM', status: 'Placed', note: 'Order confirmed', actor: 'customer' },
      { timestamp: 'Today, 10:20 AM', status: 'Tempering', note: STAGE_NOTES['Tempering'], actor: 'owner' },
      { timestamp: 'Today, 12:15 PM', status: 'Packaging', note: STAGE_NOTES['Packaging'], actor: 'owner' },
    ],
    items: [
      { productId: 'artisan-gift-box', sku: 'CBA-GFT-013', name: 'Artisan Celebration Gift Box (12 Assorted Pieces + Ribbon)', quantity: 2, unitPrice: 180 },
      { productId: 'badam-chocolate', sku: 'CBA-NUT-004', name: 'Badam Chocolate (Almond)', quantity: 6, unitPrice: 15 },
    ],
  },
  {
    orderId: 'CBA-4096',
    trackingToken: 'demo-token-4096',
    customerName: 'Meera Krishnan',
    phone: '+919989054321',
    fulfillmentType: 'delivery',
    locality: 'Seethammadhara',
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
    auditHistory: [
      { timestamp: 'Yesterday, 06:30 PM', status: 'Placed', note: 'Order confirmed', actor: 'customer' },
      { timestamp: 'Today, 08:45 AM', status: 'Out for Delivery', note: STAGE_NOTES['Out for Delivery'], actor: 'owner' },
    ],
    items: [
      { productId: 'blueberry-kunafa', sku: 'CBA-KNF-010', name: 'Blueberry Kunafa Chocolate', quantity: 4, unitPrice: 25 },
      { productId: 'pista-chocolate', sku: 'CBA-NUT-005', name: 'Pista Chocolate (Pistachio)', quantity: 4, unitPrice: 15 },
      { productId: 'classic-milk', sku: 'CBA-MLK-001', name: 'Milk Chocolate (Classic Creamy)', quantity: 4, unitPrice: 12 },
    ],
  },
];

// Admin credential state (process.env.ADMIN_PASSCODE overrides first-run claimed scrypt hash)
let claimedAdminCred: { salt: string; hash: string; claimedAt: string } | null = null;
const activeAdminSessions = new Map<string, { role: 'owner'; expiresAt: number }>();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function createSignedToken(): string {
  const nonce = crypto.randomBytes(24).toString('hex');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(nonce).digest('hex');
  const token = `${nonce}.${sig}`;
  activeAdminSessions.set(token, {
    role: 'owner',
    expiresAt: Date.now() + 4 * 60 * 60 * 1000, // 4 hours
  });
  return token;
}

function verifyAdminToken(req: Request): boolean {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return false;
  const token = auth.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(parts[0]).digest('hex');
  if (!timingSafeMatch(parts[1], expectedSig)) return false;

  const session = activeAdminSessions.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    activeAdminSessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!verifyAdminToken(req)) {
    res.status(401).json({ error: 'Unauthorized. Please sign in to the Choco by Ammu Admin Dashboard.' });
    return;
  }
  next();
}

// Simple sliding-window rate limiter per IP & bucket
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

// SMS Notification Adapter (explicitly labels simulated dev mode vs live MSG91)
async function dispatchBusinessSms(order: TrackedOrder, itemCount: number): Promise<NotificationLogRecord> {
  const body = formatBusinessSmsMessage({
    orderReference: order.orderId,
    itemCount,
    amount: order.grandTotal,
  });

  const liveEnabled = serverConfig.featureFlags.enableLiveSms && Boolean(process.env.MSG91_AUTH_KEY);
  const logEntry: NotificationLogRecord = {
    id: `sms-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    channel: 'sms',
    recipient: BUSINESS_ORDER_PHONE,
    orderId: order.orderId,
    event: 'order_created_business_alert',
    body,
    provider: liveEnabled ? 'MSG91 (Live DLT)' : 'Development SMS Adapter (Simulated — Not Sent Live)',
    deliveryStatus: liveEnabled ? 'queued' : 'simulated_dev',
    createdAt: new Date().toISOString(),
  };

  if (liveEnabled && process.env.MSG91_AUTH_KEY && process.env.MSG91_DLT_ORDER_TEMPLATE_ID) {
    try {
      const response = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          authkey: process.env.MSG91_AUTH_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: process.env.MSG91_DLT_ORDER_TEMPLATE_ID,
          sender: process.env.MSG91_SENDER_ID || 'CHOCAM',
          short_url: '0',
          mobiles: BUSINESS_ORDER_PHONE.replace(/[^0-9]/g, ''),
          order_reference: order.orderId,
          item_count: String(itemCount),
          amount: String(order.grandTotal),
        }),
      });
      logEntry.deliveryStatus = response.ok ? 'sent' : 'failed';
    } catch {
      logEntry.deliveryStatus = 'failed';
    }
  }

  serverNotificationLogs = [logEntry, ...serverNotificationLogs].slice(0, 200);
  return logEntry;
}

function sanitizeText(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Security headers (preserve iframe compatibility for AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // 1. Health & Public Store Configuration
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      brand: serverConfig.brandName,
      domain: serverConfig.domain,
      releaseMode: serverConfig.releaseMode,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/config', (_req, res) => {
    res.json({ config: serverConfig });
  });

  // 2. Public Product Catalog
  app.get('/api/products', (_req, res) => {
    const published = serverProducts.filter(
      (p) =>
        p.publishState === 'published' &&
        p.isActive &&
        (serverConfig.featureFlags.enableExperimentalProducts || !p.isExperimental)
    );
    res.json({ products: published });
  });

  // 3. Public Certificates
  app.get('/api/certificates', (_req, res) => {
    if (!serverConfig.featureFlags.enablePublicCertificates) {
      res.json({ certificates: [] });
      return;
    }
    res.json({ certificates: serverCertificates });
  });

  // 4. Authoritative Server-Side Order Creation
  app.post('/api/orders', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`order:${clientIp}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many order requests. Please wait a minute and try again.' });
      return;
    }

    if (serverConfig.featureFlags.maintenanceMode) {
      res.status(503).json({ error: 'Choco by Ammu is temporarily paused for maintenance. Please reach us on WhatsApp.' });
      return;
    }

    if (serverConfig.releaseMode === 'production_preview' || !serverConfig.featureFlags.enableCommercialOrdering) {
      res.status(403).json({
        error:
          'Commercial ordering is currently disabled in Production Preview mode pending final owner launch approval. Please send an enquiry via WhatsApp.',
      });
      return;
    }

    const idempotencyKey = sanitizeText(req.body?.idempotencyKey, 80);
    if (idempotencyKey && idempotencyOrderMap.has(idempotencyKey)) {
      const existing = idempotencyOrderMap.get(idempotencyKey)!;
      res.status(200).json({ order: existing, duplicatePrevented: true });
      return;
    }

    const customerName = sanitizeText(req.body?.customerName, 100);
    const phoneCheck = validateIndianPhone(String(req.body?.phone || ''));
    const customerEmail = sanitizeText(req.body?.customerEmail, 120);
    const fulfillmentType: 'delivery' | 'pickup' =
      req.body?.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const locality = sanitizeText(req.body?.locality, 140);
    const pincode = sanitizeText(req.body?.pincode, 12);
    const address = sanitizeText(req.body?.address, 250);
    const requiredDate = sanitizeText(req.body?.requiredDate, 40) || 'Earliest Fresh Batch';
    const wrapperPreference = sanitizeText(req.body?.wrapperPreference, 80) || 'Antique Bronze Foil';
    const notes = sanitizeText(req.body?.notes, 300);
    const requestedTier: PricingTier = req.body?.pricingTier === 'bulk' ? 'bulk' : 'customer';
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!customerName || customerName.length < 2) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (!phoneCheck.valid) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }
    if (fulfillmentType === 'delivery' && !locality) {
      res.status(400).json({ error: 'Please specify your delivery locality in Visakhapatnam.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    // Recompute every item price strictly from authoritative server catalog
    const validatedLineItems: {
      product: ProductSeed;
      quantity: number;
      selectedWrapper?: string;
      customizationNotes?: string;
      customName?: string;
    }[] = [];

    for (const raw of rawItems) {
      const qty = Math.floor(Number(raw?.quantity));
      if (!Number.isFinite(qty) || qty <= 0 || qty > 500) {
        res.status(400).json({ error: 'Invalid item quantity supplied.' });
        return;
      }

      const productId = sanitizeText(raw?.productId, 80);
      let catalogMatch = serverProducts.find((p) => p.id === productId && p.isActive);

      // Support custom box builder items cleanly using authoritative tier prices
      if (!catalogMatch && productId.startsWith('custom-box-')) {
        const boxSize = raw?.boxSize === 24 ? 24 : raw?.boxSize === 12 ? 12 : 6;
        const custPrice = boxSize === 6 ? 100 : boxSize === 12 ? 240 : 460;
        const bulkPrice = boxSize === 6 ? 80 : boxSize === 12 ? 180 : 350;
        catalogMatch = {
          ...INITIAL_PRODUCT_SEEDS[INITIAL_PRODUCT_SEEDS.length - 1],
          id: productId,
          sku: `CBA-CUST-${boxSize}`,
          name: sanitizeText(raw?.name, 120) || `Custom ${boxSize}-Piece Gift Box`,
          customerPrice: custPrice,
          bulkRetailPrice: bulkPrice,
          stockQuantity: 99,
        };
      }

      if (!catalogMatch) {
        res.status(400).json({ error: `Product "${productId}" is unavailable or no longer active.` });
        return;
      }

      if (!catalogMatch.priceConfirmed || catalogMatch.customerPrice <= 0) {
        res.status(400).json({
          error: `"${catalogMatch.name}" is currently inquiry-only while pricing and specifications are being finalized by the owner.`,
        });
        return;
      }

      if (catalogMatch.stockQuantity < qty) {
        res.status(409).json({
          error: `Only ${catalogMatch.stockQuantity} units of "${catalogMatch.name}" are available for the current batch.`,
        });
        return;
      }

      validatedLineItems.push({
        product: catalogMatch,
        quantity: qty,
        selectedWrapper: sanitizeText(raw?.selectedWrapper, 80) || undefined,
        customizationNotes: sanitizeText(raw?.customizationNotes, 240) || undefined,
      });
    }

    const totals = calculateOrderTotals(validatedLineItems, requestedTier, fulfillmentType, {
      bulkThresholdPieces: serverConfig.bulkThresholdPieces,
      localDeliveryFee: serverConfig.localDeliveryFee,
      freeDeliveryThreshold: serverConfig.freeDeliveryThreshold,
    });

    // Validate bespoke gift card if enabled
    let giftCard: GiftMessageCard | undefined;
    if (req.body?.giftCard && req.body.giftCard.enabled) {
      const allowedThemes = ['ivory-linen', 'cocoa-gold', 'champagne-embossed', 'rose-velvet'];
      const theme = allowedThemes.includes(req.body.giftCard.theme)
        ? req.body.giftCard.theme
        : 'ivory-linen';
      giftCard = {
        enabled: true,
        occasion: sanitizeText(req.body.giftCard.occasion, 60) || 'Personal Gift',
        recipientName: sanitizeText(req.body.giftCard.recipientName, 60),
        senderName: sanitizeText(req.body.giftCard.senderName, 60),
        message: sanitizeText(req.body.giftCard.message, 240),
        theme,
      };
    }

    // Deduct stock atomically
    for (const line of validatedLineItems) {
      const target = serverProducts.find((p) => p.id === line.product.id);
      if (target) {
        target.stockQuantity = Math.max(0, target.stockQuantity - line.quantity);
      }
    }

    const randHex = crypto.randomBytes(2).toString('hex').toUpperCase();
    const orderId = `CBA-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${randHex}`;
    const trackingToken = crypto.randomBytes(12).toString('hex');
    const createdTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newOrder: TrackedOrder = {
      orderId,
      trackingToken,
      customerName,
      phone: phoneCheck.normalized,
      customerEmail: customerEmail || undefined,
      fulfillmentType,
      locality: fulfillmentType === 'delivery' ? `${locality}${pincode ? ` (${pincode})` : ''}` : 'Self Pickup (Kitchen Studio)',
      pincode: pincode || undefined,
      address: address || undefined,
      createdAt: `Today, ${createdTimestamp}`,
      requiredDate,
      pricingTier: totals.effectiveTier,
      subtotal: totals.activeSubtotal,
      deliveryFee: totals.deliveryFee,
      grandTotal: totals.grandTotal,
      savings: totals.effectiveTier === 'bulk' ? totals.savings : 0,
      wrapperPreference,
      paymentMethod:
        req.body?.paymentMethod === 'upi_on_delivery' || req.body?.paymentMethod === 'cash_on_pickup'
          ? req.body.paymentMethod
          : 'whatsapp_confirm',
      paymentStatus: 'pending',
      notes: notes || undefined,
      giftCard,
      currentStage: 'Placed',
      batchNote: STAGE_NOTES['Placed'],
      notificationEmail: customerEmail || undefined,
      auditHistory: [
        {
          timestamp: `Today, ${createdTimestamp}`,
          status: 'Placed',
          note: 'Order created and verified server-side.',
          actor: 'customer',
        },
      ],
      items: validatedLineItems.map((l) => ({
        productId: l.product.id,
        sku: l.product.sku,
        name: l.product.name,
        quantity: l.quantity,
        unitPrice:
          totals.effectiveTier === 'bulk' ? l.product.bulkRetailPrice : l.product.customerPrice,
        selectedWrapper: l.selectedWrapper,
        customizationNotes: l.customizationNotes,
      })),
    };

    serverOrders = [newOrder, ...serverOrders];
    if (idempotencyKey) {
      idempotencyOrderMap.set(idempotencyKey, newOrder);
    }

    const smsLog = await dispatchBusinessSms(newOrder, totals.totalUnits);

    res.status(201).json({
      order: newOrder,
      smsNotification: {
        provider: smsLog.provider,
        deliveryStatus: smsLog.deliveryStatus,
        recipient: BUSINESS_ORDER_PHONE,
      },
    });
  });

  // 5. Privacy-Safe Order Tracking
  app.get('/api/orders/track', (req, res) => {
    const rawId = sanitizeText(req.query.orderId, 40).replace(/^#/, '').toUpperCase();
    const token = sanitizeText(req.query.token, 64);

    if (!rawId) {
      res.status(400).json({ error: 'Order ID is required.' });
      return;
    }

    const found = serverOrders.find(
      (o) =>
        o.orderId.toUpperCase() === rawId ||
        o.orderId.toUpperCase() === `CBA-${rawId}` ||
        o.orderId.toUpperCase().replace('CBA-', 'CT-') === rawId
    );

    if (!found) {
      res.status(404).json({ error: `No order found matching "${rawId}".` });
      return;
    }

    // Mask phone & street address unless valid trackingToken provided
    const isVerifiedHolder = Boolean(token && found.trackingToken && timingSafeMatch(token, found.trackingToken));
    const maskedPhone = isVerifiedHolder
      ? found.phone
      : `${found.phone.slice(0, 4)}••••${found.phone.slice(-2)}`;

    res.json({
      order: {
        ...found,
        trackingToken: undefined,
        phone: maskedPhone,
        address: isVerifiedHolder ? found.address : undefined,
      },
    });
  });

  // 6. Order Tracking Email Alerts ("Notify Me")
  app.post('/api/orders/notify', (req, res) => {
    const orderId = sanitizeText(req.body?.orderId, 40).toUpperCase();
    const action = req.body?.action === 'unsubscribe' ? 'unsubscribe' : 'subscribe';
    const email = sanitizeText(req.body?.email, 120).toLowerCase();

    const order = serverOrders.find((o) => o.orderId.toUpperCase() === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    if (action === 'unsubscribe') {
      order.notificationEmail = undefined;
      res.json({ order });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const entry: OrderEmailNotification = {
      id: `notif-${Date.now()}`,
      stage: order.currentStage,
      recipientEmail: email,
      sentAt: `Today, ${timeStr}`,
      subject: `[Choco by Ammu #${order.orderId}] Status Alerts Enabled (${order.currentStage})`,
      messagePreview: `Subscribed to tempering & delivery status updates. Current status: ${order.batchNote}`,
    };

    order.notificationEmail = email;
    order.notificationHistory = [entry, ...(order.notificationHistory || [])];

    const emailLog: NotificationLogRecord = {
      id: entry.id,
      channel: 'email',
      recipient: email,
      orderId: order.orderId,
      event: 'customer_notify_subscribed',
      body: entry.subject,
      provider: 'Development Email Adapter (Simulated)',
      deliveryStatus: 'simulated_dev',
      createdAt: new Date().toISOString(),
    };

    serverNotificationLogs = [emailLog, ...serverNotificationLogs].slice(0, 200);

    res.json({ order });
  });

  // 7. Statutory Grievance Redressal Submission & Ticket Lookup
  app.post('/api/grievances', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`grievance:${clientIp}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many submissions. Please wait before submitting again.' });
      return;
    }

    const customerName = sanitizeText(req.body?.customerName, 100);
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 20);
    const orderId = sanitizeText(req.body?.orderId, 40);
    const description = sanitizeText(req.body?.description, 1000);
    const allowedCategories = [
      'order_quality',
      'delivery',
      'refund',
      'privacy_dpdp',
      'allergen_safety',
      'other',
    ];
    const category = allowedCategories.includes(req.body?.category) ? req.body.category : 'other';

    if (!customerName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || description.length < 10) {
      res.status(400).json({
        error: 'Please provide your name, a valid email address, and a clear description (min 10 characters).',
      });
      return;
    }

    const ticketId = `GRV-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const record: GrievanceRecord = {
      ticketId,
      customerName,
      email,
      phone,
      orderId: orderId || undefined,
      category,
      description,
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    serverGrievances = [record, ...serverGrievances];
    res.status(201).json({ grievance: record });
  });

  app.get('/api/grievances/:ticketId', (req, res) => {
    const ticketId = sanitizeText(req.params.ticketId, 40).toUpperCase();
    const found = serverGrievances.find((g) => g.ticketId.toUpperCase() === ticketId);
    if (!found) {
      res.status(404).json({ error: `Grievance ticket ${ticketId} not found.` });
      return;
    }
    res.json({
      grievance: {
        ticketId: found.ticketId,
        category: found.category,
        status: found.status,
        createdAt: found.createdAt,
        resolutionNote: found.resolutionNote,
      },
    });
  });

  // 8. Razorpay Payment Intent Endpoint (Safely Disabled until Live KYC & Credentials)
  app.post('/api/payments/create-intent', (req, res) => {
    if (
      !serverConfig.featureFlags.enableOnlinePayments ||
      !process.env.RAZORPAY_KEY_ID ||
      !process.env.RAZORPAY_KEY_SECRET
    ) {
      res.status(503).json({
        error:
          'Online payments (Razorpay UPI/Cards) are intentionally disabled until business KYC, webhook signing, and live verification are complete. Please choose WhatsApp Order Confirmation or UPI/Cash on Delivery/Pickup.',
      });
      return;
    }
    const orderId = sanitizeText(req.body?.orderId, 40);
    const order = serverOrders.find((o) => o.orderId === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found for payment.' });
      return;
    }
    res.json({
      provider: 'razorpay',
      orderId: order.orderId,
      amountPaise: order.grandTotal * 100,
      currency: 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  });

  // =========================================================================
  // 9. SECURE ADMIN AUTHENTICATION & MANAGEMENT API (/api/admin/*)
  // =========================================================================

  app.get('/api/admin/auth-status', (req, res) => {
    const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
    const needsFirstRunClaim = !envPasscodeConfigured && !claimedAdminCred;
    const authenticated = verifyAdminToken(req);
    res.json({
      envPasscodeConfigured,
      needsFirstRunClaim,
      authenticated,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`admin-boot:${clientIp}`, 5, 60_000)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute.' });
      return;
    }
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim()) {
      res.status(403).json({ error: 'Admin passcode is managed via server environment secrets.' });
      return;
    }
    if (claimedAdminCred) {
      res.status(409).json({ error: 'Owner admin account has already been claimed. Please sign in.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Choose an owner password of at least 8 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    claimedAdminCred = {
      salt,
      hash: hashPassword(password, salt),
      claimedAt: new Date().toISOString(),
    };
    const token = createSignedToken();
    res.status(201).json({ token, role: 'owner', message: 'Owner admin access claimed and locked.' });
  });

  app.post('/api/admin/login', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`admin-login:${clientIp}`, 8, 60_000)) {
      res.status(429).json({ error: 'Too many login attempts. Try again in 1 minute.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;

    if (envPasscode) {
      const providedDigest = crypto.createHash('sha256').update(password).digest('hex');
      const expectedDigest = crypto.createHash('sha256').update(envPasscode).digest('hex');
      valid = timingSafeMatch(providedDigest, expectedDigest);
    } else if (claimedAdminCred) {
      const computed = hashPassword(password, claimedAdminCred.salt);
      valid = timingSafeMatch(computed, claimedAdminCred.hash);
    } else {
      res.status(409).json({ error: 'Owner passcode has not been set up yet. Use first-run setup.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid owner credentials.' });
      return;
    }

    const token = createSignedToken();
    res.json({ token, role: 'owner' });
  });

  app.post('/api/admin/logout', (req, res) => {
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      activeAdminSessions.delete(auth.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // Protected Admin Dashboard Overview
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const totalRevenue = serverOrders
      .filter((o) => o.currentStage !== 'Cancelled')
      .reduce((sum, o) => sum + o.grandTotal, 0);
    const activeOrdersCount = serverOrders.filter(
      (o) => !['Delivered', 'Cancelled'].includes(o.currentStage)
    ).length;

    res.json({
      metrics: {
        totalOrders: serverOrders.length,
        activeOrders: activeOrdersCount,
        grossOrderValue: totalRevenue,
        openGrievances: serverGrievances.filter((g) => g.status !== 'resolved').length,
        lowStockProducts: serverProducts.filter((p) => p.stockQuantity < 25).length,
      },
      orders: serverOrders,
      products: serverProducts,
      certificates: serverCertificates,
      grievances: serverGrievances,
      notificationLogs: serverNotificationLogs,
      config: serverConfig,
    });
  });

  // Admin: Update Order Status & Append Audit History
  app.patch('/api/admin/orders/:orderId/status', requireAdmin, (req, res) => {
    const orderId = sanitizeText(req.params.orderId, 40).toUpperCase();
    const order = serverOrders.find((o) => o.orderId.toUpperCase() === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const allowedStages: OrderStatusStage[] = [
      'Pending Confirmation',
      'Placed',
      'Confirmed',
      'Tempering',
      'Packaging',
      'Ready for Pickup',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
    ];
    const nextStage = req.body?.status as OrderStatusStage;
    if (!allowedStages.includes(nextStage)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const customNote = sanitizeText(req.body?.note, 260) || STAGE_NOTES[nextStage];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    order.currentStage = nextStage;
    order.batchNote = customNote;
    order.auditHistory = [
      {
        timestamp: `Today, ${timeStr}`,
        status: nextStage,
        note: customNote,
        actor: 'owner',
      },
      ...(order.auditHistory || []),
    ];

    if (order.notificationEmail) {
      const emailEntry: OrderEmailNotification = {
        id: `notif-${Date.now()}`,
        stage: nextStage,
        recipientEmail: order.notificationEmail,
        sentAt: `Today, ${timeStr}`,
        subject: `[Choco by Ammu #${order.orderId}] Status Update: ${nextStage}`,
        messagePreview: customNote,
      };
      order.notificationHistory = [emailEntry, ...(order.notificationHistory || [])];
    }

    res.json({ order });
  });

  // Admin: Update Product Stock / Price / Publish State
  app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
    const target = serverProducts.find((p) => p.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    if (typeof req.body?.customerPrice === 'number' && req.body.customerPrice >= 0) {
      target.customerPrice = Math.round(req.body.customerPrice);
    }
    if (typeof req.body?.bulkRetailPrice === 'number' && req.body.bulkRetailPrice >= 0) {
      target.bulkRetailPrice = Math.round(req.body.bulkRetailPrice);
    }
    if (typeof req.body?.stockQuantity === 'number' && req.body.stockQuantity >= 0) {
      target.stockQuantity = Math.round(req.body.stockQuantity);
    }
    if (req.body?.publishState === 'published' || req.body?.publishState === 'draft') {
      target.publishState = req.body.publishState;
    }
    res.json({ product: target });
  });

  // Admin: Google Drive Asset / Product Bulk Import (CSV or JSON)
  app.post('/api/admin/products/import', requireAdmin, (req, res) => {
    const format = req.body?.format === 'json' ? 'json' : 'csv';
    const rawPayload = typeof req.body?.data === 'string' ? req.body.data : '';
    if (!rawPayload.trim()) {
      res.status(400).json({ error: 'Import payload cannot be empty.' });
      return;
    }

    let importedItems: Partial<ProductSeed>[] = [];
    if (format === 'json') {
      try {
        const parsed = JSON.parse(rawPayload);
        importedItems = Array.isArray(parsed) ? parsed : [];
      } catch {
        res.status(400).json({ error: 'Invalid JSON format.' });
        return;
      }
    } else {
      importedItems = parseProductsCsv(rawPayload) as Partial<ProductSeed>[];
    }

    if (importedItems.length === 0) {
      res.status(400).json({ error: 'No valid product rows detected in import.' });
      return;
    }

    let updatedCount = 0;
    let addedCount = 0;

    for (const row of importedItems) {
      const existing = serverProducts.find(
        (p) => (row.id && p.id === row.id) || (row.sku && p.sku === row.sku)
      );
      if (existing) {
        if (row.name) existing.name = sanitizeText(row.name, 120);
        if (typeof row.customerPrice === 'number' && row.customerPrice > 0) existing.customerPrice = row.customerPrice;
        if (typeof row.bulkRetailPrice === 'number' && row.bulkRetailPrice > 0) existing.bulkRetailPrice = row.bulkRetailPrice;
        if (typeof row.stockQuantity === 'number' && row.stockQuantity >= 0) existing.stockQuantity = row.stockQuantity;
        if (row.shortDescription) existing.shortDescription = sanitizeText(row.shortDescription, 240);
        if (row.publishState === 'draft' || row.publishState === 'published') existing.publishState = row.publishState;
        updatedCount++;
      } else {
        const id = row.id || `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        serverProducts.push({
          ...INITIAL_PRODUCT_SEEDS[0],
          id,
          sku: sanitizeText(row.sku, 40) || `CBA-IMP-${serverProducts.length + 1}`,
          name: sanitizeText(row.name, 120) || 'Imported Chocolate',
          slug: sanitizeText(row.slug, 100) || id,
          category: row.category || 'classic',
          shortDescription: sanitizeText(row.shortDescription, 240) || 'Pending owner description.',
          detailedDescription: sanitizeText(row.detailedDescription || row.shortDescription, 500) || 'Pending owner details.',
          customerPrice: Number(row.customerPrice) > 0 ? Number(row.customerPrice) : 25,
          bulkRetailPrice: Number(row.bulkRetailPrice) > 0 ? Number(row.bulkRetailPrice) : 15,
          stockQuantity: Number(row.stockQuantity) >= 0 ? Number(row.stockQuantity) : 0,
          publishState: 'draft', // Always import new products as draft pending image/ingredient verification!
          imageKey: 'hero',
        });
        addedCount++;
      }
    }

    res.json({
      ok: true,
      updatedCount,
      addedCount,
      products: serverProducts,
    });
  });

  // Admin: Update Certificate Verification Status
  app.patch('/api/admin/certificates/:id', requireAdmin, (req, res) => {
    const cert = serverCertificates.find((c) => c.id === req.params.id);
    if (!cert) {
      res.status(404).json({ error: 'Certificate record not found.' });
      return;
    }
    if (typeof req.body?.registrationNumber === 'string') {
      cert.registrationNumber = sanitizeText(req.body.registrationNumber, 80);
    }
    if (typeof req.body?.issueDate === 'string') {
      cert.issueDate = sanitizeText(req.body.issueDate, 30);
    }
    if (typeof req.body?.expiryDate === 'string') {
      cert.expiryDate = sanitizeText(req.body.expiryDate, 30);
    }
    if (
      req.body?.verificationStatus === 'pending_upload' ||
      req.body?.verificationStatus === 'pending_verification' ||
      req.body?.verificationStatus === 'verified'
    ) {
      cert.verificationStatus = req.body.verificationStatus;
    }
    if (typeof req.body?.redactedForPublic === 'boolean') {
      cert.redactedForPublic = req.body.redactedForPublic;
    }
    res.json({ certificate: cert });
  });

  // Admin: Update Grievance Status
  app.patch('/api/admin/grievances/:ticketId', requireAdmin, (req, res) => {
    const grv = serverGrievances.find((g) => g.ticketId === req.params.ticketId);
    if (!grv) {
      res.status(404).json({ error: 'Grievance not found.' });
      return;
    }
    if (req.body?.status === 'open' || req.body?.status === 'under_review' || req.body?.status === 'resolved') {
      grv.status = req.body.status;
    }
    if (typeof req.body?.resolutionNote === 'string') {
      grv.resolutionNote = sanitizeText(req.body.resolutionNote, 400);
    }
    res.json({ grievance: grv });
  });

  // Admin: Update Store Config, Feature Flags & Release Mode
  app.patch('/api/admin/config', requireAdmin, (req, res) => {
    const body = req.body || {};
    if (
      body.releaseMode === 'development' ||
      body.releaseMode === 'production_preview' ||
      body.releaseMode === 'commercial_production'
    ) {
      serverConfig.releaseMode = body.releaseMode;
    }
    if (typeof body.localDeliveryFee === 'number' && body.localDeliveryFee >= 0) {
      serverConfig.localDeliveryFee = Math.round(body.localDeliveryFee);
    }
    if (typeof body.freeDeliveryThreshold === 'number' && body.freeDeliveryThreshold >= 0) {
      serverConfig.freeDeliveryThreshold = Math.round(body.freeDeliveryThreshold);
    }
    if (typeof body.holidayNotice === 'string') {
      serverConfig.holidayNotice = sanitizeText(body.holidayNotice, 200);
    }
    if (Array.isArray(body.serviceablePincodes)) {
      serverConfig.serviceablePincodes = body.serviceablePincodes
        .map((p: unknown) => sanitizeText(p, 10))
        .filter((p: string) => /^\d{6}$/.test(p));
    }
    if (body.featureFlags && typeof body.featureFlags === 'object') {
      serverConfig.featureFlags = {
        ...serverConfig.featureFlags,
        ...body.featureFlags,
      };
    }
    res.json({ config: serverConfig });
  });

  // Vite middleware in dev / static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Choco by Ammu] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Choco by Ammu server:', err);
  process.exit(1);
});
