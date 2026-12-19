// Durable Notification Outbox & Delivery Processor for Choco by Ammu
// Guarantees:
// - Atomic outbox records created with every order
// - Idempotency key prevents duplicate sends per (orderId, channel, recipient)
// - Exponential backoff retries on transient provider failures
// - Independent channel enable flags & zero false delivery claims when unconfigured
// - Privacy-minimized alert payloads (no raw customer addresses or sensitive PII)

import {
  BusinessConfig,
  NotificationChannel,
  NotificationLogRecord,
  PortalNotification,
  TrackedOrder,
} from '../types/index.ts';
import { formatBusinessOrderAlert } from '../utils/commerce.ts';
import { randomHex } from './crypto.ts';
import { DataStore } from './storage.ts';

export interface NotificationEnv {
  APP_URL?: string;
  BUSINESS_ORDER_PHONE?: string;
  BUSINESS_OWNER_EMAIL?: string;
  ENABLE_LIVE_EMAIL?: string;
  ENABLE_LIVE_SMS?: string;
  ENABLE_AUTOMATED_WHATSAPP?: string;
  ALERT_WORKER?: string;
  EMAIL?: { send(input: { from: string; to: string; subject: string; text: string }): Promise<{messageId?: string} | void> };
  EMAIL_PROVIDER?: string;
  EMAIL_API_KEY?: string;
  EMAIL_FROM?: string;
  MSG91_AUTH_KEY?: string;
  MSG91_SENDER_ID?: string;
  MSG91_DLT_ORDER_TEMPLATE_ID?: string;
  WHATSAPP_CLOUD_ACCESS_TOKEN?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_ORDER_TEMPLATE_NAME?: string;
  PUSH_WEBHOOK_URL?: string;
}

const BACKOFF_MINUTES = [1, 5, 15, 60];

export function computeNextRetryIso(attempts: number, nowMs = Date.now()): string {
  const idx = Math.min(Math.max(0, attempts - 1), BACKOFF_MINUTES.length - 1);
  return new Date(nowMs + BACKOFF_MINUTES[idx] * 60_000).toISOString();
}

export async function buildOrderNotifications(params: {
  store: DataStore;
  order: TrackedOrder;
  config: BusinessConfig;
  env: NotificationEnv;
  totalPacks: number;
}): Promise<{ outboxJobs: NotificationLogRecord[]; portalAlert: PortalNotification }> {
  const { store, order, config, env, totalPacks } = params;
  const nowIso = new Date().toISOString();
  const baseUrl = (env.APP_URL || config.domain || 'https://chocobyammu.com').replace(/\/+$/, '');
  const portalUrl = `${baseUrl}/admin`;

  const itemSummary = order.items
    .map((i) => `${i.name} × ${i.quantity}`)
    .join(', ')
    .slice(0, 180);

  const alertBody = formatBusinessOrderAlert({
    orderReference: order.orderId,
    orderTime: order.createdAt,
    itemSummary: itemSummary || `${totalPacks} pack(s)`,
    amount: order.grandTotal,
    paymentStatus: order.paymentStatus,
    fulfillmentType: order.fulfillmentType,
    adminUrl: portalUrl,
  });

  // 1. Always create an immediate in-portal notification for logged-in Owner & Managers
  const portalAlert: PortalNotification = {
    id: `pnotif-${Date.now()}-${randomHex(3)}`,
    orderId: order.orderId,
    title: `New Order ${order.orderId} · ₹${order.grandTotal}`,
    message: `${totalPacks} pack(s) via ${order.paymentMethod.replace(/_/g, ' ')}. Open Orders to confirm and prepare.`,
    severity: 'order',
    isRead: false,
    createdAt: nowIso,
  };


  const createdJobs: NotificationLogRecord[] = [];

  // Record portal delivery in durable outbox for unified audit visibility
  createdJobs.push({
    id: `out-${Date.now()}-${randomHex(4)}`,
    idempotencyKey: `order:${order.orderId}:portal:admin-portal`,
    orderId: order.orderId,
    channel: 'portal',
    recipient: 'admin-portal',
    event: 'order_created_alert',
    body: alertBody,
    provider: 'Admin Portal Alert Feed',
    deliveryStatus: 'delivered',
    attempts: 1,
    maxAttempts: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
  });


  // 2. Gather verified, active recipients per channel
  const recipients = await store.listNotificationRecipients();
  const activeVerified = recipients.filter((r) => r.isActive && r.verified);

  const targets: { channel: NotificationChannel; destination: string }[] = activeVerified.map(
    (r) => ({ channel: r.channel, destination: r.destination })
  );

  // Add default business phone for SMS if not explicitly listed
  const defaultSmsPhone =
    env.BUSINESS_ORDER_PHONE || config.businessPhone.replace(/\s+/g, '') || '+918977927589';
  if (!targets.some((t) => t.channel === 'sms' && t.destination.replace(/\D/g,'') === defaultSmsPhone.replace(/\D/g,''))) {
    targets.push({ channel: 'sms', destination: defaultSmsPhone });
  }

  // Only include BUSINESS_OWNER_EMAIL if explicitly configured AND verified
  const configuredEmail = (env.BUSINESS_OWNER_EMAIL || config.ownerEmail || '').trim();
  if (
    configuredEmail &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configuredEmail) &&
    !targets.some((t) => t.channel === 'email' && t.destination.toLowerCase() === configuredEmail.toLowerCase())
  ) {
    targets.push({ channel: 'email', destination: configuredEmail });
  }

  // Enqueue durable outbox entries atomically (idempotent per orderId+channel+recipient)
  for (const target of targets) {
    const job: NotificationLogRecord = {
      id: `out-${Date.now()}-${randomHex(4)}`,
      idempotencyKey: `order:${order.orderId}:${target.channel}:${target.destination.toLowerCase()}`,
      orderId: order.orderId,
      channel: target.channel,
      recipient: target.destination,
      event: 'order_created_alert',
      body: alertBody,
      provider: resolveProviderLabel(target.channel, config, env),
      deliveryStatus: 'pending',
      attempts: 0,
      maxAttempts: 4,
      nextRetryAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    createdJobs.push(job);
  }

  return { outboxJobs: createdJobs, portalAlert };
}

function resolveProviderLabel(
  channel: NotificationChannel,
  config: BusinessConfig,
  env: NotificationEnv
): string {
  switch (channel) {
    case 'email':
      if (env.EMAIL_PROVIDER === 'cloudflare') return 'Cloudflare Email';
      return config.featureFlags.enableLiveEmail && env.EMAIL_API_KEY
        ? `${env.EMAIL_PROVIDER || 'Transactional Email'} (Live)`
        : 'Email Channel (Disabled — Pending Confirmed Email & Provider Key)';
    case 'sms':
      return config.featureFlags.enableLiveSms && env.MSG91_AUTH_KEY
        ? 'MSG91 DLT SMS (Live)'
        : 'SMS Channel (Disabled — Pending MSG91 DLT Activation)';
    case 'whatsapp':
      return config.featureFlags.enableAutomatedWhatsApp &&
        Boolean(env.WHATSAPP_CLOUD_ACCESS_TOKEN || env.WHATSAPP_ACCESS_TOKEN) &&
        env.WHATSAPP_PHONE_NUMBER_ID
        ? 'Meta WhatsApp Cloud API (Live)'
        : 'WhatsApp Cloud API (Disabled — Pending Meta Approval)';
    case 'push':
      return env.PUSH_WEBHOOK_URL ? 'Web Push Webhook' : 'Push Channel (Not Configured)';
    default:
      return 'Admin Portal Alert Feed';
  }
}

export type OutboxDispatcher = (
  job: NotificationLogRecord,
  env: NotificationEnv
) => Promise<{ ok: boolean; providerReference?: string; error?: string }>;

const defaultLiveDispatcher: OutboxDispatcher = async (job, env) => {
  if (job.channel === 'email') {
    const apiKey = env.EMAIL_API_KEY;
    const from = env.EMAIL_FROM || 'orders@chocobyammu.com';
    if (env.EMAIL_PROVIDER === 'cloudflare' && env.EMAIL) {
      if (job.recipient !== env.BUSINESS_OWNER_EMAIL) return { ok: false, error: 'Unverified destination' };
      const result = await env.EMAIL.send({
        from, to: job.recipient, subject: 'Choco by Ammu • New order ' + job.orderId, text: job.body,
      });
      return { ok: true, providerReference: result?.messageId };
    }
    if (!apiKey) {
      return { ok: false, error: 'Missing EMAIL_API_KEY.' };
    }
    // Resend-compatible transactional email API
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Idempotency-Key': job.id,
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [job.recipient],
        subject: `[Choco by Ammu] New Order Alert ${job.orderId || ''}`.trim(),
        text: job.body,
      }),
    });
    if (!res.ok) {
      return { ok: false, error: `Email provider HTTP ${res.status}` };
    }
    const payload = (await res.json().catch(() => ({}))) as { id?: string };
    return payload.id ? { ok: true, providerReference: payload.id } : { ok: false, error: 'Missing email provider receipt.' };
  }

  if (job.channel === 'sms') {
    if (job.recipient.replace(/\D/g, '') !== env.BUSINESS_ORDER_PHONE?.replace(/\D/g, '')) {
      return {ok:false, error:'Unapproved SMS destination'};
    }
    if (!env.MSG91_AUTH_KEY || !env.MSG91_DLT_ORDER_TEMPLATE_ID || !env.MSG91_SENDER_ID) {
      return { ok: false, error: 'Missing MSG91_AUTH_KEY or MSG91_DLT_ORDER_TEMPLATE_ID.' };
    }
    const res = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        authkey: env.MSG91_AUTH_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: env.MSG91_DLT_ORDER_TEMPLATE_ID,
        sender: env.MSG91_SENDER_ID,
        short_url: '0',
        recipients: [{
          mobiles: job.recipient.replace(/[^0-9]/g, ''),
          order_reference: job.orderId || '',
        }],
      }),
    });
    if (!res.ok) {
      return { ok: false, error: `MSG91 HTTP ${res.status}` };
    }
    const payload = (await res.json().catch(() => ({}))) as { type?: string; request_id?: string; message?: string };
    const reference = payload.request_id || (payload.type === 'success' && payload.message);
    return reference && payload.type !== 'error'
      ? { ok: true, providerReference: reference }
      : { ok: false, error: 'MSG91 did not accept the message. Check template and sender.' };
  }

  if (job.channel === 'whatsapp') {
    const waToken = env.WHATSAPP_CLOUD_ACCESS_TOKEN || env.WHATSAPP_ACCESS_TOKEN;
    if (!waToken || !env.WHATSAPP_PHONE_NUMBER_ID) {
      return { ok: false, error: 'Missing WhatsApp Cloud API credentials.' };
    }
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(env.WHATSAPP_PHONE_NUMBER_ID)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${waToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: job.recipient.replace(/[^0-9]/g, ''),
          type: 'text',
          text: { body: job.body },
        }),
      }
    );
    if (!res.ok) {
      return { ok: false, error: `WhatsApp Cloud API HTTP ${res.status}` };
    }
    const payload = (await res.json().catch(() => ({}))) as { messages?: { id?: string }[] };
    return { ok: true, providerReference: payload.messages?.[0]?.id || `wa-${Date.now()}` };
  }

  if (job.channel === 'push' && env.PUSH_WEBHOOK_URL) {
    const res = await fetch(env.PUSH_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: job.orderId, body: job.body }),
    });
    return res.ok
      ? { ok: true, providerReference: `push-${Date.now()}` }
      : { ok: false, error: `Push webhook HTTP ${res.status}` };
  }

  return { ok: false, error: 'Unsupported or unconfigured channel.' };
};

export async function processNotificationOutbox(params: {
  store: DataStore;
  config: BusinessConfig;
  env: NotificationEnv;
  nowMs?: number;
  dispatcher?: OutboxDispatcher;
}): Promise<{ processed: number; sent: number; retrying: number; failed: number; skipped: number }> {
  const { store, config, env, nowMs = Date.now(), dispatcher = defaultLiveDispatcher } = params;
  const nowIso = new Date(nowMs).toISOString();
  if (env.ALERT_WORKER === 'true') return { processed: 0, sent: 0, retrying: 0, failed: 0, skipped: 0 };
  const dueJobs = await store.listDueOutboxJobs(nowIso);

  let sent = 0;
  let retrying = 0;
  let failed = 0;
  let skipped = 0;

  for (const job of dueJobs) {
    if (job.channel === 'portal') {
      continue;
    }

    if (store.claimJob && !(await store.claimJob(job, nowIso))) continue;
    // Enforce independent channel activation flags & credentials strictly
    const channelEnabled =
      (job.channel === 'email' &&
        config.featureFlags.enableLiveEmail &&
        Boolean(env.EMAIL_API_KEY || env.EMAIL) &&
        Boolean(job.recipient)) ||
      (job.channel === 'sms' &&
        config.featureFlags.enableLiveSms &&
        Boolean(env.MSG91_AUTH_KEY) &&
        Boolean(env.MSG91_DLT_ORDER_TEMPLATE_ID && env.MSG91_SENDER_ID)) ||
      (job.channel === 'whatsapp' &&
        config.featureFlags.enableAutomatedWhatsApp &&
        Boolean(env.WHATSAPP_CLOUD_ACCESS_TOKEN || env.WHATSAPP_ACCESS_TOKEN) &&
        Boolean(env.WHATSAPP_PHONE_NUMBER_ID)) ||
      (job.channel === 'push' && Boolean(env.PUSH_WEBHOOK_URL));

    if (!channelEnabled) {
      job.provider = resolveProviderLabel(job.channel, config, env);
      job.deliveryStatus = 'disabled';
      job.lastError = 'Channel disabled or credentials not configured; not sent live.';
      job.updatedAt = nowIso;
      await store.updateOutboxJob(job);
      skipped++;
      continue;
    }

    job.attempts += 1;
    job.updatedAt = nowIso;
    job.provider = resolveProviderLabel(job.channel, config, env);

    try {
      const outcome = await dispatcher(job, env);
      if (outcome.ok) {
        job.deliveryStatus = 'sent';
        job.providerReference = outcome.providerReference;
        job.lastError = undefined;
        job.nextRetryAt = undefined;
        await store.updateOutboxJob(job);
        sent++;
      } else {
        job.lastError = outcome.error || 'Provider rejected delivery.';
        if (job.attempts >= job.maxAttempts) {
          job.deliveryStatus = 'failed';
          job.nextRetryAt = undefined;
          failed++;
        } else {
          job.deliveryStatus = 'retrying';
          job.nextRetryAt = computeNextRetryIso(job.attempts, nowMs);
          retrying++;
        }
        await store.updateOutboxJob(job);
      }
    } catch (err) {
      job.lastError = 'Provider unavailable or request timed out.';
      if (job.attempts >= job.maxAttempts) {
        job.deliveryStatus = 'failed';
        job.nextRetryAt = undefined;
        failed++;
      } else {
        job.deliveryStatus = 'retrying';
        job.nextRetryAt = computeNextRetryIso(job.attempts, nowMs);
        retrying++;
      }
      await store.updateOutboxJob(job);
    }
  }

  return {
    processed: dueJobs.length,
    sent,
    retrying,
    failed,
    skipped,
  };
}
