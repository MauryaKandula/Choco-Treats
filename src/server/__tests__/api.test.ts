import { describe, expect, it } from 'vitest';
import { ApiEnv, ApiOptions, handleApiRequest } from '../coreApi.ts';
import { MemoryFileStore } from '../storage.ts';
import { generateTotpCode, hmacSha256Hex } from '../crypto.ts';
import { processNotificationOutbox } from '../notifications.ts';
import { buildOrderDocumentHtml, resolveCustomerDocumentKind } from '../../utils/invoice.ts';
import { DEFAULT_BUSINESS_CONFIG } from '../../data/catalogSeed.ts';

function makeEnv(overrides: Partial<ApiEnv> = {}): ApiEnv {
  return {
    APP_URL: 'https://chocobyammu.com',
    RELEASE_MODE: 'live_commercial',
    BUSINESS_ORDER_PHONE: '+918977927589',
    BUSINESS_WHATSAPP_NUMBER: '918977927589',
    BUSINESS_OWNER_EMAIL: '',
    OWNER_BOOTSTRAP_TOKEN: 'test-bootstrap-secret-99999',
    SESSION_SECRET: 'test-session-secret-abcdef123456',
    INTERNAL_CRON_SECRET: 'test-cron-secret-77777',
    ENABLE_COMMERCIAL_ORDERING: 'true',
    ENABLE_ONLINE_PAYMENTS: 'false',
    ENABLE_LIVE_EMAIL: 'false',
    ENABLE_LIVE_SMS: 'false',
    ENABLE_AUTOMATED_WHATSAPP: 'false',
    ENABLE_PUBLIC_CERTIFICATES: 'false',
    ENABLE_EXPERIMENTAL_PRODUCTS: 'false',
    MAINTENANCE_MODE: 'false',
    ...overrides,
  };
}

function makeReq(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
    cookie?: string;
  } = {}
): Request {
  const headers = new Headers(options.headers || {});
  if (options.cookie) headers.set('Cookie', options.cookie);
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Origin', 'https://chocobyammu.com');
  return new Request(`https://chocobyammu.com${path}`, {
    method: options.method || 'GET',
    headers,
    body:
      options.body !== undefined
        ? typeof options.body === 'string'
          ? options.body
          : JSON.stringify(options.body)
        : undefined,
  });
}

function callApi(
  req: Request,
  store: MemoryFileStore,
  env: ApiEnv,
  extraOptions: Partial<ApiOptions> = {}
) {
  return handleApiRequest(req, env, store, {
    runtime: 'test',
    clientIp: '127.0.0.1',
    ...extraOptions,
  });
}

function extractSessionCookie(res: Response): string {
  const raw = res.headers.get('Set-Cookie') || '';
  return raw.split(';')[0];
}

describe('Choco by Ammu Shared API Core (Express & Cloudflare Functions Parity)', () => {
  it('enforces safe pre-launch defaults when commercial ordering is disabled', async () => {
    const store = new MemoryFileStore();
    const preLaunchEnv = makeEnv({
      RELEASE_MODE: 'production_preview',
      ENABLE_COMMERCIAL_ORDERING: 'false',
    });

    const cfgRes = await callApi(makeReq('/api/config'), store, preLaunchEnv);
    expect(cfgRes.status).toBe(200);
    const cfg = await cfgRes.json();
    expect(cfg.config.releaseMode).toBe('production_preview');
    expect(cfg.config.featureFlags.enableCommercialOrdering).toBe(false);
    expect(cfg.config.featureFlags.enableLiveEmail).toBe(false);
    expect(cfg.config.ownerEmail).toBe('chocobyammu@gmail.com');

    const ordRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Aarav',
          phone: '9876543210',
          policyAccepted: true,
          fulfillmentType: 'pickup',
          locality: 'MVP Colony',
          items: [{ productId: 'berry-white-chocolate', quantity: 1 }],
        },
      }),
      store,
      preLaunchEnv
    );
    expect(ordRes.status).toBe(403);
  });

  it('recomputes pack totals server-side, rejects unconfirmed 50-pc coffee pack, enforces idempotency & stock exhaustion, and protects tracking', async () => {
    const store = new MemoryFileStore();
    const env = makeEnv();

    // 1. Reject clarification-pending 50-pc Coffee pack
    const unconfirmedRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Sneha',
          phone: '9876543210',
          policyAccepted: true,
          fulfillmentType: 'pickup',
          locality: 'Seethammadhara',
          items: [{ productId: 'coffee-50-pack', quantity: 1 }],
        },
      }),
      store,
      env
    );
    expect(unconfirmedRes.status).toBe(400);

    // 2. Create verified order (client attempts to spoof price=1, server ignores and charges ₹260)
    const createBody = {
      customerName: 'Priya Sharma',
      phone: '+91 98765 43210',
      policyAccepted: true,
          fulfillmentType: 'pickup',
      locality: 'MVP Colony, Visakhapatnam',
      requiredDate: '2026-12-25',
      items: [
        { productId: 'berry-white-chocolate', quantity: 2, unitPrice: 1 }, // 2 * ₹100 = ₹200
        { productId: 'dry-fruits-chocolate', quantity: 1, unitPrice: 1 }, // 1 * ₹60 = ₹60
      ],
      giftCard: {
        enabled: true,
        occasion: 'Birthday',
        recipientName: 'Meera',
        senderName: 'Priya',
        message: 'Enjoy these handmade chocolates!',
        theme: 'cocoa-gold',
      },
    };

    const res1 = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': 'idem-order-1' },
        body: createBody,
      }),
      store,
      env
    );
    expect(res1.status).toBe(201);
    const data1 = await res1.json();
    expect(data1.order.subtotal).toBe(260);
    expect(data1.order.grandTotal).toBe(260);
    expect(data1.order.currentStage).toBe('Pending');
    expect(data1.order.orderId).toMatch(/^CBA-/);
    expect(data1.order.trackingToken).toBeTruthy();

    // 3. Idempotent duplicate returns exact same order without deducting stock twice
    const resDup = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': 'idem-order-1' },
        body: createBody,
      }),
      store,
      env
    );
    expect(resDup.status).toBe(200);
    const dataDup = await resDup.json();
    expect(dataDup.idempotentReplay).toBe(true);
    expect(dataDup.order.orderId).toBe(data1.order.orderId);

    // Stock deducted once: berry-white started at 40 -> 38
    const productAfter = await store.getProductById('berry-white-chocolate');
    expect(productAfter?.stockQuantity).toBe(38);

    // 4. Stock exhaustion check returns 409 Conflict
    const overStockRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          ...createBody,
          items: [{ productId: 'berry-white-chocolate', quantity: 500 }],
        },
      }),
      store,
      env
    );
    expect(overStockRes.status).toBe(409);

    // 5. Verified customer tracking: unauthorized blocked, wrong phoneLast4 blocked, valid succeeds with masked phone
    const unauthTrack = await callApi(
      makeReq('/api/orders/track', {
        method: 'POST',
        body: { orderId: data1.order.orderId },
      }),
      store,
      env
    );
    expect(unauthTrack.status).toBe(401);

    const wrongTrack = await callApi(
      makeReq('/api/orders/track', {
        method: 'POST',
        body: { orderId: data1.order.orderId, phoneLast4: '0000' },
      }),
      store,
      env
    );
    expect(wrongTrack.status).toBe(403);

    const validTrack = await callApi(
      makeReq('/api/orders/track', {
        method: 'POST',
        body: { orderId: data1.order.orderId, phoneLast4: '3210' },
      }),
      store,
      env
    );
    expect(validTrack.status).toBe(200);
    const tracked = await validTrack.json();
    expect(tracked.order.orderId).toBe(data1.order.orderId);
    expect(tracked.order.phone).toContain('3210');
    expect(tracked.order.phone).toContain('•');

    // 6. Durable notification outbox & portal notification created atomically with order
    const portalAlerts = await store.listPortalNotifications(10);
    expect(portalAlerts.length).toBeGreaterThanOrEqual(1);
    expect(portalAlerts[0].orderId).toBe(data1.order.orderId);
  });

  it('enforces gated Owner Bootstrap, TOTP MFA, recovery codes, CSRF, Manager RBAC boundaries, and reauth refunds', async () => {
    const store = new MemoryFileStore();
    const env = makeEnv();

    // 1. Bootstrap fails without valid server OWNER_BOOTSTRAP_TOKEN
    const badBoot = await callApi(
      makeReq('/api/admin/bootstrap', {
        method: 'POST',
        body: {
          bootstrapToken: 'wrong-token',
          email: 'owner@chocobyammu.com',
          displayName: 'Amanya',
          password: 'SuperStrongOwnerPassword!2026',
        },
      }),
      store,
      env
    );
    expect(badBoot.status).toBe(403);

    // 2. Valid single-use owner provisioning succeeds and returns TOTP secret + 8 recovery codes
    const goodBoot = await callApi(
      makeReq('/api/admin/bootstrap', {
        method: 'POST',
        body: {
          bootstrapToken: env.OWNER_BOOTSTRAP_TOKEN,
          email: 'owner@chocobyammu.com',
          displayName: 'Amanya',
          password: 'SuperStrongOwnerPassword!2026',
        },
      }),
      store,
      env
    );
    expect(goodBoot.status).toBe(201);
    const bootData = await goodBoot.json();
    expect(bootData.user.role).toBe('owner');
    expect(bootData.mfaSetup.totpSecret).toBeTruthy();
    expect(bootData.mfaSetup.recoveryCodes).toHaveLength(8);
    const ownerCookie = extractSessionCookie(goodBoot);
    const ownerCsrf = bootData.csrfToken;

    // 3. Second bootstrap attempt is permanently blocked (409)
    const secondBoot = await callApi(
      makeReq('/api/admin/bootstrap', {
        method: 'POST',
        body: {
          bootstrapToken: env.OWNER_BOOTSTRAP_TOKEN,
          email: 'attacker@example.com',
          displayName: 'Attacker',
          password: 'AnotherStrongPassword!2026',
        },
      }),
      store,
      env
    );
    expect(secondBoot.status).toBe(409);

    // 4. Login with valid live RFC 6238 TOTP code succeeds; wrong TOTP rejected
    const badMfaLogin = await callApi(
      makeReq('/api/admin/login', {
        method: 'POST',
        body: {
          email: 'owner@chocobyammu.com',
          password: 'SuperStrongOwnerPassword!2026',
          totpCode: '000000',
        },
      }),
      store,
      env
    );
    expect(badMfaLogin.status).toBe(401);

    const liveTotp = await generateTotpCode(bootData.mfaSetup.totpSecret);
    const goodLogin = await callApi(
      makeReq('/api/admin/login', {
        method: 'POST',
        body: {
          email: 'owner@chocobyammu.com',
          password: 'SuperStrongOwnerPassword!2026',
          totpCode: liveTotp,
        },
      }),
      store,
      env
    );
    expect(goodLogin.status).toBe(200);

    // 5. Login with single-use recovery code succeeds once, then fails on replay
    const oneRecoveryCode = bootData.mfaSetup.recoveryCodes[0];
    const recLogin1 = await callApi(
      makeReq('/api/admin/login', {
        method: 'POST',
        body: {
          email: 'owner@chocobyammu.com',
          password: 'SuperStrongOwnerPassword!2026',
          recoveryCode: oneRecoveryCode,
        },
      }),
      store,
      env
    );
    expect(recLogin1.status).toBe(200);

    const recLoginReplay = await callApi(
      makeReq('/api/admin/login', {
        method: 'POST',
        body: {
          email: 'owner@chocobyammu.com',
          password: 'SuperStrongOwnerPassword!2026',
          recoveryCode: oneRecoveryCode,
        },
      }),
      store,
      env
    );
    expect(recLoginReplay.status).toBe(401);

    // 6. CSRF check blocks mutating admin call without X-CSRF-Token
    const noCsrfRes = await callApi(
      makeReq('/api/admin/staff/invite', {
        method: 'POST',
        cookie: ownerCookie,
        body: { email: 'manager@chocobyammu.com', role: 'manager' },
      }),
      store,
      env
    );
    expect(noCsrfRes.status).toBe(403);

    // 7. Owner invites a Manager
    const inviteRes = await callApi(
      makeReq('/api/admin/staff/invite', {
        method: 'POST',
        cookie: ownerCookie,
        headers: { 'X-CSRF-Token': ownerCsrf },
        body: { email: 'manager@chocobyammu.com', role: 'manager' },
      }),
      store,
      env
    );
    expect(inviteRes.status).toBe(201);
    const { inviteToken } = await inviteRes.json();

    // 8. Manager accepts invite with mandatory MFA
    const acceptRes = await callApi(
      makeReq('/api/admin/accept-invite', {
        method: 'POST',
        body: {
          inviteToken,
          displayName: 'Kitchen Manager',
          password: 'ManagerStrongPassword!2026',
        },
      }),
      store,
      env
    );
    expect(acceptRes.status).toBe(201);
    const mgrData = await acceptRes.json();
    const mgrCookie = extractSessionCookie(acceptRes);
    const mgrCsrf = mgrData.csrfToken;
    expect(mgrData.user.role).toBe('manager');

    // 9. Manager CAN update stockQuantity, CANNOT edit price or settings
    const mgrStockOk = await callApi(
      makeReq('/api/admin/products/berry-white-chocolate', {
        method: 'PATCH',
        cookie: mgrCookie,
        headers: { 'X-CSRF-Token': mgrCsrf },
        body: { stockQuantity: 25 },
      }),
      store,
      env
    );
    expect(mgrStockOk.status).toBe(200);

    const mgrPriceBlocked = await callApi(
      makeReq('/api/admin/products/berry-white-chocolate', {
        method: 'PATCH',
        cookie: mgrCookie,
        headers: { 'X-CSRF-Token': mgrCsrf },
        body: { customerPrice: 5 },
      }),
      store,
      env
    );
    expect(mgrPriceBlocked.status).toBe(403);

    const mgrConfigBlocked = await callApi(
      makeReq('/api/admin/config', {
        method: 'PATCH',
        cookie: mgrCookie,
        headers: { 'X-CSRF-Token': mgrCsrf },
        body: { holidayNotice: 'Unauthorized' },
      }),
      store,
      env
    );
    expect(mgrConfigBlocked.status).toBe(403);

    // 10. Create an order and test Manager allowed transition vs Owner-only refund + reauth
    const orderRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Karthik',
          phone: '9123456789',
          policyAccepted: true,
          fulfillmentType: 'pickup',
          locality: 'Waltair',
          items: [{ productId: 'plain-chocolate-lollipop', quantity: 1 }],
        },
      }),
      store,
      env
    );
    const { order } = await orderRes.json();

    for (const nextStage of ['Confirmed', 'Preparing', 'Ready', 'Delivered']) {
      const r = await callApi(
        makeReq(`/api/admin/orders/${order.orderId}/status`, {
          method: 'PATCH',
          cookie: mgrCookie,
          headers: { 'X-CSRF-Token': mgrCsrf },
          body: { status: nextStage },
        }),
        store,
        env
      );
      expect(r.status).toBe(200);
    }

    // Manager blocked from refunding (403)
    const mgrRefundBlocked = await callApi(
      makeReq(`/api/admin/orders/${order.orderId}/refund`, {
        method: 'POST',
        cookie: mgrCookie,
        headers: { 'X-CSRF-Token': mgrCsrf },
        body: { reauthPassword: 'ManagerStrongPassword!2026', reason: 'test' },
      }),
      store,
      env
    );
    expect(mgrRefundBlocked.status).toBe(403);

    // Owner blocked without valid reauth password (403), succeeds with valid reauth password (200)
    const ownerRefundBadReauth = await callApi(
      makeReq(`/api/admin/orders/${order.orderId}/refund`, {
        method: 'POST',
        cookie: ownerCookie,
        headers: { 'X-CSRF-Token': ownerCsrf },
        body: { reauthPassword: 'wrong-password', reason: 'Damaged box' },
      }),
      store,
      env
    );
    expect(ownerRefundBadReauth.status).toBe(403);

    const ownerRefundOk = await callApi(
      makeReq(`/api/admin/orders/${order.orderId}/refund`, {
        method: 'POST',
        cookie: ownerCookie,
        headers: { 'X-CSRF-Token': ownerCsrf },
        body: { reauthPassword: 'SuperStrongOwnerPassword!2026', reason: 'Damaged box' },
      }),
      store,
      env
    );
    expect(ownerRefundOk.status).toBe(200);
    const refunded = await ownerRefundOk.json();
    expect(refunded.order.currentStage).toBe('Refunded');
    expect(refunded.order.paymentStatus).toBe('refunded');
  });

  it('handles notification outbox retry backoff, disabled channel safety, and duplicate prevention', async () => {
    const store = new MemoryFileStore();
    const env = makeEnv({
      ENABLE_LIVE_EMAIL: 'true',
      EMAIL_API_KEY: 're_test_key',
      EMAIL_FROM: 'orders@chocobyammu.com',
      BUSINESS_OWNER_EMAIL: 'verified-owner@chocobyammu.com',
    });

    await store.saveNotificationRecipient({
      id: 'nrec-email-1',
      label: 'Owner Verified Email',
      channel: 'email',
      destination: 'verified-owner@chocobyammu.com',
      verified: true,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    let callCount = 0;
    const failingThenSucceedingDispatcher = async () => {
      callCount++;
      if (callCount === 1) {
        return { ok: false, provider: 'resend-test', error: 'Simulated temporary 502' };
      }
      return { ok: true, provider: 'resend-test', providerReference: 'msg_12345' };
    };

    const ordRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Divya',
          phone: '9988776655',
          policyAccepted: true,
          fulfillmentType: 'pickup',
          locality: 'Beach Road',
          items: [{ productId: 'white-chocolate-strips', quantity: 1 }],
        },
      }),
      store,
      env,
      { outboxDispatcher: failingThenSucceedingDispatcher }
    );
    expect(ordRes.status).toBe(201);

    const jobsAfterFirst = await store.listOutboxJobs(20);
    const emailJob = jobsAfterFirst.find((j) => j.channel === 'email');
    expect(emailJob).toBeTruthy();
    expect(emailJob?.deliveryStatus).toBe('retrying');
    expect(emailJob?.attempts).toBe(1);

    if (emailJob) {
      emailJob.nextRetryAt = new Date(Date.now() - 1000).toISOString();
      await store.updateOutboxJob(emailJob);
    }

    const config = await store.getConfig();
    const summary = await processNotificationOutbox({
      store,
      config: {
        ...config,
        featureFlags: { ...config.featureFlags, enableLiveEmail: true },
      },
      env,
      dispatcher: failingThenSucceedingDispatcher,
    });
    expect(summary.sent).toBeGreaterThanOrEqual(1);

    const refreshed = emailJob ? await store.getOutboxJobById(emailJob.id) : null;
    expect(refreshed?.deliveryStatus).toBe('sent');
  });

  it('verifies Meta WhatsApp Cloud API webhook signatures, dedupes message_id, and blocks when disabled', async () => {
    const store = new MemoryFileStore();

    // 1. Disabled by default -> 503
    const disabledRes = await callApi(
      makeReq('/api/webhooks/whatsapp', { method: 'POST', body: {} }),
      store,
      makeEnv({ ENABLE_AUTOMATED_WHATSAPP: 'false' })
    );
    expect(disabledRes.status).toBe(503);

    // 2. Enabled -> GET challenge verification + POST signed webhook + dedupe
    const waEnv = makeEnv({
      ENABLE_AUTOMATED_WHATSAPP: 'true',
      WHATSAPP_VERIFY_TOKEN: 'verify-secret-123',
      WHATSAPP_APP_SECRET: 'meta-app-secret-456',
    });

    const verifyGet = await callApi(
      makeReq(
        '/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-secret-123&hub.challenge=CHALLENGE_OK'
      ),
      store,
      waEnv
    );
    expect(verifyGet.status).toBe(200);
    expect(await verifyGet.text()).toBe('CHALLENGE_OK');

    const payload = JSON.stringify({
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    id: 'wamid.test.001',
                    from: '919876543210',
                    type: 'text',
                    text: { body: '1' },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    const badSig = await callApi(
      makeReq('/api/webhooks/whatsapp', {
        method: 'POST',
        headers: { 'X-Hub-Signature-256': 'sha256=deadbeef' },
        body: payload,
      }),
      store,
      waEnv
    );
    expect(badSig.status).toBe(401);

    const validSig = 'sha256=' + (await hmacSha256Hex(waEnv.WHATSAPP_APP_SECRET!, payload));
    const okPost = await callApi(
      makeReq('/api/webhooks/whatsapp', {
        method: 'POST',
        headers: { 'X-Hub-Signature-256': validSig },
        body: payload,
      }),
      store,
      waEnv
    );
    expect(okPost.status).toBe(200);
    const okData = await okPost.json();
    expect(okData.processedReplies).toHaveLength(1);
    expect(okData.processedReplies[0].reply).toContain('Berry White Chocolate');

    // Duplicate message_id ignored safely
    const dupPost = await callApi(
      makeReq('/api/webhooks/whatsapp', {
        method: 'POST',
        headers: { 'X-Hub-Signature-256': validSig },
        body: payload,
      }),
      store,
      waEnv
    );
    expect(dupPost.status).toBe(200);
    const dupData = await dupPost.json();
    expect(dupData.processedReplies).toHaveLength(0);
  });

  it('verifies Razorpay payment signature server-side and keeps payments disabled until configured', async () => {
    const store = new MemoryFileStore();

    const disabledVerify = await callApi(
      makeReq('/api/payments/verify', { method: 'POST', body: {} }),
      store,
      makeEnv({ ENABLE_ONLINE_PAYMENTS: 'false' })
    );
    expect(disabledVerify.status).toBe(503);

    const rzEnv = makeEnv({
      ENABLE_ONLINE_PAYMENTS: 'true',
      RAZORPAY_KEY_ID: 'rzp_test_123',
      RAZORPAY_KEY_SECRET: 'rzp_secret_789',
    });

    const ordRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Vikram',
          phone: '9000111222',
          policyAccepted: true,
          fulfillmentType: 'pickup',
          locality: 'Gajuwaka',
          paymentMethod: 'razorpay_online',
          items: [{ productId: 'berry-dark-chocolate', quantity: 1 }],
        },
      }),
      store,
      rzEnv
    );
    const { order } = await ordRes.json();

    const rzOrderId = 'order_Test123';
    const rzPaymentId = 'pay_Test456';
    const goodSig = await hmacSha256Hex(rzEnv.RAZORPAY_KEY_SECRET!, `${rzOrderId}|${rzPaymentId}`);

    const badVerify = await callApi(
      makeReq('/api/payments/verify', {
        method: 'POST',
        body: {
          orderId: order.orderId,
          razorpay_order_id: rzOrderId,
          razorpay_payment_id: rzPaymentId,
          razorpay_signature: 'invalid',
        },
      }),
      store,
      rzEnv
    );
    expect(badVerify.status).toBe(400);

    const goodVerify = await callApi(
      makeReq('/api/payments/verify', {
        method: 'POST',
        body: {
          orderId: order.orderId,
          razorpay_order_id: rzOrderId,
          razorpay_payment_id: rzPaymentId,
          razorpay_signature: goodSig,
        },
      }),
      store,
      rzEnv
    );
    expect(goodVerify.status).toBe(200);
    const verifiedData = await goodVerify.json();
    expect(verifiedData.order.paymentStatus).toBe('paid');
    expect(verifiedData.order.currentStage).toBe('Confirmed');
  });

  it('enforces official +91 8977927589 contact, delivery PINs, policy checkbox, minOrderValue, COD cap, manual orders, stock restore, webhooks, and price history', async () => {
    const store = new MemoryFileStore();
    const env = makeEnv({
      ENABLE_ONLINE_PAYMENTS: 'true',
      RAZORPAY_KEY_ID: 'rzp_test_123',
      RAZORPAY_KEY_SECRET: 'rzp_secret_789',
      RAZORPAY_WEBHOOK_SECRET: 'rzp_webhook_secret_abc',
    });

    // 1. Verify updated official phone/WhatsApp and absence of deprecated 8121216789
    const cfgRes = await callApi(makeReq('/api/config'), store, env);
    const cfgJson = await cfgRes.json();
    expect(cfgJson.config.businessPhone).toContain('8977927589');
    expect(cfgJson.config.whatsappUrl).toBe('https://wa.me/918977927589');
    expect(JSON.stringify(cfgJson.config)).not.toContain('8121216789');

    // 2. Policy acknowledgement required (policyAccepted: false -> 400)
    const noPolicyRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Ananya',
          phone: '9876543210',
          fulfillmentType: 'pickup',
          locality: 'Siripuram',
          policyAccepted: false,
          items: [{ productId: 'berry-white-chocolate', quantity: 1 }],
        },
      }),
      store,
      env
    );
    expect(noPolicyRes.status).toBe(400);

    // 3. Reject non-serviceable Visakhapatnam PIN code on delivery
    const badPinRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Ananya',
          phone: '9876543210',
          policyAccepted: true,
          fulfillmentType: 'delivery',
          address: 'Test Address',
          locality: 'Hyderabad',
          pincode: '500001',
          items: [{ productId: 'berry-white-chocolate', quantity: 1 }],
        },
      }),
      store,
      env
    );
    expect(badPinRes.status).toBe(400);

    // 4. Bootstrap Owner, configure minOrderValue=120 & codMaxAmount=300
    const bootRes = await callApi(
      makeReq('/api/admin/bootstrap', {
        method: 'POST',
        body: {
          bootstrapToken: env.OWNER_BOOTSTRAP_TOKEN,
          email: 'owner@chocobyammu.com',
          displayName: 'Amanya',
          password: 'OwnerStrongPassword!2026',
        },
      }),
      store,
      env
    );
    const boot = await bootRes.json();
    const ownerCookie = extractSessionCookie(bootRes);
    const ownerCsrf = boot.csrfToken;

    const cfgPatchRes = await callApi(
      makeReq('/api/admin/config', {
        method: 'PATCH',
        cookie: ownerCookie,
        headers: { 'X-CSRF-Token': ownerCsrf },
        body: { minOrderValue: 120, codEnabled: true, codMaxAmount: 300 },
      }),
      store,
      env
    );
    expect(cfgPatchRes.status).toBe(200);

    // Order below ₹120 blocked; COD above ₹300 blocked
    const underMinRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Rohan',
          phone: '9876543210',
          policyAccepted: true,
          fulfillmentType: 'pickup',
          locality: 'MVP Colony',
          items: [{ productId: 'dry-fruits-chocolate', quantity: 1 }], // ₹60
        },
      }),
      store,
      env
    );
    expect(underMinRes.status).toBe(400);

    const overCodRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Rohan',
          phone: '9876543210',
          policyAccepted: true,
          fulfillmentType: 'delivery',
          address: 'Test Address',
          locality: 'MVP Colony',
          pincode: '530017',
          paymentMethod: 'upi_on_delivery',
          items: [{ productId: 'white-chocolate-strips', quantity: 3 }], // ₹360 > ₹300 COD cap
        },
      }),
      store,
      env
    );
    expect(overCodRes.status).toBe(400);

    // 5. Manual WhatsApp Order creation + stock deduction + cancellation stock restore
    const prodBefore = await store.getProductById('dry-fruits-chocolate');
    const stockBefore = prodBefore?.stockQuantity || 50;

    const manualRes = await callApi(
      makeReq('/api/admin/orders/manual', {
        method: 'POST',
        cookie: ownerCookie,
        headers: { 'X-CSRF-Token': ownerCsrf },
        body: {
          customerName: 'Kiran',
          phone: '9888776655',
          policyAccepted: true,
          fulfillmentType: 'delivery',
          address: 'Test Address',
          locality: 'Siripuram',
          pincode: '530003',
          source: 'whatsapp_manual',
          items: [{ productId: 'dry-fruits-chocolate', quantity: 4 }],
        },
      }),
      store,
      env
    );
    expect(manualRes.status).toBe(201);
    const { order: manualOrd } = await manualRes.json();
    expect(manualOrd.source).toBe('whatsapp_manual');
    expect(manualOrd.grandTotal).toBe(240);
    expect((await store.getProductById('dry-fruits-chocolate'))?.stockQuantity).toBe(stockBefore - 4);

    // Update dispatch ref & mark Paid, then Cancel to test stock restoration
    const dispRes = await callApi(
      makeReq(`/api/admin/orders/${manualOrd.orderId}/status`, {
        method: 'PATCH',
        cookie: ownerCookie,
        headers: { 'X-CSRF-Token': ownerCsrf },
        body: {
          assignedTo: 'Rider-1',
          courierTrackingRef: 'VIZAG-LOC-09',
          paymentStatus: 'paid',
          status: 'Cancelled',
          note: 'Customer rescheduled',
        },
      }),
      store,
      env
    );
    expect(dispRes.status).toBe(200);
    const cancelledData = await dispRes.json();
    expect(cancelledData.order.assignedTo).toBe('Rider-1');
    expect(cancelledData.order.courierTrackingRef).toBe('VIZAG-LOC-09');
    expect((await store.getProductById('dry-fruits-chocolate'))?.stockQuantity).toBe(stockBefore);

    // 6. Product creation + Price History tracking
    const createProdRes = await callApi(
      makeReq('/api/admin/products', {
        method: 'POST',
        cookie: ownerCookie,
        headers: { 'X-CSRF-Token': ownerCsrf },
        body: {
          name: 'Hazelnut Bite Box',
          sku: 'CBA-HZ-04',
          category: 'nuts',
          packSize: 4,
          customerPrice: 140,
          bulkRetailPrice: 110,
          stockQuantity: 15,
          publishState: 'published',
          priceConfirmed: true,
        },
      }),
      store,
      env
    );
    expect(createProdRes.status).toBe(201);

    await callApi(
      makeReq('/api/admin/products/hazelnut-bite-box', {
        method: 'PATCH',
        cookie: ownerCookie,
        headers: { 'X-CSRF-Token': ownerCsrf },
        body: { customerPrice: 150 },
      }),
      store,
      env
    );
    const priceHistory = (await store.listPriceHistory(50)).filter(
      (p) => p.productId === 'hazelnut-bite-box'
    );
    expect(priceHistory).toHaveLength(1);
    expect(priceHistory[0].previousCustomerPrice).toBe(140);
    expect(priceHistory[0].newCustomerPrice).toBe(150);

    // 7. Razorpay webhook payment.captured + duplicate event dedupe
    const rzpOrdRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Neha',
          phone: '9777666555',
          policyAccepted: true,
          fulfillmentType: 'delivery',
          address: 'Test Address',
          locality: 'Beach Road',
          pincode: '530002',
          paymentMethod: 'razorpay_online',
          items: [{ productId: 'white-chocolate-strips', quantity: 2 }], // ₹240
        },
      }),
      store,
      env
    );
    expect(rzpOrdRes.status).toBe(201);
    const { order: rzpOrder } = await rzpOrdRes.json();

    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_Webhook99',
            order_id: 'order_Webhook99',
            amount: 24000,
            currency: 'INR',
            notes: { orderId: rzpOrder.orderId },
          },
        },
      },
    });
    const webhookSig = await hmacSha256Hex(env.RAZORPAY_WEBHOOK_SECRET!, webhookBody);
    const wh1 = await callApi(
      makeReq('/api/webhooks/razorpay', {
        method: 'POST',
        headers: {
          'x-razorpay-signature': webhookSig,
          'x-razorpay-event-id': 'evt_rzp_001',
        },
        body: webhookBody,
      }),
      store,
      env
    );
    expect(wh1.status).toBe(200);
    const refreshedRzp = await store.getOrderById(rzpOrder.orderId);
    expect(refreshedRzp?.paymentStatus).toBe('paid');
    expect(refreshedRzp?.currentStage).toBe('Confirmed');

    const whDup = await callApi(
      makeReq('/api/webhooks/razorpay', {
        method: 'POST',
        headers: {
          'x-razorpay-signature': webhookSig,
          'x-razorpay-event-id': 'evt_rzp_001',
        },
        body: webhookBody,
      }),
      store,
      env
    );
    const dupJson = await whDup.json();
    expect(dupJson.duplicatePrevented).toBe(true);

    // 8. Invoice & Paid Receipt document rendering check
    expect(resolveCustomerDocumentKind(refreshedRzp!)).toBe('receipt');
    const htmlDoc = buildOrderDocumentHtml(refreshedRzp!, 'receipt', DEFAULT_BUSINESS_CONFIG);
    expect(htmlDoc).toContain('Paid Payment Receipt');
    expect(htmlDoc).toContain('+91 8977927589');
    expect(htmlDoc).not.toContain('8121216789');
    expect(htmlDoc).not.toContain('GST Tax Invoice');

    const summaryDoc = buildOrderDocumentHtml(refreshedRzp!, 'invoice', DEFAULT_BUSINESS_CONFIG);
    expect(summaryDoc).toContain('Order Summary');
    expect(summaryDoc).toContain(`₹${refreshedRzp!.grandTotal}`);
    expect(summaryDoc).toContain('not a GST tax invoice');
  });

  it('guards against price drift with 409 TERMS_CHANGED, preserves durable orders if notification dispatch throws, and accepts phone-only bulk enquiries', async () => {
    const store = new MemoryFileStore();
    const env = makeEnv({
      ENABLE_LIVE_EMAIL: 'true',
      EMAIL_API_KEY: 're_test_key',
      EMAIL_FROM: 'orders@chocobyammu.com',
      BUSINESS_OWNER_EMAIL: 'chocobyammu@gmail.com',
    });

    await store.saveNotificationRecipient({
      id: 'nrec-throw-test',
      label: 'Owner Email',
      channel: 'email',
      destination: 'chocobyammu@gmail.com',
      verified: true,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    // 1. Price drift guard: client expects ₹100 while server computes ₹160 -> 409 TERMS_CHANGED
    const driftRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        body: {
          customerName: 'Kavya',
          phone: '9876543210',
          fulfillmentType: 'pickup',
          locality: 'MVP Colony',
          expectedGrandTotal: 100,
          items: [
            { productId: 'berry-white-chocolate', quantity: 1 }, // ₹100
            { productId: 'dry-fruits-chocolate', quantity: 1 }, // ₹60
          ],
        },
      }),
      store,
      env
    );
    expect(driftRes.status).toBe(409);
    const driftData = await driftRes.json();
    expect(driftData.code).toBe('TERMS_CHANGED');
    expect(driftData.expectedGrandTotal).toBe(100);
    expect(driftData.currentGrandTotal).toBe(160);

    // 2. Notification dispatcher throws unexpectedly -> order STILL returns 201 and is durable
    const throwingDispatcher = async () => {
      throw new Error('Simulated provider crash');
    };
    const durableRes = await callApi(
      makeReq('/api/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': 'idem-notif-resilient' },
        body: {
          customerName: 'Kavya',
          phone: '9876543210',
          fulfillmentType: 'pickup',
          locality: 'MVP Colony',
          expectedGrandTotal: 160,
          items: [
            { productId: 'berry-white-chocolate', quantity: 1 },
            { productId: 'dry-fruits-chocolate', quantity: 1 },
          ],
        },
      }),
      store,
      env,
      { outboxDispatcher: throwingDispatcher }
    );
    expect(durableRes.status).toBe(201);
    const durableData = await durableRes.json();
    expect(durableData.order.grandTotal).toBe(160);
    expect(await store.getOrderById(durableData.order.orderId)).toBeTruthy();

    // 3. Bulk enquiry succeeds with valid Indian mobile number and no email
    const bulkRes = await callApi(
      makeReq('/api/grievances', {
        method: 'POST',
        body: {
          customerName: 'Suresh',
          phone: '9876543210',
          email: '',
          category: 'bulk_enquiry',
          description: 'Need 40 packs of Berry White and Dry Fruit chocolates for wedding favours.',
        },
      }),
      store,
      env
    );
    expect(bulkRes.status).toBe(201);
    const bulkData = await bulkRes.json();
    expect(bulkData.grievance.ticketId).toMatch(/^GRV-/);
  });
});
