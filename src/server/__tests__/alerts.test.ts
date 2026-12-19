import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryFileStore } from '../storage.ts';
import { buildEffectiveConfig, handleApiRequest } from '../coreApi.ts';
import { processNotificationOutbox } from '../notifications.ts';

afterEach(() => vi.unstubAllGlobals());

describe('Order alerts', () => {
  it('records a single web order and sends only to the configured business contacts', async () => {
    const store = new MemoryFileStore();
    const env = {
      RELEASE_MODE: 'live_commercial',
      ENABLE_COMMERCIAL_ORDERING: 'true',
      BUSINESS_ORDER_PHONE: '+919000000012',
      BUSINESS_OWNER_EMAIL: 'owner@example.invalid',
      ENABLE_LIVE_EMAIL: 'true',
      ENABLE_LIVE_SMS: 'true',
      EMAIL_PROVIDER: 'cloudflare',
      EMAIL_FROM: 'orders@example.invalid',
      EMAIL: {send: vi.fn().mockResolvedValue({messageId:'test-message'})},
      MSG91_AUTH_KEY: 'test-only',
      MSG91_SENDER_ID: 'TESTID',
      MSG91_DLT_ORDER_TEMPLATE_ID: 'test-template',
    };
    const sms = vi.fn().mockResolvedValue(Response.json({type:'success',request_id:'test-sms'}));
    vi.stubGlobal('fetch', sms);
    const submit = () => handleApiRequest(new Request('https://example.invalid/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        customerName:'Customer', phone:'9000000022', customerEmail:'customer@example.invalid',
        fulfillmentType:'delivery', address:'Test street', locality:'MVP Colony', pincode:'530017',
        policyAccepted:true, paymentMethod:'pay_on_delivery', idempotencyKey:'test-checkout-0000000000000001',
        items:[{productId:'dry-fruits-chocolate',quantity:1}],
      }),
    }), {...env, ALERT_WORKER:'true'}, store, { runtime:'test' });
    const placed = await submit();
    expect(placed.status).toBe(201);
    const { order } = await placed.json();
    expect(order.grandTotal).toBe(60);
    expect(order.paymentStatus).toBe('pending');
    expect((await submit()).status).toBe(200);
    expect(sms).not.toHaveBeenCalled();
    expect(await store.listPortalNotifications()).toHaveLength(1);
    const config = buildEffectiveConfig(await store.getConfig(), env);
    const result = await processNotificationOutbox({store, config, env});
    expect(result.sent).toBe(2);
    expect((await processNotificationOutbox({store, config, env})).processed).toBe(0);
    expect(sms).toHaveBeenCalledTimes(1);
    expect(JSON.parse(sms.mock.calls[0][1].body).recipients).toEqual([
      {mobiles:'919000000012', order_reference:order.orderId}
    ]);
    expect(env.EMAIL.send).toHaveBeenCalledTimes(1);
    expect(env.EMAIL.send.mock.calls[0][0].to).toBe('owner@example.invalid');
    expect(env.EMAIL.send.mock.calls[0][0].text).not.toContain('Test street');
  });
});
