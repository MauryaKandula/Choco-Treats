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
ALTER TABLE products ADD COLUMN image_key TEXT;
ALTER TABLE products ADD COLUMN price_confirmed INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN pack_size INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN pack_label TEXT NOT NULL DEFAULT 'Pack of 1';
ALTER TABLE products ADD COLUMN bulk_price_unspecified INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN requires_clarification INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN clarification_note TEXT;
ALTER TABLE products ADD COLUMN low_stock_threshold INTEGER NOT NULL DEFAULT 5;

-- 2. Extend orders for verification, snapshots, audit & refund tracking
ALTER TABLE orders ADD COLUMN phone_last4 TEXT;
ALTER TABLE orders ADD COLUMN assigned_to TEXT;
ALTER TABLE orders ADD COLUMN cancellation_reason TEXT;
ALTER TABLE orders ADD COLUMN payment_reference TEXT;
ALTER TABLE orders ADD COLUMN refund_reference TEXT;
ALTER TABLE orders ADD COLUMN refund_reason TEXT;
ALTER TABLE orders ADD COLUMN refunded_at TEXT;
ALTER TABLE orders ADD COLUMN razorpay_order_id TEXT;
ALTER TABLE orders ADD COLUMN razorpay_payment_id TEXT;
ALTER TABLE orders ADD COLUMN items_json TEXT;
ALTER TABLE orders ADD COLUMN audit_history_json TEXT;
ALTER TABLE orders ADD COLUMN notification_history_json TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_phone_last4 ON orders(phone_last4);

-- 3. Individual RBAC Staff Accounts (OWNER & MANAGER) with mandatory TOTP MFA
CREATE TABLE IF NOT EXISTS staff_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager')),
  phone TEXT,
  password_hash TEXT NOT NULL,
  totp_secret TEXT NOT NULL,
  mfa_enabled INTEGER NOT NULL DEFAULT 1,
  recovery_codes_json TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS staff_sessions (
  id TEXT PRIMARY KEY,
  staff_user_id TEXT NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_token TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_activity_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_staff_sessions_user ON staff_sessions(staff_user_id);

CREATE TABLE IF NOT EXISTS staff_invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager')),
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT NOT NULL REFERENCES staff_users(id),
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Privileged Security & Admin Audit Log
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata_json TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_logs(created_at DESC);

-- 5. Automated Notification Recipients, Durable Outbox & In-Portal Alerts
CREATE TABLE IF NOT EXISTS notification_recipients (
  id TEXT PRIMARY KEY,
  staff_user_id TEXT REFERENCES staff_users(id) ON DELETE SET NULL,
  label TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('portal', 'email', 'sms', 'whatsapp', 'push')),
  destination TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notification_outbox (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  order_id TEXT,
  channel TEXT NOT NULL CHECK (channel IN ('portal', 'email', 'sms', 'whatsapp', 'push')),
  recipient TEXT NOT NULL,
  event TEXT NOT NULL,
  body TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_reference TEXT,
  delivery_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (delivery_status IN ('pending', 'queued', 'retrying', 'delivered', 'sent', 'failed', 'disabled', 'disabled_by_flag', 'simulated_dev', 'dead_letter')),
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
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'urgent', 'order')),
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 6. Official WhatsApp Business Cloud API Webhook Deduplication & Consent
CREATE TABLE IF NOT EXISTS whatsapp_events (
  message_id TEXT PRIMARY KEY,
  processed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS whatsapp_consents (
  phone TEXT PRIMARY KEY,
  opted_out INTEGER NOT NULL DEFAULT 0,
  handoff_active INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
