-- Choco by Ammu — Cloudflare D1 Additive Production Migration 0003
-- Adds fulfillment slot, landmark, courier tracking reference, order source,
-- bulk threshold per product, seasonal note, price history ledger, and Razorpay
-- webhook event deduplication table.
--
-- Run locally: npx wrangler d1 migrations apply choco-by-ammu-db --local
-- Run remote:  npx wrangler d1 migrations apply choco-by-ammu-db --remote

PRAGMA foreign_keys = ON;

ALTER TABLE orders ADD COLUMN landmark TEXT;
ALTER TABLE orders ADD COLUMN delivery_slot TEXT;
ALTER TABLE orders ADD COLUMN policy_accepted INTEGER NOT NULL DEFAULT 1;
ALTER TABLE orders ADD COLUMN courier_tracking_ref TEXT;
ALTER TABLE orders ADD COLUMN source TEXT NOT NULL DEFAULT 'web';

ALTER TABLE products ADD COLUMN bulk_threshold_packs INTEGER;
ALTER TABLE products ADD COLUMN seasonal_note TEXT;

CREATE TABLE IF NOT EXISTS product_price_history (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  previous_customer_price INTEGER,
  new_customer_price INTEGER,
  previous_bulk_price INTEGER,
  new_bulk_price INTEGER,
  changed_by_email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  event_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'razorpay',
  order_id TEXT,
  event_type TEXT NOT NULL,
  processed_at TEXT NOT NULL DEFAULT (datetime('now'))
);
