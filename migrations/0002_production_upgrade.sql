-- Choco by Ammu — Cloudflare D1 Additive Production Migration 0002
-- Non-destructive migration adding pack-based pricing fields, RBAC staff accounts
-- with TOTP MFA & revocable sessions, admin audit logs, durable notification outbox,
-- recipient preferences, in-portal notifications, and WhatsApp Business Cloud API
-- webhook deduplication & consent tracking.
--
-- Run locally: npx wrangler d1 migrations apply choco-by-ammu-db --local
-- Run remote:  npx wrangler d1 migrations apply choco-by-ammu-db --remote

PRAGMA foreign_keys = ON;

-- 1. Extend products for pack-based commerce & clarification flags
ALTER TABLE products ADD COLUMN pack_size INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN pack_label TEXT NOT NULL DEFAULT 'Pack of 1';
ALTER TABLE products ADD COLUMN bulk_price_unspecified INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN requires_clarification INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN clarification_note TEXT;
ALTER TABLE products ADD COLUMN low_stock_threshold INTEGER NOT NULL DEFAULT 5;

-- 2. Extend orders for verification, assignment, cancellation & refund tracking
ALTER TABLE orders ADD COLUMN customer_phone_last4 TEXT;
ALTER TABLE orders ADD COLUMN assigned_to TEXT;
ALTER TABLE orders ADD COLUMN cancellation_reason TEXT;
ALTER TABLE orders ADD COLUMN refund_reference TEXT;
ALTER TABLE orders ADD COLUMN razorpay_order_id TEXT;
ALTER TABLE orders ADD COLUMN razorpay_payment_id TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_phone_last4 ON orders(customer_phone_last4);

-- 3. Individual RBAC Staff Accounts (OWNER & MANAGER) with mandatory TOTP MFA
CREATE TABLE IF NOT EXISTS staff_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager')),
  phone TEXT,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  mfa_secret_encrypted TEXT,
  mfa_enabled INTEGER NOT NULL DEFAULT 0,
  recovery_codes_json TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS staff_sessions (
  session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_staff_sessions_user ON staff_sessions(user_id);

CREATE TABLE IF NOT EXISTS staff_invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager')),
  token_hash TEXT NOT NULL UNIQUE,
  created_by TEXT NOT NULL REFERENCES staff_users(id),
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Privileged Security & Admin Audit Log
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  ip_address TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_logs(created_at DESC);

-- 5. Automated Notification Recipients, Durable Outbox & In-Portal Alerts
CREATE TABLE IF NOT EXISTS notification_recipients (
  id TEXT PRIMARY KEY,
  staff_user_id TEXT REFERENCES staff_users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager')),
  phone TEXT,
  whatsapp_phone TEXT,
  email TEXT,
  email_verified INTEGER NOT NULL DEFAULT 0,
  phone_verified INTEGER NOT NULL DEFAULT 0,
  channels_json TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notification_outbox (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  order_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('portal', 'email', 'sms', 'whatsapp', 'push')),
  recipient TEXT NOT NULL,
  event TEXT NOT NULL,
  body TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_reference TEXT,
  delivery_status TEXT NOT NULL DEFAULT 'queued'
    CHECK (delivery_status IN ('queued', 'sent', 'failed', 'disabled_by_flag', 'simulated_dev', 'dead_letter')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  next_retry_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_outbox_status_retry ON notification_outbox(delivery_status, next_retry_at);

CREATE TABLE IF NOT EXISTS portal_notifications (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'urgent')),
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 6. Official WhatsApp Business Cloud API Webhook Deduplication & Consent
CREATE TABLE IF NOT EXISTS whatsapp_events (
  message_id TEXT PRIMARY KEY,
  sender_wa_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  processed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_consents (
  wa_id TEXT PRIMARY KEY,
  opted_out INTEGER NOT NULL DEFAULT 0,
  human_handoff_active INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
