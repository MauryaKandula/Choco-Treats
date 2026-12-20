// Shared Runtime-Agnostic API Handler for Choco by Ammu
// Used identically by BOTH Express preview (server.ts) and Cloudflare Pages Functions (functions/api/[[path]].ts).

import {
  AdminAuditLog,
  BusinessConfig,
  GiftMessageCard,
  GrievanceRecord,
  NotificationChannel,
  NotificationRecipient,
  OrderEmailNotification,
  OrderStatusStage,
  PricingTier,
  ReleaseMode,
  StaffRole,
  TrackedOrder,
} from '../types/index.ts';
import { INITIAL_PRODUCT_SEEDS, ProductSeed } from '../data/catalogSeed.ts';
import {
  buildWhatsAppBotReply,
  calculateOrderTotals,
  isValidOrderTransition,
  ORDER_STAGE_NOTES,
  parseProductsCsv,
  validateIndianPhone,
} from '../utils/commerce.ts';
import {
  buildOtpAuthUri,
  generateOrderReference,
  generateRecoveryCodes,
  generateTotpSecret,
  generateTrackingToken,
  hashPassword,
  hashRecoveryCode,
  randomHex,
  sha256Hex,
  timingSafeEqualStr,
  verifyHmacSha256,
  verifyPassword,
  verifyTotpCode,
} from './crypto.ts';
import {
  buildOrderNotifications,
  NotificationEnv,
  OutboxDispatcher,
  processNotificationOutbox,
} from './notifications.ts';
import { DataStore, StaffSessionRecord, StaffUserRecord } from './storage.ts';

export interface ApiEnv extends NotificationEnv {
  BUSINESS_WHATSAPP_NUMBER?: string;
  RELEASE_MODE?: string;
  ENABLE_COMMERCIAL_ORDERING?: string;
  ENABLE_ONLINE_PAYMENTS?: string;
  ENABLE_PUBLIC_CERTIFICATES?: string;
  ENABLE_EXPERIMENTAL_PRODUCTS?: string;
  MAINTENANCE_MODE?: string;
  SESSION_SECRET?: string;
  OWNER_BOOTSTRAP_TOKEN?: string;
  INTERNAL_CRON_SECRET?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  WHATSAPP_APP_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  NODE_ENV?: string;
}

export interface ApiOptions {
  runtime: 'express-preview' | 'cloudflare-pages-functions' | 'test';
  databaseBound?: boolean;
  clientIp?: string;
  outboxDispatcher?: OutboxDispatcher;
}

const SESSION_COOKIE_NAME = 'cba_admin_session';
const SESSION_INACTIVITY_MS = 30 * 60 * 1000; // 30 minutes
const SESSION_ABSOLUTE_MS = 8 * 60 * 60 * 1000; // 8 hours
const LOGIN_MAX_FAILED_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;

// Lightweight in-memory rate limit buckets per runtime instance
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entries = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (entries.length >= maxRequests) {
    rateBuckets.set(key, entries);
    return false;
  }
  entries.push(now);
  rateBuckets.set(key, entries);
  return true;
}

function sanitizeText(val: unknown, maxLen = 400): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cache-Control': 'no-store',
    ...(extraHeaders || {}),
  };
  return new Response(JSON.stringify(data), { status, headers });
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function buildSessionCookie(rawToken: string, maxAgeSeconds: number): string {
  // Secure + HttpOnly + SameSite=None + Partitioned works in AI Studio iframe & HTTPS production
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSeconds}`;
}

function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`;
}

function formatIndianDisplayPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2)}`;
  }
  if (digits.length === 10) {
    return `+91 ${digits}`;
  }
  return raw.trim();
}

export function buildEffectiveConfig(stored: BusinessConfig, env: ApiEnv): BusinessConfig {
  const envEmail = (env.BUSINESS_OWNER_EMAIL || '').trim();
  const validEnvEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(envEmail) ? envEmail : '';
  const ownerEmail = validEnvEmail || stored.ownerEmail || '';

  const businessPhone =
    env.BUSINESS_ORDER_PHONE?.trim()
      ? formatIndianDisplayPhone(env.BUSINESS_ORDER_PHONE)
      : stored.businessPhone;
  const whatsappNumber =
    env.BUSINESS_WHATSAPP_NUMBER?.replace(/\D/g, '') ||
    stored.whatsappNumber ||
    businessPhone.replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${whatsappNumber}`;

  return {
    ...stored,
    domain: env.APP_URL || stored.domain,
    businessPhone,
    whatsappNumber,
    whatsappUrl,
    ownerEmail,
    emailConfirmed: Boolean(ownerEmail),
    releaseMode: (env.RELEASE_MODE as ReleaseMode) || stored.releaseMode || 'production_preview',
    featureFlags: {
      enableCommercialOrdering:
        env.ENABLE_COMMERCIAL_ORDERING !== undefined
          ? env.ENABLE_COMMERCIAL_ORDERING === 'true'
          : stored.featureFlags.enableCommercialOrdering,
      enableOnlinePayments:
        (env.ENABLE_ONLINE_PAYMENTS !== undefined
          ? env.ENABLE_ONLINE_PAYMENTS === 'true'
          : stored.featureFlags.enableOnlinePayments) &&
        Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
      enableLiveSms:
        (env.ENABLE_LIVE_SMS !== undefined
          ? env.ENABLE_LIVE_SMS === 'true'
          : stored.featureFlags.enableLiveSms) &&
        Boolean(env.MSG91_AUTH_KEY && env.MSG91_DLT_ORDER_TEMPLATE_ID),
      enableLiveEmail:
        (env.ENABLE_LIVE_EMAIL !== undefined
          ? env.ENABLE_LIVE_EMAIL === 'true'
          : stored.featureFlags.enableLiveEmail) &&
        Boolean((env.EMAIL_API_KEY || env.EMAIL) && ownerEmail),
      enableAutomatedWhatsApp:
        (env.ENABLE_AUTOMATED_WHATSAPP !== undefined
          ? env.ENABLE_AUTOMATED_WHATSAPP === 'true'
          : stored.featureFlags.enableAutomatedWhatsApp) &&
        Boolean(env.WHATSAPP_APP_SECRET && env.WHATSAPP_VERIFY_TOKEN),
      enablePublicCertificates:
        env.ENABLE_PUBLIC_CERTIFICATES !== undefined
          ? env.ENABLE_PUBLIC_CERTIFICATES === 'true'
          : stored.featureFlags.enablePublicCertificates,
      enableExperimentalProducts:
        env.ENABLE_EXPERIMENTAL_PRODUCTS !== undefined
          ? env.ENABLE_EXPERIMENTAL_PRODUCTS === 'true'
          : stored.featureFlags.enableExperimentalProducts,
      maintenanceMode:
        env.MAINTENANCE_MODE !== undefined
          ? env.MAINTENANCE_MODE === 'true'
          : stored.featureFlags.maintenanceMode,
    },
  };
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await request.json();
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function verifyTurnstileIfConfigured(
  token: string,
  env: ApiEnv,
  clientIp?: string
): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  try {
    const formData = new URLSearchParams();
    formData.set('secret', env.TURNSTILE_SECRET_KEY);
    formData.set('response', token);
    if (clientIp) formData.set('remoteip', clientIp);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

async function authenticateAdminSession(
  request: Request,
  store: DataStore
): Promise<{ session: StaffSessionRecord; user: StaffUserRecord } | null> {
  const cookies = parseCookies(request.headers.get('cookie'));
  const authHeader = request.headers.get('authorization');
  const rawToken =
    cookies[SESSION_COOKIE_NAME] ||
    (authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');

  if (!rawToken) return null;
  const tokenHash = await sha256Hex(rawToken);
  const session = await store.getSessionByTokenHash(tokenHash);
  if (!session || session.revokedAt) return null;

  const nowMs = Date.now();
  const absExp = new Date(session.expiresAt).getTime();
  const lastAct = new Date(session.lastActivityAt).getTime();
  if (nowMs > absExp || nowMs - lastAct > SESSION_INACTIVITY_MS) {
    await store.revokeSession(session.id);
    return null;
  }

  const user = await store.getStaffById(session.staffUserId);
  if (!user || !user.isActive) {
    await store.revokeSession(session.id);
    return null;
  }

  await store.updateSessionActivity(session.id, new Date(nowMs).toISOString());
  return { session, user };
}

function validateCsrfAndOrigin(request: Request, session: StaffSessionRecord): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;

  // Check Origin header against request host when present
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const reqHost = new URL(request.url).host;
      if (originHost !== reqHost && !originHost.includes('localhost') && !originHost.includes('127.0.0.1')) {
        // Also allow configured domain
        if (originHost !== 'chocobyammu.com' && !originHost.endsWith('.pages.dev') && !originHost.endsWith('.run.app')) {
          return false;
        }
      }
    } catch {
      return false;
    }
  }

  const csrfHeader = request.headers.get('x-csrf-token') || '';
  return timingSafeEqualStr(csrfHeader, session.csrfToken);
}

async function issueStaffSession(params: {
  store: DataStore;
  user: StaffUserRecord;
  request: Request;
  clientIp?: string;
}): Promise<{ rawToken: string; session: StaffSessionRecord; cookie: string }> {
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const csrfToken = randomHex(24);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const session: StaffSessionRecord = {
    id: `sess-${randomHex(8)}`,
    staffUserId: params.user.id,
    role: params.user.role,
    email: params.user.email,
    displayName: params.user.displayName,
    tokenHash,
    csrfToken,
    createdAt: nowIso,
    lastActivityAt: nowIso,
    expiresAt: new Date(now + SESSION_ABSOLUTE_MS).toISOString(),
    ipAddress: params.clientIp,
    userAgent: params.request.headers.get('user-agent')?.slice(0, 180) || undefined,
  };
  await params.store.createSession(session);
  return {
    rawToken,
    session,
    cookie: buildSessionCookie(rawToken, Math.floor(SESSION_ABSOLUTE_MS / 1000)),
  };
}

async function logAdminAudit(
  store: DataStore,
  params: Omit<AdminAuditLog, 'id' | 'createdAt'>
): Promise<void> {
  await store.appendAuditLog({
    id: `aud-${Date.now()}-${randomHex(4)}`,
    createdAt: new Date().toISOString(),
    ...params,
  });
}

function sanitizePublicOrderForTracking(order: TrackedOrder): TrackedOrder {
  const maskedPhone = `${order.phone.slice(0, 4)}••••${order.phoneLast4}`;
  return {
    ...order,
    trackingToken: undefined,
    phone: maskedPhone,
    address: undefined,
  };
}

async function verifyCustomerOrderAccess(
  order: TrackedOrder,
  phoneLast4: string,
  trackingToken: string
): Promise<boolean> {
  if (trackingToken && order.trackingToken && timingSafeEqualStr(trackingToken, order.trackingToken)) {
    return true;
  }
  const cleanLast4 = phoneLast4.replace(/\D/g, '');
  if (cleanLast4.length === 4 && order.phoneLast4 && timingSafeEqualStr(cleanLast4, order.phoneLast4)) {
    return true;
  }
  return false;
}

export async function handleApiRequest(
  request: Request,
  env: ApiEnv,
  store: DataStore,
  options: ApiOptions
): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();
  const clientIp =
    options.clientIp ||
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';

  const storedConfig = await store.getConfig();
  const effectiveConfig = buildEffectiveConfig(storedConfig, env);

  // =========================================================================
  // 1. HEALTH, CONFIG, PRODUCTS, CERTIFICATES (Public Read-Only)
  // =========================================================================
  if (pathname === '/api/health' && method === 'GET') {
    return jsonResponse({
      ok: true,
      brand: effectiveConfig.brandName,
      domain: effectiveConfig.domain,
      runtime: options.runtime,
      databaseBound: options.databaseBound ?? true,
      releaseMode: effectiveConfig.releaseMode,
      timestamp: new Date().toISOString(),
    });
  }

  if (pathname === '/api/config' && method === 'GET') {
    return jsonResponse({ config: effectiveConfig });
  }

  if (pathname === '/api/products' && method === 'GET') {
    const all = await store.listProducts(false);
    const published = all.filter(
      (p) =>
        p.publishState === 'published' &&
        p.isActive &&
        (effectiveConfig.featureFlags.enableExperimentalProducts || !p.isExperimental)
    );
    return jsonResponse({ products: published });
  }

  if (pathname === '/api/certificates' && method === 'GET') {
    if (!effectiveConfig.featureFlags.enablePublicCertificates) {
      return jsonResponse({ certificates: [], enabled: false });
    }
    const certificates = await store.listCertificates();
    return jsonResponse({ certificates, enabled: true });
  }

  // =========================================================================
  // 2. PERSISTENT ORDER CREATION (Server-Authoritative Pack Pricing & Outbox)
  // =========================================================================
  if (pathname === '/api/orders' && method === 'POST') {
    if (!checkRateLimit(`order:${clientIp}`, 20, 60_000)) {
      return jsonResponse(
        { error: 'Too many order requests. Please wait a minute and try again.' },
        429
      );
    }

    if (effectiveConfig.featureFlags.maintenanceMode) {
      return jsonResponse(
        { error: 'Choco by Ammu is temporarily paused for maintenance. Please reach us on WhatsApp.' },
        503
      );
    }

    if (
      effectiveConfig.releaseMode === 'production_preview' ||
      !effectiveConfig.featureFlags.enableCommercialOrdering
    ) {
      return jsonResponse(
        {
          error: `Direct commercial checkout is currently paused in Production Preview mode pending final owner launch approval. Please send your order enquiry on WhatsApp (${effectiveConfig.businessPhone}).`,
        },
        403
      );
    }

    const body = await readJsonBody(request);
    const idempotencyKey = sanitizeText(
      request.headers.get('idempotency-key') || body.idempotencyKey,
      80
    );
    if (idempotencyKey) {
      const existing = await store.findOrderByIdempotencyKey(idempotencyKey);
      if (existing) {
        return jsonResponse(
          { order: existing, duplicatePrevented: true, idempotentReplay: true },
          200
        );
      }
    }

    const customerName = sanitizeText(body.customerName, 100);
    const phoneCheck = validateIndianPhone(String(body.phone || ''));
    const customerEmail = sanitizeText(body.customerEmail, 120).toLowerCase();
    const fulfillmentType: 'delivery' | 'pickup' =
      body.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const locality = sanitizeText(body.locality, 140);
    const pincode = sanitizeText(body.pincode, 12);
    const address = sanitizeText(body.address, 250);
    const landmark = sanitizeText(body.landmark, 160);
    const deliverySlot = sanitizeText(body.deliverySlot, 60) || 'Standard Studio Dispatch';
    const policyAccepted = body.policyAccepted !== false;
    const requiredDate = sanitizeText(body.requiredDate, 40) || 'Earliest Fresh Batch';
    const wrapperPreference = sanitizeText(body.wrapperPreference, 80) || 'Signature Artisan Packaging';
    const notes = sanitizeText(body.notes, 300);
    const requestedTier: PricingTier = body.pricingTier === 'bulk' ? 'bulk' : 'customer';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || customerName.length < 2) {
      return jsonResponse({ error: 'Please provide your full name.' }, 400);
    }
    if (!phoneCheck.valid) {
      return jsonResponse({ error: 'Please enter a valid 10-digit Indian mobile number.' }, 400);
    }
    if (!policyAccepted) {
      return jsonResponse(
        { error: 'Please accept the Terms, Delivery & Cancellation policies before placing an order.' },
        400
      );
    }
    if (fulfillmentType === 'delivery' && !locality) {
      return jsonResponse({ error: 'Please specify your delivery locality in Visakhapatnam.' }, 400);
    }
    if (fulfillmentType === 'delivery' && pincode) {
      const cleanPin = pincode.replace(/\D/g, '');
      if (!/^\d{6}$/.test(cleanPin)) {
        return jsonResponse({ error: 'Please enter a valid 6-digit Visakhapatnam PIN code.' }, 400);
      }
      if (
        Array.isArray(effectiveConfig.serviceablePincodes) &&
        effectiveConfig.serviceablePincodes.length > 0 &&
        !effectiveConfig.serviceablePincodes.includes(cleanPin)
      ) {
        return jsonResponse(
          {
            error: `PIN code ${cleanPin} is outside our primary Visakhapatnam delivery list (${effectiveConfig.serviceablePincodes.join(
              ', '
            )}). Please select Studio Self-Pickup or message us on WhatsApp (${
              effectiveConfig.businessPhone
            }) for custom courier arrangements.`,
          },
          400
        );
      }
    }
    if (rawItems.length === 0) {
      return jsonResponse({ error: 'Your shopping bag is empty.' }, 400);
    }

    const validatedLines: {
      product: ProductSeed;
      quantity: number;
      selectedWrapper?: string;
      customizationNotes?: string;
    }[] = [];

    for (const raw of rawItems as Record<string, unknown>[]) {
      const qty = Math.floor(Number(raw?.quantity));
      if (!Number.isFinite(qty) || qty <= 0 || qty > 500) {
        return jsonResponse({ error: 'Invalid pack quantity supplied.' }, 400);
      }
      const productId = sanitizeText(raw?.productId, 80);
      const catalogMatch = await store.getProductById(productId);
      if (!catalogMatch || !catalogMatch.isActive || catalogMatch.publishState !== 'published') {
        return jsonResponse(
          { error: `Product "${productId}" is unavailable or no longer active.` },
          400
        );
      }
      if (!catalogMatch.priceConfirmed || catalogMatch.requiresClarification || catalogMatch.customerPrice <= 0) {
        return jsonResponse(
          {
            error: `"${catalogMatch.name}" requires owner confirmation before direct checkout. Please contact us on WhatsApp (${effectiveConfig.businessPhone}) for an exact quote.`,
          },
          400
        );
      }

      validatedLines.push({
        product: catalogMatch,
        quantity: qty,
        selectedWrapper: sanitizeText(raw?.selectedWrapper, 80) || undefined,
        customizationNotes: sanitizeText(raw?.customizationNotes, 240) || undefined,
      });
    }

    const totals = calculateOrderTotals(validatedLines, requestedTier, fulfillmentType, {
      bulkMinPacks: effectiveConfig.bulkMinPacks,
      localDeliveryFee: effectiveConfig.localDeliveryFee,
      freeDeliveryThreshold: effectiveConfig.freeDeliveryThreshold,
    });

    if (
      typeof effectiveConfig.minOrderValue === 'number' &&
      effectiveConfig.minOrderValue > 0 &&
      totals.activeSubtotal < effectiveConfig.minOrderValue
    ) {
      return jsonResponse(
        {
          error: `Minimum order value for checkout is ₹${effectiveConfig.minOrderValue}. Add more packs or enquire on WhatsApp (${effectiveConfig.businessPhone}).`,
        },
        400
      );
    }

    const rawPayMethod = sanitizeText(body.paymentMethod, 40);
    const isCodOrOffline =
      rawPayMethod === 'pay_on_delivery' ||
      rawPayMethod === 'upi_on_delivery' ||
      rawPayMethod === 'cash_on_pickup';
    if (isCodOrOffline && effectiveConfig.codEnabled === false) {
      return jsonResponse(
        { error: 'Pay on Delivery / Cash on Pickup is currently disabled by store settings.' },
        400
      );
    }
    if (
      isCodOrOffline &&
      typeof effectiveConfig.codMaxAmount === 'number' &&
      effectiveConfig.codMaxAmount > 0 &&
      totals.grandTotal > effectiveConfig.codMaxAmount
    ) {
      return jsonResponse(
        {
          error: `Cash / Pay on Delivery orders are capped at ₹${effectiveConfig.codMaxAmount}. Please contact us on WhatsApp (${effectiveConfig.businessPhone}) for high-value confirmation.`,
        },
        400
      );
    }

    const expectedGrandTotal =
      typeof body.expectedGrandTotal === 'number' && Number.isFinite(body.expectedGrandTotal)
        ? body.expectedGrandTotal
        : null;
    if (
      expectedGrandTotal !== null &&
      Math.round(expectedGrandTotal * 100) !== Math.round(totals.grandTotal * 100)
    ) {
      return jsonResponse(
        {
          error: `Order total changed from ₹${expectedGrandTotal} to ₹${totals.grandTotal} after server verification. Please review and confirm the updated total.`,
          code: 'TERMS_CHANGED',
          expectedGrandTotal,
          currentGrandTotal: totals.grandTotal,
          currentTotals: totals,
        },
        409
      );
    }

    let giftCard: GiftMessageCard | undefined;
    const rawGift = body.giftCard as Record<string, unknown> | undefined;
    if (rawGift && rawGift.enabled) {
      const allowedThemes = ['ivory-linen', 'cocoa-gold', 'champagne-embossed', 'rose-velvet'];
      const theme = allowedThemes.includes(String(rawGift.theme))
        ? (String(rawGift.theme) as GiftMessageCard['theme'])
        : 'ivory-linen';
      giftCard = {
        enabled: true,
        occasion: sanitizeText(rawGift.occasion, 60) || 'Personal Gift',
        recipientName: sanitizeText(rawGift.recipientName, 60),
        senderName: sanitizeText(rawGift.senderName, 60),
        message: sanitizeText(rawGift.message, 240),
        theme,
      };
    }

    const orderId = generateOrderReference();
    const trackingToken = generateTrackingToken();
    const nowIso = new Date().toISOString();

    const paymentMethod: TrackedOrder['paymentMethod'] =
      rawPayMethod === 'pay_on_delivery' ||
      rawPayMethod === 'upi_on_delivery' ||
      rawPayMethod === 'cash_on_pickup'
        ? 'pay_on_delivery'
        : rawPayMethod === 'razorpay_online' || rawPayMethod === 'razorpay'
        ? effectiveConfig.featureFlags.enableOnlinePayments
          ? 'razorpay_online'
          : 'whatsapp_confirm'
        : 'whatsapp_confirm';

    const newOrder: TrackedOrder = {
      orderId,
      trackingToken,
      customerName,
      phone: phoneCheck.normalized,
      phoneLast4: phoneCheck.last4,
      customerEmail: customerEmail || undefined,
      fulfillmentType,
      locality:
        fulfillmentType === 'delivery'
          ? `${locality}${pincode ? ` (${pincode})` : ''}`
          : 'Self Pickup (Visakhapatnam Studio)',
      pincode: pincode || undefined,
      address: address || undefined,
      landmark: landmark || undefined,
      deliverySlot,
      policyAccepted,
      source: 'web',
      createdAt: nowIso,
      requiredDate,
      pricingTier: totals.effectiveTier,
      subtotal: totals.activeSubtotal,
      deliveryFee: totals.deliveryFee,
      grandTotal: totals.grandTotal,
      savings: totals.effectiveTier === 'bulk' ? totals.savings : 0,
      wrapperPreference,
      paymentMethod,
      paymentStatus: paymentMethod === 'razorpay_online' ? 'awaiting_payment' : 'pending',
      notes: notes || undefined,
      giftCard,
      currentStage: 'Pending',
      batchNote: ORDER_STAGE_NOTES.Pending,
      notificationEmail: customerEmail || undefined,
      auditHistory: [
        {
          timestamp: nowIso,
          status: 'Pending',
          note: 'Order created and validated server-side.',
          actor: 'customer',
        },
      ],
      items: validatedLines.map((l) => {
        const useBulk =
          totals.effectiveTier === 'bulk' &&
          typeof l.product.bulkRetailPrice === 'number' &&
          !l.product.bulkPriceUnspecified;
        return {
          productId: l.product.id,
          sku: l.product.sku,
          name: l.product.name,
          packLabel: l.product.packLabel,
          packSize: l.product.packSize,
          quantity: l.quantity,
          unitPrice: useBulk ? (l.product.bulkRetailPrice as number) : l.product.customerPrice,
          selectedWrapper: l.selectedWrapper,
          customizationNotes: l.customizationNotes,
        };
      }),
    };

    const { outboxJobs, portalAlert } = await buildOrderNotifications({
      store,
      order: newOrder,
      config: effectiveConfig,
      env,
      totalPacks: totals.totalPacks,
    });

    if (store.commitCheckout) {
      try {
        await store.commitCheckout(newOrder, idempotencyKey || orderId, portalAlert, outboxJobs);
      } catch (error) {
        const existing = idempotencyKey && await store.findOrderByIdempotencyKey(idempotencyKey);
        if (existing && existing.phone === newOrder.phone) {
          return jsonResponse({
            order: existing,
            duplicatePrevented: true,
            idempotentReplay: true,
          });
        }
        if (String(error).includes('stock_quantity')) {
          return jsonResponse({ error: 'Stock or prices changed. Please review your bag.' }, 409);
        }
        console.error(
          'Checkout transaction failed',
          error instanceof Error ? error.name : 'Database error'
        );
        return jsonResponse({ error: 'Unable to save your order. Please retry.' }, 503);
      }
    } else {
      const stockOutcome = await store.reserveAndDeductStock(
        validatedLines.map((line) => ({
          productId: line.product.id,
          quantity: line.quantity,
        }))
      );
      if (!stockOutcome.ok) {
        return jsonResponse({ error: stockOutcome.error }, 409);
      }

      await store.createOrder(newOrder, idempotencyKey || undefined);
      await store.createPortalNotification(portalAlert);
      for (const job of outboxJobs) {
        await store.enqueueOutboxJob(job);
      }
    }

    await processNotificationOutbox({
      store,
      config: effectiveConfig,
      env,
      dispatcher: options.outboxDispatcher,
    }).catch(() => console.error('Notification jobs saved for later processing'));

    return jsonResponse(
      {
        order: newOrder,
        notificationsQueued: outboxJobs.length,
      },
      201
    );
  }

  // =========================================================================
  // 3. VERIFIED ORDER TRACKING & CUSTOMER NOTIFICATIONS
  // Never expose order details by Order ID alone! Requires phoneLast4 OR trackingToken.
  // =========================================================================
  if (pathname === '/api/orders/track' && (method === 'POST' || method === 'GET')) {
    if (!checkRateLimit(`track:${clientIp}`, 30, 60_000)) {
      return jsonResponse({ error: 'Too many tracking lookups. Please wait a minute.' }, 429);
    }

    const body = method === 'POST' ? await readJsonBody(request) : {};
    const rawId = sanitizeText(
      method === 'POST' ? body.orderId : url.searchParams.get('orderId'),
      40
    )
      .replace(/^#/, '')
      .toUpperCase();
    const phoneLast4 = sanitizeText(
      method === 'POST' ? body.phoneLast4 : url.searchParams.get('phoneLast4'),
      10
    );
    const trackingToken = sanitizeText(
      method === 'POST' ? body.trackingToken : url.searchParams.get('token'),
      80
    );

    if (!rawId) {
      return jsonResponse({ error: 'Order Reference is required.' }, 400);
    }

    if (!phoneLast4 && !trackingToken) {
      return jsonResponse(
        {
          error:
            'Verification required. Enter the last 4 digits of the phone number used when placing this order.',
        },
        401
      );
    }

    const found = await store.getOrderById(rawId);
    if (!found) {
      // Uniform error to prevent order enumeration
      return jsonResponse(
        { error: 'We could not verify an order with that reference and phone number.' },
        404
      );
    }

    const verified = await verifyCustomerOrderAccess(found, phoneLast4, trackingToken);
    if (!verified) {
      return jsonResponse(
        { error: 'We could not verify an order with that reference and phone number.' },
        403
      );
    }

    return jsonResponse({ order: sanitizePublicOrderForTracking(found) });
  }

  if (pathname === '/api/orders/notify' && method === 'POST') {
    const body = await readJsonBody(request);
    const orderId = sanitizeText(body.orderId, 40).toUpperCase();
    const phoneLast4 = sanitizeText(body.phoneLast4, 10);
    const trackingToken = sanitizeText(body.trackingToken, 80);
    const action = body.action === 'unsubscribe' ? 'unsubscribe' : 'subscribe';
    const email = sanitizeText(body.email, 120).toLowerCase();

    const order = await store.getOrderById(orderId);
    if (!order) {
      return jsonResponse({ error: 'Order not found.' }, 404);
    }
    const verified = await verifyCustomerOrderAccess(order, phoneLast4, trackingToken);
    if (!verified) {
      return jsonResponse({ error: 'Customer verification failed for this order.' }, 403);
    }

    if (action === 'unsubscribe') {
      order.notificationEmail = undefined;
      await store.updateOrder(order);
      return jsonResponse({ order: sanitizePublicOrderForTracking(order) });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
    }

    const entry: OrderEmailNotification = {
      id: `notif-${Date.now()}`,
      stage: order.currentStage,
      recipientEmail: email,
      sentAt: new Date().toISOString(),
      subject: `[Choco by Ammu #${order.orderId}] Status Alerts Enabled (${order.currentStage})`,
      messagePreview: `Subscribed to status alerts. Current stage: ${order.currentStage}.`,
    };
    order.notificationEmail = email;
    order.notificationHistory = [entry, ...(order.notificationHistory || [])];
    await store.updateOrder(order);

    return jsonResponse({ order: sanitizePublicOrderForTracking(order) });
  }

  // =========================================================================
  // 4. GRIEVANCE REDRESSAL & ENQUIRIES
  // =========================================================================
  if (pathname === '/api/grievances' && method === 'POST') {
    if (!checkRateLimit(`grievance:${clientIp}`, 10, 60_000)) {
      return jsonResponse({ error: 'Too many submissions. Please wait before submitting again.' }, 429);
    }
    const body = await readJsonBody(request);
    const customerName = sanitizeText(body.customerName, 100);
    const email = sanitizeText(body.email, 120).toLowerCase();
    const phone = sanitizeText(body.phone, 20);
    const orderId = sanitizeText(body.orderId, 40);
    const description = sanitizeText(body.description, 1000);
    const allowedCategories = [
      'order_quality',
      'delivery',
      'refund',
      'privacy_dpdp',
      'allergen_safety',
      'bulk_enquiry',
      'other',
    ];
    const category = allowedCategories.includes(String(body.category))
      ? (String(body.category) as GrievanceRecord['category'])
      : 'other';

    const emailProvided = email.length > 0;
    const validEmail = emailProvided && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const phoneProvided = phone.replace(/\D/g, '').length >= 10;
    const emailOptionalForBulk = category === 'bulk_enquiry' && !emailProvided && phoneProvided;

    if (!customerName || (!validEmail && !emailOptionalForBulk) || description.length < 10) {
      return jsonResponse(
        {
          error:
            category === 'bulk_enquiry'
              ? 'Please provide your name, a valid phone number (or email), and enquiry details (min 10 characters).'
              : 'Please provide your name, a valid email address, and a clear description (min 10 characters).',
        },
        400
      );
    }

    const ticketId = `GRV-${new Date().getUTCFullYear()}-${randomHex(3).toUpperCase()}`;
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
    await store.createGrievance(record);

    await store.createPortalNotification({
      id: `pnotif-${Date.now()}-${randomHex(3)}`,
      title: `New ${category.replace('_', ' ')} enquiry (${ticketId})`,
      message: `${customerName}: ${description.slice(0, 90)}`,
      severity: 'info',
      isRead: false,
      createdAt: record.createdAt,
    });

    return jsonResponse({ grievance: record }, 201);
  }

  if (pathname.startsWith('/api/grievances/') && method === 'GET') {
    const ticketId = sanitizeText(pathname.replace('/api/grievances/', ''), 40).toUpperCase();
    const found = await store.getGrievanceByTicket(ticketId);
    if (!found) {
      return jsonResponse({ error: `Ticket ${ticketId} not found.` }, 404);
    }
    return jsonResponse({
      grievance: {
        ticketId: found.ticketId,
        category: found.category,
        status: found.status,
        createdAt: found.createdAt,
        resolutionNote: found.resolutionNote,
      },
    });
  }

  // =========================================================================
  // 5. RAZORPAY PAYMENT & SERVER-SIDE SIGNATURE VERIFICATION
  // =========================================================================
  if (pathname === '/api/payments/create-intent' && method === 'POST') {
    if (
      !effectiveConfig.featureFlags.enableOnlinePayments ||
      !env.RAZORPAY_KEY_ID ||
      !env.RAZORPAY_KEY_SECRET
    ) {
      return jsonResponse(
        {
          error:
            'Online payments (Razorpay) are intentionally disabled until business KYC and webhook signing are configured.',
        },
        503
      );
    }
    const body = await readJsonBody(request);
    const orderId = sanitizeText(body.orderId, 40);
    const order = await store.getOrderById(orderId);
    if (!order) {
      return jsonResponse({ error: 'Order not found for payment.' }, 404);
    }
    if (order.paymentStatus === 'paid') {
      return jsonResponse({ error: 'Order has already been paid.' }, 409);
    }
    const amountPaise = Math.round(order.grandTotal * 100);
    if (amountPaise <= 0) {
      return jsonResponse({ error: 'Invalid payment amount.' }, 400);
    }

    let razorpayOrderId = order.razorpayOrderId || `order_${order.orderId.replace(/[^A-Za-z0-9]/g, '')}`;
    if (options.runtime !== 'test') {
      try {
        const authCreds = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authCreds}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: order.orderId,
            notes: { customerName: order.customerName },
          }),
        });
        if (!rzpRes.ok) {
          return jsonResponse({ error: 'Razorpay order creation failed. Please retry.' }, 502);
        }
        const rzpJson = (await rzpRes.json()) as { id?: string };
        if (rzpJson.id) {
          razorpayOrderId = rzpJson.id;
        }
      } catch {
        return jsonResponse({ error: 'Unable to reach Razorpay Orders API.' }, 502);
      }
    }

    order.razorpayOrderId = razorpayOrderId;
    order.paymentStatus = 'awaiting_payment';
    await store.updateOrder(order);

    return jsonResponse({
      provider: 'razorpay',
      orderId: order.orderId,
      razorpayOrderId,
      amountPaise,
      currency: 'INR',
      keyId: env.RAZORPAY_KEY_ID,
    });
  }

  if (pathname === '/api/payments/verify' && method === 'POST') {
    if (!effectiveConfig.featureFlags.enableOnlinePayments || !env.RAZORPAY_KEY_SECRET) {
      return jsonResponse({ error: 'Online payments are disabled.' }, 503);
    }
    const body = await readJsonBody(request);
    const orderId = sanitizeText(body.orderId, 40);
    const razorpayOrderId = sanitizeText(body.razorpay_order_id, 80);
    const razorpayPaymentId = sanitizeText(body.razorpay_payment_id, 80);
    const signature = sanitizeText(body.razorpay_signature, 128);

    const valid = await verifyHmacSha256(
      env.RAZORPAY_KEY_SECRET,
      `${razorpayOrderId}|${razorpayPaymentId}`,
      signature
    );
    if (!valid) {
      return jsonResponse({ error: 'Invalid payment signature.' }, 400);
    }

    const order = await store.getOrderById(orderId);
    if (!order) return jsonResponse({ error: 'Order not found.' }, 404);
    if (order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) {
      return jsonResponse({ error: 'Razorpay order reference mismatch.' }, 400);
    }
    if (order.paymentStatus === 'paid' && order.razorpayPaymentId === razorpayPaymentId) {
      return jsonResponse({ verified: true, duplicatePrevented: true, order: sanitizePublicOrderForTracking(order) });
    }

    order.paymentStatus = 'paid';
    order.paymentMethod = 'razorpay_online';
    order.razorpayOrderId = razorpayOrderId;
    order.razorpayPaymentId = razorpayPaymentId;
    order.paymentReference = razorpayPaymentId;
    if (order.currentStage === 'Pending') {
      order.currentStage = 'Confirmed';
      order.batchNote = ORDER_STAGE_NOTES.Confirmed;
    }
    order.auditHistory = [
      {
        timestamp: new Date().toISOString(),
        status: order.currentStage,
        note: `Razorpay payment verified (${razorpayPaymentId}).`,
        actor: 'system',
      },
      ...(order.auditHistory || []),
    ];
    await store.updateOrder(order);
    return jsonResponse({ verified: true, order: sanitizePublicOrderForTracking(order) });
  }

  if (pathname === '/api/webhooks/razorpay' && method === 'POST') {
    if (!effectiveConfig.featureFlags.enableOnlinePayments || !env.RAZORPAY_WEBHOOK_SECRET) {
      return jsonResponse({ error: 'Razorpay webhook disabled.' }, 503);
    }
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature') || '';
    const valid = await verifyHmacSha256(env.RAZORPAY_WEBHOOK_SECRET, rawBody, signature);
    if (!valid) {
      return jsonResponse({ error: 'Invalid Razorpay webhook signature.' }, 401);
    }

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Invalid webhook payload.' }, 400);
    }

    const eventType = sanitizeText(payload.event, 80);
    const eventId =
      sanitizeText(request.headers.get('x-razorpay-event-id'), 120) ||
      (await sha256Hex(rawBody)).slice(0, 32);
    if (await store.hasProcessedPaymentEvent(eventId)) {
      return jsonResponse({ received: true, duplicatePrevented: true });
    }

    const paymentEntity = ((payload.payload as Record<string, unknown> | undefined)?.payment as
      | Record<string, unknown>
      | undefined)?.entity as Record<string, unknown> | undefined;
    const rzpOrderId = sanitizeText(paymentEntity?.order_id, 80);
    const rzpPaymentId = sanitizeText(paymentEntity?.id, 80);
    const notesObj = paymentEntity?.notes as Record<string, unknown> | undefined;
    const orderIdHint = sanitizeText(notesObj?.orderId, 40);
    const currency = sanitizeText(paymentEntity?.currency, 10).toUpperCase();
    const amountPaise = Number(paymentEntity?.amount || 0);

    let matchedOrder = orderIdHint ? await store.getOrderById(orderIdHint) : null;
    if (!matchedOrder && rzpOrderId) {
      const allOrders = await store.listOrders();
      matchedOrder = allOrders.find((o) => o.razorpayOrderId === rzpOrderId) || null;
    }

    if (matchedOrder && eventType === 'payment.captured') {
      if (currency && currency !== 'INR') {
        return jsonResponse({ error: 'Currency mismatch.' }, 400);
      }
      if (amountPaise > 0 && amountPaise !== Math.round(matchedOrder.grandTotal * 100)) {
        return jsonResponse({ error: 'Amount mismatch.' }, 400);
      }
      matchedOrder.paymentStatus = 'paid';
      matchedOrder.paymentMethod = 'razorpay_online';
      matchedOrder.razorpayOrderId = rzpOrderId || matchedOrder.razorpayOrderId;
      matchedOrder.razorpayPaymentId = rzpPaymentId || matchedOrder.razorpayPaymentId;
      matchedOrder.paymentReference = rzpPaymentId || matchedOrder.paymentReference;
      if (matchedOrder.currentStage === 'Pending') {
        matchedOrder.currentStage = 'Confirmed';
        matchedOrder.batchNote = ORDER_STAGE_NOTES.Confirmed;
      }
      matchedOrder.auditHistory = [
        {
          timestamp: new Date().toISOString(),
          status: matchedOrder.currentStage,
          note: `Razorpay webhook captured payment (${rzpPaymentId || eventId}).`,
          actor: 'system',
        },
        ...(matchedOrder.auditHistory || []),
      ];
      await store.updateOrder(matchedOrder);
    } else if (matchedOrder && eventType === 'payment.failed') {
      matchedOrder.paymentStatus = 'failed';
      matchedOrder.auditHistory = [
        {
          timestamp: new Date().toISOString(),
          status: matchedOrder.currentStage,
          note: 'Razorpay reported payment failed; retry available.',
          actor: 'system',
        },
        ...(matchedOrder.auditHistory || []),
      ];
      await store.updateOrder(matchedOrder);
    }

    await store.markPaymentEventProcessed(eventId, matchedOrder?.orderId || null, eventType);
    return jsonResponse({ received: true, eventType, orderId: matchedOrder?.orderId || null });
  }

  // =========================================================================
  // 6. OFFICIAL WHATSAPP BUSINESS CLOUD API WEBHOOK & GUIDED MENU BOT
  // =========================================================================
  if (pathname === '/api/webhooks/whatsapp' && method === 'GET') {
    if (!effectiveConfig.featureFlags.enableAutomatedWhatsApp || !env.WHATSAPP_VERIFY_TOKEN) {
      return jsonResponse({ error: 'Automated WhatsApp webhook is disabled.' }, 503);
    }
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token') || '';
    const challenge = url.searchParams.get('hub.challenge') || '';
    if (mode === 'subscribe' && timingSafeEqualStr(token, env.WHATSAPP_VERIFY_TOKEN)) {
      return new Response(challenge, { status: 200, headers: { 'Content-Type': 'text/plain' } });
    }
    return jsonResponse({ error: 'Webhook verification failed.' }, 403);
  }

  if (pathname === '/api/webhooks/whatsapp' && method === 'POST') {
    if (!effectiveConfig.featureFlags.enableAutomatedWhatsApp || !env.WHATSAPP_APP_SECRET) {
      return jsonResponse({ error: 'Automated WhatsApp webhook is disabled.' }, 503);
    }
    const rawBody = await request.text();
    const sigHeader = request.headers.get('x-hub-signature-256') || '';
    const providedHex = sigHeader.startsWith('sha256=') ? sigHeader.slice(7) : '';
    const validSig = await verifyHmacSha256(env.WHATSAPP_APP_SECRET, rawBody, providedHex);
    if (!validSig) {
      return jsonResponse({ error: 'Invalid Meta webhook signature.' }, 401);
    }

    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
    }

    const entries = Array.isArray(payload.entry) ? payload.entry : [];
    const replies: { to: string; messageId: string; reply: string; action: string }[] = [];
    const products = await store.listProducts(false);

    for (const entry of entries as Record<string, unknown>[]) {
      const changes = Array.isArray(entry.changes) ? entry.changes : [];
      for (const change of changes as Record<string, unknown>[]) {
        const value = (change.value || {}) as Record<string, unknown>;
        const messages = Array.isArray(value.messages) ? value.messages : [];
        for (const msg of messages as Record<string, unknown>[]) {
          const messageId = sanitizeText(msg.id, 120);
          const from = sanitizeText(msg.from, 30);
          const textBody = sanitizeText((msg.text as Record<string, unknown>)?.body, 500);
          if (!messageId || !from) continue;

          if (await store.hasProcessedWhatsAppEvent(messageId)) {
            continue;
          }
          await store.markWhatsAppEventProcessed(messageId);

          const consent = await store.getWhatsAppConsent(from);
          const botResult = buildWhatsAppBotReply(textBody, {
            products,
            domain: effectiveConfig.domain,
            phoneDisplay: effectiveConfig.businessPhone,
            bulkMinPacks: effectiveConfig.bulkMinPacks,
          });

          if (botResult.action === 'opt_out') {
            await store.saveWhatsAppConsent({
              phone: from,
              optedOut: true,
              handoffActive: false,
              updatedAt: new Date().toISOString(),
            });
          } else if (botResult.action === 'opt_in') {
            await store.saveWhatsAppConsent({
              phone: from,
              optedOut: false,
              handoffActive: false,
              updatedAt: new Date().toISOString(),
            });
          } else if (consent?.optedOut) {
            // Respect opt-out: do not send automated replies until START
            continue;
          } else if (botResult.action === 'handoff') {
            await store.saveWhatsAppConsent({
              phone: from,
              optedOut: false,
              handoffActive: true,
              updatedAt: new Date().toISOString(),
            });
          }

          let finalReply = botResult.reply;
          if (botResult.action === 'track_lookup' && botResult.trackOrderId && botResult.trackLast4) {
            const ord = await store.getOrderById(botResult.trackOrderId);
            if (ord && (await verifyCustomerOrderAccess(ord, botResult.trackLast4, ''))) {
              finalReply = `Order ${ord.orderId}\nStatus: ${ord.currentStage}\nNote: ${ord.batchNote}\nTotal: ₹${ord.grandTotal}`;
            } else {
              finalReply = `We could not verify order ${botResult.trackOrderId} with those last 4 digits. Please double-check and reply TRACK <ORDER_ID> <LAST_4_DIGITS>.`;
            }
          }

          replies.push({ to: from, messageId, reply: finalReply, action: botResult.action });
        }
      }
    }

    return jsonResponse({ received: true, processedReplies: replies });
  }

  // =========================================================================
  // 7. INTERNAL SCHEDULED OUTBOX PROCESSOR (Cloudflare Cron / Worker)
  // =========================================================================
  if (pathname === '/api/internal/process-outbox' && method === 'POST') {
    const secret = env.INTERNAL_CRON_SECRET || '';
    const provided = request.headers.get('x-cron-secret') || '';
    if (!secret || !timingSafeEqualStr(provided, secret)) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }
    const result = await processNotificationOutbox({
      store,
      config: effectiveConfig,
      env,
      dispatcher: options.outboxDispatcher,
    });
    return jsonResponse({ ok: true, ...result });
  }

  // =========================================================================
  // 8. SECURE ADMIN & MANAGER AUTHENTICATION (/api/admin/*)
  // =========================================================================
  if (pathname === '/api/admin/auth-status' && method === 'GET') {
    const staffCount = await store.countStaffUsers();
    const auth = await authenticateAdminSession(request, store);
    return jsonResponse({
      ownerProvisioned: staffCount > 0,
      bootstrapEnabled: staffCount === 0 && Boolean(env.OWNER_BOOTSTRAP_TOKEN),
      turnstileRequired: Boolean(env.TURNSTILE_SECRET_KEY),
      authenticated: Boolean(auth),
      user: auth
        ? {
            id: auth.user.id,
            email: auth.user.email,
            displayName: auth.user.displayName,
            role: auth.user.role,
            mfaEnabled: auth.user.mfaEnabled,
          }
        : null,
      csrfToken: auth?.session.csrfToken || null,
    });
  }

  // Single-use Owner Bootstrap strictly gated by server OWNER_BOOTSTRAP_TOKEN (NO public claim!)
  if (pathname === '/api/admin/bootstrap' && method === 'POST') {
    if (!checkRateLimit(`admin-boot:${clientIp}`, 5, 60_000)) {
      return jsonResponse({ error: 'Too many provisioning attempts. Wait a minute.' }, 429);
    }
    const serverBootstrapToken = (env.OWNER_BOOTSTRAP_TOKEN || '').trim();
    if (!serverBootstrapToken) {
      return jsonResponse(
        {
          error:
            'Owner provisioning is disabled because OWNER_BOOTSTRAP_TOKEN is not set in server environment secrets.',
        },
        403
      );
    }

    const existingCount = await store.countStaffUsers();
    if (existingCount > 0) {
      return jsonResponse(
        { error: 'Owner account has already been provisioned. Bootstrap is permanently locked.' },
        409
      );
    }

    const body = await readJsonBody(request);
    const providedToken = sanitizeText(body.bootstrapToken, 200);
    if (!timingSafeEqualStr(providedToken, serverBootstrapToken)) {
      return jsonResponse({ error: 'Invalid provisioning token.' }, 403);
    }

    const email = sanitizeText(body.email, 120).toLowerCase();
    const displayName = sanitizeText(body.displayName, 80) || 'Store Owner';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'Provide a valid owner email address.' }, 400);
    }
    if (password.length < 12) {
      return jsonResponse({ error: 'Owner password must be at least 12 characters long.' }, 400);
    }

    const passwordHash = await hashPassword(password);
    const totpSecret = generateTotpSecret();
    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryCodeHashes = await Promise.all(recoveryCodes.map((c) => hashRecoveryCode(c)));
    const nowIso = new Date().toISOString();

    const ownerUser: StaffUserRecord = {
      id: `staff-owner-${randomHex(6)}`,
      email,
      displayName,
      role: 'owner',
      passwordHash,
      totpSecret,
      mfaEnabled: true,
      recoveryCodeHashes,
      isActive: true,
      failedLoginAttempts: 0,
      lastLoginAt: nowIso,
      createdAt: nowIso,
    };

    await store.saveStaffUser(ownerUser);
    const issued = await issueStaffSession({ store, user: ownerUser, request, clientIp });

    await logAdminAudit(store, {
      actorUserId: ownerUser.id,
      actorEmail: ownerUser.email,
      actorRole: 'owner',
      action: 'owner_bootstrap_provisioned',
      targetType: 'staff_user',
      targetId: ownerUser.id,
      ipAddress: clientIp,
    });

    return jsonResponse(
      {
        user: {
          id: ownerUser.id,
          email: ownerUser.email,
          displayName: ownerUser.displayName,
          role: ownerUser.role,
          mfaEnabled: true,
        },
        csrfToken: issued.session.csrfToken,
        mfaSetup: {
          totpSecret,
          otpAuthUri: buildOtpAuthUri({ accountEmail: ownerUser.email, secret: totpSecret }),
          recoveryCodes,
        },
      },
      201,
      { 'Set-Cookie': issued.cookie }
    );
  }

  // Staff Login (Email + Password + Mandatory TOTP or single-use Recovery Code)
  if (pathname === '/api/admin/login' && method === 'POST') {
    if (!checkRateLimit(`admin-login:${clientIp}`, 10, 60_000)) {
      return jsonResponse({ error: 'Too many login attempts. Please wait a minute.' }, 429);
    }

    const body = await readJsonBody(request);
    const turnstileOk = await verifyTurnstileIfConfigured(
      sanitizeText(body.turnstileToken, 2048),
      env,
      clientIp
    );
    if (!turnstileOk) {
      return jsonResponse({ error: 'Human verification failed. Please retry.' }, 400);
    }

    const email = sanitizeText(body.email, 120).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const totpCode = sanitizeText(body.totpCode, 20);
    const recoveryCode = sanitizeText(body.recoveryCode, 30);

    if (!email || !password) {
      return jsonResponse({ error: 'Email and password are required.' }, 400);
    }

    const user = await store.getStaffByEmail(email);
    if (!user || !user.isActive) {
      return jsonResponse({ error: 'Invalid credentials.' }, 401);
    }

    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      return jsonResponse(
        { error: 'Account temporarily locked due to repeated failed sign-in attempts.' },
        429
      );
    }

    const passwordOk = await verifyPassword(password, user.passwordHash);
    if (!passwordOk) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= LOGIN_MAX_FAILED_ATTEMPTS) {
        user.lockedUntil = new Date(Date.now() + LOGIN_LOCKOUT_MS).toISOString();
      }
      await store.saveStaffUser(user);
      await logAdminAudit(store, {
        actorUserId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'login_failed_password',
        targetType: 'staff_user',
        targetId: user.id,
        ipAddress: clientIp,
      });
      return jsonResponse({ error: 'Invalid credentials.' }, 401);
    }

    // Mandatory MFA check (TOTP or single-use recovery code)
    let mfaPassed = false;
    if (totpCode) {
      mfaPassed = await verifyTotpCode(user.totpSecret, totpCode);
    } else if (recoveryCode) {
      const hashed = await hashRecoveryCode(recoveryCode);
      const matchIdx = user.recoveryCodeHashes.findIndex((h) => timingSafeEqualStr(h, hashed));
      if (matchIdx >= 0) {
        user.recoveryCodeHashes.splice(matchIdx, 1);
        mfaPassed = true;
      }
    }

    if (!mfaPassed) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= LOGIN_MAX_FAILED_ATTEMPTS) {
        user.lockedUntil = new Date(Date.now() + LOGIN_LOCKOUT_MS).toISOString();
      }
      await store.saveStaffUser(user);
      await logAdminAudit(store, {
        actorUserId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'login_failed_mfa',
        targetType: 'staff_user',
        targetId: user.id,
        ipAddress: clientIp,
      });
      return jsonResponse(
        { error: 'Valid 6-digit authenticator code or recovery code is required.' },
        401
      );
    }

    // Success: reset failure counters & rotate session
    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    user.lastLoginAt = new Date().toISOString();
    await store.saveStaffUser(user);

    const issued = await issueStaffSession({ store, user, request, clientIp });

    await logAdminAudit(store, {
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'login_succeeded',
      targetType: 'staff_session',
      targetId: issued.session.id,
      ipAddress: clientIp,
    });

    return jsonResponse(
      {
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
          mfaEnabled: user.mfaEnabled,
        },
        csrfToken: issued.session.csrfToken,
      },
      200,
      { 'Set-Cookie': issued.cookie }
    );
  }

  // Manager Invitation Acceptance (with mandatory MFA enrollment)
  if (pathname === '/api/admin/accept-invite' && method === 'POST') {
    const body = await readJsonBody(request);
    const inviteToken = sanitizeText(body.inviteToken, 120);
    const displayName = sanitizeText(body.displayName, 80);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!inviteToken || !displayName || password.length < 12) {
      return jsonResponse(
        { error: 'Invite token, display name, and a password of at least 12 characters are required.' },
        400
      );
    }

    const tokenHash = await sha256Hex(inviteToken);
    const invite = await store.getInvitationByTokenHash(tokenHash);
    if (!invite || invite.acceptedAt || new Date(invite.expiresAt).getTime() < Date.now()) {
      return jsonResponse({ error: 'Invitation is invalid or has expired.' }, 400);
    }

    const existing = await store.getStaffByEmail(invite.email);
    if (existing) {
      return jsonResponse({ error: 'An account already exists for this email.' }, 409);
    }

    const passwordHash = await hashPassword(password);
    const totpSecret = generateTotpSecret();
    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryCodeHashes = await Promise.all(recoveryCodes.map((c) => hashRecoveryCode(c)));
    const nowIso = new Date().toISOString();

    const staffUser: StaffUserRecord = {
      id: `staff-${invite.role}-${randomHex(6)}`,
      email: invite.email.toLowerCase(),
      displayName,
      role: invite.role,
      passwordHash,
      totpSecret,
      mfaEnabled: true,
      recoveryCodeHashes,
      isActive: true,
      failedLoginAttempts: 0,
      lastLoginAt: nowIso,
      createdAt: nowIso,
    };

    await store.saveStaffUser(staffUser);
    await store.markInvitationAccepted(invite.id, nowIso);
    const issued = await issueStaffSession({ store, user: staffUser, request, clientIp });

    await logAdminAudit(store, {
      actorUserId: staffUser.id,
      actorEmail: staffUser.email,
      actorRole: staffUser.role,
      action: 'staff_invite_accepted',
      targetType: 'staff_user',
      targetId: staffUser.id,
      ipAddress: clientIp,
    });

    return jsonResponse(
      {
        user: {
          id: staffUser.id,
          email: staffUser.email,
          displayName: staffUser.displayName,
          role: staffUser.role,
          mfaEnabled: true,
        },
        csrfToken: issued.session.csrfToken,
        mfaSetup: {
          totpSecret,
          otpAuthUri: buildOtpAuthUri({ accountEmail: staffUser.email, secret: totpSecret }),
          recoveryCodes,
        },
      },
      201,
      { 'Set-Cookie': issued.cookie }
    );
  }

  if (pathname === '/api/admin/logout' && method === 'POST') {
    const auth = await authenticateAdminSession(request, store);
    if (auth) {
      await store.revokeSession(auth.session.id);
      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: 'logout',
        targetType: 'staff_session',
        targetId: auth.session.id,
        ipAddress: clientIp,
      });
    }
    return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
  }

  // =========================================================================
  // 9. PROTECTED ADMIN ROUTES (Deny-by-default RBAC + CSRF)
  // =========================================================================
  if (pathname.startsWith('/api/admin/')) {
    const auth = await authenticateAdminSession(request, store);
    if (!auth) {
      return jsonResponse(
        { error: 'Unauthorized. Please sign in with your staff account and authenticator code.' },
        401
      );
    }
    if (!validateCsrfAndOrigin(request, auth.session)) {
      return jsonResponse({ error: 'CSRF validation failed. Please refresh and try again.' }, 403);
    }

    const isOwner = auth.user.role === 'owner';

    const requireOwner = (): Response | null => {
      if (!isOwner) {
        return jsonResponse(
          { error: 'Forbidden. This action requires Store Owner privileges.' },
          403
        );
      }
      return null;
    };

    const requireReauth = async (body: Record<string, unknown>): Promise<boolean> => {
      const password = typeof body.reauthPassword === 'string' ? body.reauthPassword : '';
      const totpCode = sanitizeText(body.reauthTotpCode, 20);
      if (!password) return false;
      const pwdOk = await verifyPassword(password, auth.user.passwordHash);
      if (!pwdOk) return false;
      if (totpCode) {
        return verifyTotpCode(auth.user.totpSecret, totpCode);
      }
      return true;
    };

    // GET /api/admin/dashboard — Real DB-derived operational metrics (zero fabricated metrics)
    if (pathname === '/api/admin/dashboard' && method === 'GET') {
      const [orders, products, certificates, grievances, portalNotifications, outboxJobs] =
        await Promise.all([
          store.listOrders(),
          store.listProducts(true),
          store.listCertificates(),
          store.listGrievances(),
          store.listPortalNotifications(50),
          isOwner ? store.listOutboxJobs(100) : Promise.resolve([]),
        ]);

      const todayPrefix = new Date().toISOString().slice(0, 10);
      const todaysOrders = orders.filter((o) => o.createdAt.startsWith(todayPrefix));
      const pendingOrders = orders.filter((o) => o.currentStage === 'Pending');
      const activeOrders = orders.filter(
        (o) => !['Delivered', 'Cancelled', 'Refunded'].includes(o.currentStage)
      );
      const verifiedRevenue = orders
        .filter((o) => o.paymentStatus === 'paid' && o.currentStage !== 'Refunded')
        .reduce((sum, o) => sum + o.grandTotal, 0);
      const pendingOrderValue = orders
        .filter((o) => o.paymentStatus !== 'paid' && !['Cancelled', 'Refunded'].includes(o.currentStage))
        .reduce((sum, o) => sum + o.grandTotal, 0);
      const lowStockProducts = products.filter(
        (p) => p.isActive && p.publishState === 'published' && p.stockQuantity <= 10
      );

      const staffUsers = isOwner
        ? (await store.listStaffUsers()).map((u) => ({
            id: u.id,
            email: u.email,
            displayName: u.displayName,
            role: u.role,
            mfaEnabled: u.mfaEnabled,
            isActive: u.isActive,
            lastLoginAt: u.lastLoginAt,
            createdAt: u.createdAt,
          }))
        : [];
      const activeSessions = isOwner
        ? (await store.listActiveSessions()).map((s) => ({
            id: s.id,
            staffUserId: s.staffUserId,
            email: s.email,
            role: s.role,
            createdAt: s.createdAt,
            lastActivityAt: s.lastActivityAt,
            expiresAt: s.expiresAt,
          }))
        : [];
      const invitations = isOwner ? await store.listInvitations() : [];
      const auditLogs = isOwner ? await store.listAuditLogs(100) : [];
      const notificationRecipients = isOwner ? await store.listNotificationRecipients() : [];
      const priceHistory = isOwner ? await store.listPriceHistory() : [];

      return jsonResponse({
        currentUser: {
          id: auth.user.id,
          email: auth.user.email,
          displayName: auth.user.displayName,
          role: auth.user.role,
        },
        metrics: {
          totalOrders: orders.length,
          todaysOrdersCount: todaysOrders.length,
          pendingOrdersCount: pendingOrders.length,
          activeOrdersCount: activeOrders.length,
          verifiedRevenue,
          pendingOrderValue,
          lowStockCount: lowStockProducts.length,
          openEnquiriesCount: grievances.filter((g) => g.status !== 'resolved').length,
          unreadPortalAlerts: portalNotifications.filter((n) => !n.isRead).length,
          failedOutboxCount: outboxJobs.filter((j) => j.deliveryStatus === 'failed').length,
        },
        orders,
        products,
        certificates,
        grievances,
        portalNotifications,
        outboxJobs,
        notificationRecipients,
        staffUsers,
        activeSessions,
        invitations,
        auditLogs,
        priceHistory,
        config: effectiveConfig,
      });
    }

    // POST /api/admin/orders/manual (Owner & Manager — create genuine WhatsApp/Phone manual order with real stock & pricing validation)
    if (pathname === '/api/admin/orders/manual' && method === 'POST') {
      const body = await readJsonBody(request);
      const customerName = sanitizeText(body.customerName, 100);
      const phoneCheck = validateIndianPhone(String(body.phone || ''));
      const fulfillmentType: 'delivery' | 'pickup' =
        body.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
      const locality = sanitizeText(body.locality, 140) || 'Visakhapatnam';
      const pincode = sanitizeText(body.pincode, 12);
      const address = sanitizeText(body.address, 250);
      const landmark = sanitizeText(body.landmark, 160);
      const requiredDate = sanitizeText(body.requiredDate, 40) || 'Earliest Fresh Batch';
      const deliverySlot = sanitizeText(body.deliverySlot, 60) || 'Studio Scheduled';
      const wrapperPreference = sanitizeText(body.wrapperPreference, 80) || 'Signature Artisan Packaging';
      const notes = sanitizeText(body.notes, 300);
      const requestedTier: PricingTier = body.pricingTier === 'bulk' ? 'bulk' : 'customer';
      const source: TrackedOrder['source'] =
        body.source === 'phone_manual' ? 'phone_manual' : 'whatsapp_manual';
      const rawItems = Array.isArray(body.items) ? body.items : [];

      if (!customerName || !phoneCheck.valid || rawItems.length === 0) {
        return jsonResponse(
          { error: 'Customer name, valid 10-digit phone, and at least one product pack are required.' },
          400
        );
      }

      const validatedLines: { product: ProductSeed; quantity: number }[] = [];
      for (const raw of rawItems as Record<string, unknown>[]) {
        const qty = Math.floor(Number(raw?.quantity));
        const productId = sanitizeText(raw?.productId, 80);
        const cat = await store.getProductById(productId);
        if (!cat || !cat.isActive || cat.publishState === 'archived' || qty <= 0) {
          return jsonResponse({ error: `Invalid or unavailable product "${productId}".` }, 400);
        }
        validatedLines.push({ product: cat, quantity: qty });
      }

      const stockOutcome = await store.reserveAndDeductStock(
        validatedLines.map((l) => ({ productId: l.product.id, quantity: l.quantity }))
      );
      if (!stockOutcome.ok) {
        return jsonResponse({ error: stockOutcome.error }, 409);
      }

      const totals = calculateOrderTotals(validatedLines, requestedTier, fulfillmentType, {
        bulkMinPacks: effectiveConfig.bulkMinPacks,
        localDeliveryFee: effectiveConfig.localDeliveryFee,
        freeDeliveryThreshold: effectiveConfig.freeDeliveryThreshold,
      });

      const orderId = generateOrderReference();
      const trackingToken = generateTrackingToken();
      const nowIso = new Date().toISOString();
      const newOrder: TrackedOrder = {
        orderId,
        trackingToken,
        customerName,
        phone: phoneCheck.normalized,
        phoneLast4: phoneCheck.last4,
        fulfillmentType,
        locality,
        pincode: pincode || undefined,
        address: address || undefined,
        landmark: landmark || undefined,
        deliverySlot,
        policyAccepted: true,
        source,
        createdAt: nowIso,
        requiredDate,
        pricingTier: totals.effectiveTier,
        subtotal: totals.activeSubtotal,
        deliveryFee: totals.deliveryFee,
        grandTotal: totals.grandTotal,
        savings: totals.effectiveTier === 'bulk' ? totals.savings : 0,
        wrapperPreference,
        paymentMethod: body.paymentMethod === 'pay_on_delivery' ? 'pay_on_delivery' : 'whatsapp_confirm',
        paymentStatus: body.paymentStatus === 'paid' ? 'paid' : 'pending',
        notes: notes || undefined,
        currentStage: 'Confirmed',
        batchNote: ORDER_STAGE_NOTES.Confirmed,
        auditHistory: [
          {
            timestamp: nowIso,
            status: 'Confirmed',
            note: `Manual ${source === 'phone_manual' ? 'phone' : 'WhatsApp'} order entered by ${auth.user.displayName}.`,
            actor: auth.user.role,
            actorEmail: auth.user.email,
          },
        ],
        items: validatedLines.map((l) => ({
          productId: l.product.id,
          sku: l.product.sku,
          name: l.product.name,
          packLabel: l.product.packLabel,
          packSize: l.product.packSize,
          quantity: l.quantity,
          unitPrice:
            totals.effectiveTier === 'bulk' && typeof l.product.bulkRetailPrice === 'number'
              ? l.product.bulkRetailPrice
              : l.product.customerPrice,
        })),
      };

      await store.createOrder(newOrder);
      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: 'manual_order_created',
        targetType: 'order',
        targetId: newOrder.orderId,
        metadata: { source, grandTotal: newOrder.grandTotal },
        ipAddress: clientIp,
      });

      return jsonResponse({ order: newOrder }, 201);
    }

    // PATCH /api/admin/orders/:orderId/status (Owner & Manager, enforced transition rules)
    const orderStatusMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/status$/);
    if (orderStatusMatch && method === 'PATCH') {
      const orderId = decodeURIComponent(orderStatusMatch[1]);
      const order = await store.getOrderById(orderId);
      if (!order) return jsonResponse({ error: 'Order not found.' }, 404);

      const body = await readJsonBody(request);
      const nextStage = sanitizeText(body.status, 40) as OrderStatusStage;
      const customNote = sanitizeText(body.note, 260);
      const paymentStatusUpdate = sanitizeText(body.paymentStatus, 30);
      const paymentReferenceUpdate = sanitizeText(body.paymentReference, 100);
      const assignedToUpdate = body.assignedTo !== undefined ? sanitizeText(body.assignedTo, 80) : undefined;
      const courierTrackingUpdate =
        body.courierTrackingRef !== undefined ? sanitizeText(body.courierTrackingRef, 80) : undefined;

      const isStageChange = Boolean(nextStage && nextStage !== order.currentStage);
      if (isStageChange) {
        const transitionCheck = isValidOrderTransition(order.currentStage, nextStage, auth.user.role);
        if (!transitionCheck.allowed) {
          return jsonResponse({ error: transitionCheck.reason || 'Transition not permitted.' }, 403);
        }
      }

      const nowIso = new Date().toISOString();
      const prevStage = order.currentStage;
      if (isStageChange) {
        order.currentStage = nextStage;
        order.batchNote = customNote || ORDER_STAGE_NOTES[nextStage] || `Status updated to ${nextStage}.`;
        if (nextStage === 'Cancelled') {
          order.cancellationReason = customNote || 'Cancelled by studio administration.';
          // Restore reserved stock when cancelling an order
          await store.restoreStock(
            order.items
              .filter((it) => Boolean(it.productId))
              .map((it) => ({ productId: it.productId as string, quantity: it.quantity }))
          );
        }
      } else if (customNote) {
        order.batchNote = customNote;
      }

      if (assignedToUpdate !== undefined) order.assignedTo = assignedToUpdate || undefined;
      if (courierTrackingUpdate !== undefined) order.courierTrackingRef = courierTrackingUpdate || undefined;
      if (paymentReferenceUpdate) order.paymentReference = paymentReferenceUpdate;

      if (
        paymentStatusUpdate &&
        ['pending', 'awaiting_payment', 'paid', 'failed'].includes(paymentStatusUpdate)
      ) {
        order.paymentStatus = paymentStatusUpdate as TrackedOrder['paymentStatus'];
      }

      const eventNote =
        customNote ||
        (paymentStatusUpdate === 'paid' && !isStageChange
          ? `Payment recorded as PAID${paymentReferenceUpdate ? ` (${paymentReferenceUpdate})` : ''}.`
          : ORDER_STAGE_NOTES[order.currentStage] || `Updated to ${order.currentStage}.`);

      order.auditHistory = [
        {
          timestamp: nowIso,
          status: order.currentStage,
          note: eventNote,
          actor: auth.user.role,
          actorEmail: auth.user.email,
        },
        ...(order.auditHistory || []),
      ];

      await store.updateOrder(order);

      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: 'order_status_updated',
        targetType: 'order',
        targetId: order.orderId,
        metadata: { from: prevStage, to: order.currentStage, paymentStatus: order.paymentStatus, note: eventNote },
        ipAddress: clientIp,
      });

      return jsonResponse({ order });
    }

    // POST /api/admin/orders/:orderId/refund (OWNER ONLY + Reauthentication required)
    const orderRefundMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/refund$/);
    if (orderRefundMatch && method === 'POST') {
      const denied = requireOwner();
      if (denied) return denied;

      const body = await readJsonBody(request);
      if (!(await requireReauth(body))) {
        return jsonResponse(
          { error: 'Reauthentication with owner password is required to issue refunds.' },
          403
        );
      }

      const orderId = decodeURIComponent(orderRefundMatch[1]);
      const order = await store.getOrderById(orderId);
      if (!order) return jsonResponse({ error: 'Order not found.' }, 404);

      const transition = isValidOrderTransition(order.currentStage, 'Refunded', 'owner');
      if (!transition.allowed) {
        return jsonResponse({ error: transition.reason }, 400);
      }

      const reason = sanitizeText(body.reason, 260) || 'Refund approved by store owner.';
      const nowIso = new Date().toISOString();
      order.currentStage = 'Refunded';
      order.paymentStatus = 'refunded';
      order.refundReason = reason;
      order.refundedAt = nowIso;
      order.batchNote = `${ORDER_STAGE_NOTES.Refunded} Reason: ${reason}`;
      order.auditHistory = [
        {
          timestamp: nowIso,
          status: 'Refunded',
          note: reason,
          actor: 'owner',
          actorEmail: auth.user.email,
        },
        ...(order.auditHistory || []),
      ];
      await store.updateOrder(order);

      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'order_refunded',
        targetType: 'order',
        targetId: order.orderId,
        metadata: { reason, amount: order.grandTotal },
        ipAddress: clientIp,
      });

      return jsonResponse({ order });
    }

    // POST /api/admin/products (OWNER ONLY — create a new catalogue product)
    if (pathname === '/api/admin/products' && method === 'POST') {
      const denied = requireOwner();
      if (denied) return denied;

      const body = await readJsonBody(request);
      const name = sanitizeText(body.name, 120);
      const sku = sanitizeText(body.sku, 40).toUpperCase();
      if (!name || !sku) {
        return jsonResponse({ error: 'Product name and SKU are required.' }, 400);
      }

      const slug =
        sanitizeText(body.slug, 100) ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      const packSize = Number(body.packSize) > 0 ? Math.round(Number(body.packSize)) : 1;
      const customerPrice =
        Number(body.customerPrice) >= 0 ? Math.round(Number(body.customerPrice)) : 0;
      const bulkRetailPrice =
        typeof body.bulkRetailPrice === 'number' && body.bulkRetailPrice >= 0
          ? Math.round(body.bulkRetailPrice)
          : null;

      const newProduct: ProductSeed = {
        ...INITIAL_PRODUCT_SEEDS[0],
        id: slug,
        sku,
        name,
        slug,
        category: (sanitizeText(body.category, 40) || 'coffee') as ProductSeed['category'],
        tierLabel: `Pack of ${packSize}`,
        packSize,
        packLabel: `Pack of ${packSize}`,
        customerPrice,
        bulkRetailPrice,
        bulkPriceUnspecified: bulkRetailPrice === null,
        priceConfirmed: Boolean(body.priceConfirmed) && customerPrice > 0,
        requiresClarification: !body.priceConfirmed || customerPrice <= 0,
        shortDescription: sanitizeText(body.shortDescription, 240) || `${name} (${packSize}-piece pack).`,
        detailedDescription:
          sanitizeText(body.detailedDescription, 600) || `${name} handcrafted in Visakhapatnam.`,
        stockQuantity: Number(body.stockQuantity) >= 0 ? Math.round(Number(body.stockQuantity)) : 0,
        publishState: body.publishState === 'published' ? 'published' : 'draft',
        isActive: body.publishState !== 'archived',
        featured: Boolean(body.featured),
        imageKey: (sanitizeText(body.imageKey, 50) || 'berryWhiteChocolate') as ProductSeed['imageKey'],
        bulkThresholdPacks:
          typeof body.bulkThresholdPacks === 'number' && body.bulkThresholdPacks > 0
            ? Math.round(body.bulkThresholdPacks)
            : null,
        seasonalNote: sanitizeText(body.seasonalNote, 120) || undefined,
      };

      await store.upsertProduct(newProduct);
      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'product_created',
        targetType: 'product',
        targetId: newProduct.id,
        metadata: { sku, name, customerPrice },
        ipAddress: clientIp,
      });
      return jsonResponse({ product: newProduct }, 201);
    }

    // PATCH /api/admin/products/:id (Owner: full edit; Manager: stockQuantity ONLY)
    const productMatch = pathname.match(/^\/api\/admin\/products\/([^/]+)$/);
    if (productMatch && method === 'PATCH') {
      const productId = decodeURIComponent(productMatch[1]);
      const target = await store.getProductById(productId);
      if (!target) return jsonResponse({ error: 'Product not found.' }, 404);

      const body = await readJsonBody(request);

      if (!isOwner) {
        // Manager may ONLY update stockQuantity
        const disallowedKeys = Object.keys(body).filter((k) => k !== 'stockQuantity');
        if (disallowedKeys.length > 0) {
          return jsonResponse(
            {
              error:
                'Managers may only update stock quantities. Pricing, descriptions, and archive states require Owner privileges.',
            },
            403
          );
        }
      }

      const prevCust = target.customerPrice;
      const prevBulk = target.bulkRetailPrice;

      if (typeof body.stockQuantity === 'number' && body.stockQuantity >= 0) {
        target.stockQuantity = Math.round(body.stockQuantity);
      }

      if (isOwner) {
        if (typeof body.name === 'string' && body.name.trim()) {
          target.name = sanitizeText(body.name, 120);
        }
        if (typeof body.category === 'string' && body.category.trim()) {
          target.category = sanitizeText(body.category, 40) as ProductSeed['category'];
        }
        if (typeof body.customerPrice === 'number' && body.customerPrice >= 0) {
          target.customerPrice = Math.round(body.customerPrice);
        }
        if (body.bulkRetailPrice === null) {
          target.bulkRetailPrice = null;
          target.bulkPriceUnspecified = true;
        } else if (typeof body.bulkRetailPrice === 'number' && body.bulkRetailPrice >= 0) {
          target.bulkRetailPrice = Math.round(body.bulkRetailPrice);
          target.bulkPriceUnspecified = false;
        }
        if (typeof body.packSize === 'number' && body.packSize > 0) {
          target.packSize = Math.round(body.packSize);
          target.packLabel = `Pack of ${target.packSize}`;
        }
        if (body.bulkThresholdPacks === null) {
          target.bulkThresholdPacks = null;
        } else if (typeof body.bulkThresholdPacks === 'number' && body.bulkThresholdPacks > 0) {
          target.bulkThresholdPacks = Math.round(body.bulkThresholdPacks);
        }
        if (typeof body.seasonalNote === 'string') {
          target.seasonalNote = sanitizeText(body.seasonalNote, 120) || undefined;
        }
        if (typeof body.priceConfirmed === 'boolean') {
          target.priceConfirmed = body.priceConfirmed;
        }
        if (typeof body.requiresClarification === 'boolean') {
          target.requiresClarification = body.requiresClarification;
        }
        if (
          body.publishState === 'published' ||
          body.publishState === 'draft' ||
          body.publishState === 'archived'
        ) {
          target.publishState = body.publishState;
          target.isActive = body.publishState !== 'archived';
        }
        if (typeof body.shortDescription === 'string') {
          target.shortDescription = sanitizeText(body.shortDescription, 240);
        }
      }

      await store.upsertProduct(target);

      if (prevCust !== target.customerPrice || prevBulk !== target.bulkRetailPrice) {
        await store.recordPriceHistory({
          id: `ph-${Date.now()}-${randomHex(3)}`,
          productId: target.id,
          previousCustomerPrice: prevCust,
          newCustomerPrice: target.customerPrice,
          previousBulkPrice: prevBulk,
          newBulkPrice: target.bulkRetailPrice,
          changedByEmail: auth.user.email,
          createdAt: new Date().toISOString(),
        });
      }

      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: 'product_updated',
        targetType: 'product',
        targetId: target.id,
        metadata: body,
        ipAddress: clientIp,
      });
      return jsonResponse({ product: target });
    }

    // POST /api/admin/products/import (OWNER ONLY)
    if (pathname === '/api/admin/products/import' && method === 'POST') {
      const denied = requireOwner();
      if (denied) return denied;

      const body = await readJsonBody(request);
      const format = body.format === 'json' ? 'json' : 'csv';
      const rawPayload = typeof body.data === 'string' ? body.data : '';
      if (!rawPayload.trim()) {
        return jsonResponse({ error: 'Import payload cannot be empty.' }, 400);
      }

      let importedItems: Partial<ProductSeed>[] = [];
      if (format === 'json') {
        try {
          const parsed = JSON.parse(rawPayload);
          importedItems = Array.isArray(parsed) ? parsed : [];
        } catch {
          return jsonResponse({ error: 'Invalid JSON format.' }, 400);
        }
      } else {
        importedItems = parseProductsCsv(rawPayload) as Partial<ProductSeed>[];
      }

      if (importedItems.length === 0) {
        return jsonResponse({ error: 'No valid product rows detected.' }, 400);
      }

      let updatedCount = 0;
      let addedCount = 0;

      for (const row of importedItems) {
        const existing = row.id ? await store.getProductById(row.id) : null;
        if (existing) {
          if (row.name) existing.name = sanitizeText(row.name, 120);
          if (typeof row.customerPrice === 'number' && row.customerPrice > 0) {
            existing.customerPrice = row.customerPrice;
          }
          if (typeof row.bulkRetailPrice === 'number' && row.bulkRetailPrice >= 0) {
            existing.bulkRetailPrice = row.bulkRetailPrice;
            existing.bulkPriceUnspecified = false;
          }
          if (typeof row.stockQuantity === 'number' && row.stockQuantity >= 0) {
            existing.stockQuantity = row.stockQuantity;
          }
          await store.upsertProduct(existing);
          updatedCount++;
        } else {
          const id = row.id || `imp-${Date.now()}-${randomHex(3)}`;
          const packSize = Number(row.packSize) > 0 ? Number(row.packSize) : 1;
          await store.upsertProduct({
            ...INITIAL_PRODUCT_SEEDS[0],
            id,
            sku: sanitizeText(row.sku, 40) || `CBA-IMP-${randomHex(2).toUpperCase()}`,
            name: sanitizeText(row.name, 120) || 'Imported Chocolate Pack',
            slug: sanitizeText(row.slug, 100) || id,
            packSize,
            packLabel: `Pack of ${packSize}`,
            customerPrice: Number(row.customerPrice) > 0 ? Number(row.customerPrice) : 0,
            bulkRetailPrice:
              typeof row.bulkRetailPrice === 'number' ? row.bulkRetailPrice : null,
            bulkPriceUnspecified: typeof row.bulkRetailPrice !== 'number',
            stockQuantity: Number(row.stockQuantity) >= 0 ? Number(row.stockQuantity) : 0,
            publishState: 'draft',
            priceConfirmed: false,
          });
          addedCount++;
        }
      }

      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'products_imported',
        targetType: 'catalog',
        metadata: { updatedCount, addedCount },
        ipAddress: clientIp,
      });

      const products = await store.listProducts(true);
      return jsonResponse({ ok: true, updatedCount, addedCount, products });
    }

    // POST /api/admin/portal-notifications/:id/read (Owner & Manager)
    const pNotifMatch = pathname.match(/^\/api\/admin\/portal-notifications\/([^/]+)\/read$/);
    if (pNotifMatch && method === 'POST') {
      await store.markPortalNotificationRead(decodeURIComponent(pNotifMatch[1]));
      return jsonResponse({ ok: true });
    }

    // PATCH /api/admin/grievances/:ticketId (Owner & Manager)
    const grvMatch = pathname.match(/^\/api\/admin\/grievances\/([^/]+)$/);
    if (grvMatch && method === 'PATCH') {
      const ticketId = decodeURIComponent(grvMatch[1]);
      const grv = await store.getGrievanceByTicket(ticketId);
      if (!grv) return jsonResponse({ error: 'Enquiry ticket not found.' }, 404);

      const body = await readJsonBody(request);
      if (body.status === 'open' || body.status === 'under_review' || body.status === 'resolved') {
        grv.status = body.status;
      }
      if (typeof body.resolutionNote === 'string') {
        grv.resolutionNote = sanitizeText(body.resolutionNote, 400);
      }
      await store.updateGrievance(grv);
      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: 'enquiry_updated',
        targetType: 'grievance',
        targetId: grv.ticketId,
        metadata: { status: grv.status },
        ipAddress: clientIp,
      });
      return jsonResponse({ grievance: grv });
    }

    // POST /api/admin/staff/invite (OWNER ONLY)
    if (pathname === '/api/admin/staff/invite' && method === 'POST') {
      const denied = requireOwner();
      if (denied) return denied;

      const body = await readJsonBody(request);
      const email = sanitizeText(body.email, 120).toLowerCase();
      const role: StaffRole = body.role === 'owner' ? 'owner' : 'manager';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ error: 'Provide a valid staff email address.' }, 400);
      }
      const existing = await store.getStaffByEmail(email);
      if (existing) {
        return jsonResponse({ error: 'Staff member with this email already exists.' }, 409);
      }

      const rawInviteToken = randomHex(24);
      const tokenHash = await sha256Hex(rawInviteToken);
      const now = Date.now();
      const invitation = {
        id: `inv-${randomHex(6)}`,
        email,
        role,
        tokenHash,
        invitedBy: auth.user.email,
        expiresAt: new Date(now + 48 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date(now).toISOString(),
      };
      await store.createInvitation(invitation);

      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'staff_invited',
        targetType: 'staff_invitation',
        targetId: invitation.id,
        metadata: { email, role },
        ipAddress: clientIp,
      });

      return jsonResponse(
        {
          invitation: {
            id: invitation.id,
            email: invitation.email,
            role: invitation.role,
            expiresAt: invitation.expiresAt,
          },
          inviteToken: rawInviteToken,
        },
        201
      );
    }

    // PATCH /api/admin/staff/:id (OWNER ONLY — activate/deactivate staff)
    const staffMatch = pathname.match(/^\/api\/admin\/staff\/([^/]+)$/);
    if (staffMatch && method === 'PATCH') {
      const denied = requireOwner();
      if (denied) return denied;

      const targetId = decodeURIComponent(staffMatch[1]);
      if (targetId === auth.user.id) {
        return jsonResponse({ error: 'Owner cannot deactivate their own active account.' }, 400);
      }
      const target = await store.getStaffById(targetId);
      if (!target) return jsonResponse({ error: 'Staff account not found.' }, 404);

      const body = await readJsonBody(request);
      if (typeof body.isActive === 'boolean') {
        target.isActive = body.isActive;
        if (!target.isActive) {
          await store.revokeAllSessionsForUser(target.id);
        }
      }
      await store.saveStaffUser(target);
      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: target.isActive ? 'staff_reactivated' : 'staff_deactivated',
        targetType: 'staff_user',
        targetId: target.id,
        ipAddress: clientIp,
      });
      return jsonResponse({
        staff: {
          id: target.id,
          email: target.email,
          displayName: target.displayName,
          role: target.role,
          isActive: target.isActive,
        },
      });
    }

    // POST /api/admin/sessions/revoke (OWNER ONLY + Reauthentication required)
    if (pathname === '/api/admin/sessions/revoke' && method === 'POST') {
      const denied = requireOwner();
      if (denied) return denied;

      const body = await readJsonBody(request);
      if (!(await requireReauth(body))) {
        return jsonResponse(
          { error: 'Reauthentication with owner password is required to revoke sessions.' },
          403
        );
      }

      const sessionId = sanitizeText(body.sessionId, 80);
      const staffUserId = sanitizeText(body.staffUserId, 80);
      if (sessionId) {
        await store.revokeSession(sessionId);
      } else if (staffUserId) {
        await store.revokeAllSessionsForUser(staffUserId);
      } else {
        await store.revokeAllSessions();
      }

      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'sessions_revoked',
        targetType: 'staff_session',
        targetId: sessionId || staffUserId || 'all',
        ipAddress: clientIp,
      });
      return jsonResponse({ ok: true });
    }

    // POST/DELETE /api/admin/notification-recipients (OWNER ONLY)
    if (pathname === '/api/admin/notification-recipients' && method === 'POST') {
      const denied = requireOwner();
      if (denied) return denied;

      const body = await readJsonBody(request);
      const channel = sanitizeText(body.channel, 20) as NotificationChannel;
      const label = sanitizeText(body.label, 80);
      const destination = sanitizeText(body.destination, 140);
      if (!['email', 'sms', 'whatsapp', 'push'].includes(channel) || !label || !destination) {
        return jsonResponse({ error: 'Valid channel, label, and destination are required.' }, 400);
      }
      const recipient: NotificationRecipient = {
        id: `nrec-${randomHex(6)}`,
        staffUserId: sanitizeText(body.staffUserId, 80) || undefined,
        label,
        channel,
        destination,
        verified: Boolean(body.verified),
        isActive: body.isActive !== false,
        createdAt: new Date().toISOString(),
      };
      await store.saveNotificationRecipient(recipient);
      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'notification_recipient_saved',
        targetType: 'notification_recipient',
        targetId: recipient.id,
        metadata: { channel, verified: recipient.verified },
        ipAddress: clientIp,
      });
      return jsonResponse({ recipient }, 201);
    }

    const nrecDeleteMatch = pathname.match(/^\/api\/admin\/notification-recipients\/([^/]+)$/);
    if (nrecDeleteMatch && method === 'DELETE') {
      const denied = requireOwner();
      if (denied) return denied;
      const id = decodeURIComponent(nrecDeleteMatch[1]);
      await store.deleteNotificationRecipient(id);
      return jsonResponse({ ok: true });
    }

    // POST /api/admin/outbox/:id/retry (OWNER ONLY — manual retry of failed/disabled notification)
    const outboxRetryMatch = pathname.match(/^\/api\/admin\/outbox\/([^/]+)\/retry$/);
    if (outboxRetryMatch && method === 'POST') {
      const denied = requireOwner();
      if (denied) return denied;
      const jobId = decodeURIComponent(outboxRetryMatch[1]);
      const job = await store.getOutboxJobById(jobId);
      if (!job) return jsonResponse({ error: 'Outbox job not found.' }, 404);

      job.deliveryStatus = 'pending';
      job.attempts = 0;
      job.nextRetryAt = new Date().toISOString();
      job.lastError = undefined;
      job.updatedAt = new Date().toISOString();
      await store.updateOutboxJob(job);

      const summary = await processNotificationOutbox({
        store,
        config: effectiveConfig,
        env,
        dispatcher: options.outboxDispatcher,
      });

      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'outbox_job_retried',
        targetType: 'notification_outbox',
        targetId: job.id,
        ipAddress: clientIp,
      });

      const refreshed = await store.getOutboxJobById(jobId);
      return jsonResponse({ job: refreshed, summary });
    }

    // PATCH /api/admin/certificates/:id (OWNER ONLY)
    const certMatch = pathname.match(/^\/api\/admin\/certificates\/([^/]+)$/);
    if (certMatch && method === 'PATCH') {
      const denied = requireOwner();
      if (denied) return denied;
      const certId = decodeURIComponent(certMatch[1]);
      const certs = await store.listCertificates();
      const cert = certs.find((c) => c.id === certId);
      if (!cert) return jsonResponse({ error: 'Certificate not found.' }, 404);

      const body = await readJsonBody(request);
      if (typeof body.registrationNumber === 'string') {
        cert.registrationNumber = sanitizeText(body.registrationNumber, 80);
      }
      if (typeof body.issueDate === 'string') cert.issueDate = sanitizeText(body.issueDate, 30);
      if (typeof body.expiryDate === 'string') cert.expiryDate = sanitizeText(body.expiryDate, 30);
      if (
        body.verificationStatus === 'pending_upload' ||
        body.verificationStatus === 'pending_verification' ||
        body.verificationStatus === 'verified'
      ) {
        cert.verificationStatus = body.verificationStatus;
      }
      if (typeof body.redactedForPublic === 'boolean') {
        cert.redactedForPublic = body.redactedForPublic;
      }
      await store.saveCertificate(cert);
      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'certificate_updated',
        targetType: 'certificate',
        targetId: cert.id,
        ipAddress: clientIp,
      });
      return jsonResponse({ certificate: cert });
    }

    // PATCH /api/admin/config (OWNER ONLY)
    if (pathname === '/api/admin/config' && method === 'PATCH') {
      const denied = requireOwner();
      if (denied) return denied;

      const body = await readJsonBody(request);
      const next: BusinessConfig = {
        ...storedConfig,
        featureFlags: { ...storedConfig.featureFlags },
      };

      if (
        body.releaseMode === 'development' ||
        body.releaseMode === 'production_preview' ||
        body.releaseMode === 'live_commercial'
      ) {
        next.releaseMode = body.releaseMode;
      }
      if (body.bulkMinPacks === null) {
        next.bulkMinPacks = null;
      } else if (typeof body.bulkMinPacks === 'number' && body.bulkMinPacks > 0) {
        next.bulkMinPacks = Math.round(body.bulkMinPacks);
      }
      if (body.localDeliveryFee === null) {
        next.localDeliveryFee = null;
      } else if (typeof body.localDeliveryFee === 'number' && body.localDeliveryFee >= 0) {
        next.localDeliveryFee = Math.round(body.localDeliveryFee);
      }
      if (body.freeDeliveryThreshold === null) {
        next.freeDeliveryThreshold = null;
      } else if (typeof body.freeDeliveryThreshold === 'number' && body.freeDeliveryThreshold >= 0) {
        next.freeDeliveryThreshold = Math.round(body.freeDeliveryThreshold);
      }
      if (body.minOrderValue === null) {
        next.minOrderValue = null;
      } else if (typeof body.minOrderValue === 'number' && body.minOrderValue >= 0) {
        next.minOrderValue = Math.round(body.minOrderValue);
      }
      if (typeof body.codEnabled === 'boolean') {
        next.codEnabled = body.codEnabled;
      }
      if (body.codMaxAmount === null) {
        next.codMaxAmount = null;
      } else if (typeof body.codMaxAmount === 'number' && body.codMaxAmount > 0) {
        next.codMaxAmount = Math.round(body.codMaxAmount);
      }
      if (typeof body.businessPhone === 'string' && body.businessPhone.trim()) {
        next.businessPhone = formatIndianDisplayPhone(sanitizeText(body.businessPhone, 30));
      }
      if (typeof body.whatsappNumber === 'string' && body.whatsappNumber.replace(/\D/g, '').length >= 10) {
        next.whatsappNumber = body.whatsappNumber.replace(/\D/g, '');
        next.whatsappUrl = `https://wa.me/${next.whatsappNumber}`;
      }
      if (typeof body.openingHours === 'string' && body.openingHours.trim()) {
        next.openingHours = sanitizeText(body.openingHours, 80);
      }
      if (typeof body.ownerEmail === 'string') {
        const cleanEmail = sanitizeText(body.ownerEmail, 120).toLowerCase();
        if (!cleanEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          next.ownerEmail = cleanEmail;
          next.emailConfirmed = Boolean(cleanEmail);
        }
      }
      if (typeof body.holidayNotice === 'string') {
        next.holidayNotice = sanitizeText(body.holidayNotice, 200);
      }
      if (Array.isArray(body.serviceablePincodes)) {
        next.serviceablePincodes = body.serviceablePincodes
          .map((p: unknown) => sanitizeText(p, 10))
          .filter((p: string) => /^\d{6}$/.test(p));
      }
      if (body.featureFlags && typeof body.featureFlags === 'object') {
        const ff = body.featureFlags as Partial<BusinessConfig['featureFlags']>;
        next.featureFlags = {
          ...next.featureFlags,
          ...ff,
        };
      }

      await store.saveConfig(next);
      await logAdminAudit(store, {
        actorUserId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: 'owner',
        action: 'store_config_updated',
        targetType: 'config',
        metadata: { releaseMode: next.releaseMode, featureFlags: next.featureFlags },
        ipAddress: clientIp,
      });

      return jsonResponse({ config: buildEffectiveConfig(next, env) });
    }

    return jsonResponse({ error: 'Admin endpoint not found.' }, 404);
  }

  return jsonResponse({ error: 'API endpoint not found.' }, 404);
}
