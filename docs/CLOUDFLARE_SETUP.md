# Choco by Ammu — Cloudflare Pages & D1 Setup Guide

## 1. Create and Bind D1 Database
1. Authenticate Wrangler CLI (`npx wrangler login`).
2. Create the database:
   ```bash
   npx wrangler d1 create choco-by-ammu-db
   ```
3. Copy the returned `database_id` into `wrangler.toml` under `[[d1_databases]]` (never commit placeholder IDs as active).
4. Apply SQL migrations cleanly in exact order:
   ```bash
   npx wrangler d1 migrations apply choco-by-ammu-db --remote
   ```
   - `0001_initial_schema.sql`: Core catalogue, orders, tracking, grievances, certificates, config.
   - `0002_production_upgrade.sql`: RBAC staff/sessions/invites/audit logs, portal alerts, notification recipients & outbox, WhatsApp consent/dedupe.
   - `0003_fulfillment_and_webhooks.sql`: Delivery landmark/slot/policy/courier tracking fields, product price history table, Razorpay webhook event deduplication table.

## 2. Cloudflare Pages Build Configuration
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Functions directory:** `functions/` (auto-detected by Cloudflare Pages: `/api/*` via `functions/api/[[path]].ts` and dynamic `/sitemap.xml` via `functions/sitemap.xml.ts`)
- **D1 Binding:** Bind `DB` -> `choco-by-ammu-db` for Production and Preview environments.

## 3. Environment Variables & Secrets (Cloudflare Pages Settings)
### Public / Operational Variables
- `APP_URL=https://chocobyammu.com`
- `RELEASE_MODE=production_preview`
- `BUSINESS_ORDER_PHONE=+918977927589`
- `BUSINESS_WHATSAPP_NUMBER=918977927589`
- `ENABLE_COMMERCIAL_ORDERING=false`
- `ENABLE_ONLINE_PAYMENTS=false`
- `ENABLE_LIVE_EMAIL=false`
- `ENABLE_LIVE_SMS=false`
- `ENABLE_AUTOMATED_WHATSAPP=false`
- `ENABLE_PUBLIC_CERTIFICATES=false`
- `ENABLE_EXPERIMENTAL_PRODUCTS=false`
- `MAINTENANCE_MODE=false`

### Encrypted Secrets (`wrangler pages secret put <KEY>`)
- `SESSION_SECRET` (64+ char random hex)
- `OWNER_BOOTSTRAP_TOKEN` (one-time initial admin provisioning; remove after setup)
- `INTERNAL_CRON_SECRET` (protects `/api/internal/process-outbox`)
- Optional integrations (when enabled):
  - Email: `EMAIL_API_KEY`, `EMAIL_FROM`, `BUSINESS_OWNER_EMAIL`
  - SMS (MSG91): `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_DLT_ORDER_TEMPLATE_ID`
  - WhatsApp Cloud API: `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`
  - Razorpay: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  - Turnstile: `TURNSTILE_SECRET_KEY`

## 4. Custom Domain & Cron Retries
1. Add `chocobyammu.com` and `www.chocobyammu.com` under **Custom domains** in Cloudflare Pages.
2. Verify `https://chocobyammu.com/sitemap.xml` serves dynamic XML and `/_headers` enforces CSP, `X-Frame-Options: DENY`, and `Referrer-Policy`.
3. Configure a Cloudflare Worker Cron trigger every 2–5 minutes calling `POST https://chocobyammu.com/api/internal/process-outbox` with header `X-Cron-Secret: <INTERNAL_CRON_SECRET>`.
