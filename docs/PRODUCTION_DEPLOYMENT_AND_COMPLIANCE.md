# Choco by Ammu — Production Deployment, Security & Compliance Runbook

## 1. Architecture Parity
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Motion (`dist/`).
- **Shared API Core**: `src/server/coreApi.ts` + `src/server/storage.ts` + `src/server/notifications.ts` + `src/server/crypto.ts`.
  - **Express Preview (`server.ts`)**: Mounts `handleApiRequest` backed by persistent JSON file storage (`.data/choco-dev-store.json`).
  - **Cloudflare Pages Functions (`functions/api/[[path]].ts`)**: Mounts the exact same `handleApiRequest` backed by Cloudflare D1 (`DB` binding).

## 2. Cloudflare D1 Setup & Migrations
1. Create the D1 database:
   ```bash
   npx wrangler d1 create choco-by-ammu-db
   ```
2. Add the returned `database_id` under `[[d1_databases]]` in `wrangler.toml` (never invent or commit placeholder IDs as active).
3. Apply additive migrations in order:
   ```bash
   npx wrangler d1 migrations apply choco-by-ammu-db --remote
   ```
    - `migrations/0001_initial_schema.sql`: Base tables (`products`, `orders`, `certificates`, `grievances`, `store_config`, etc.).
    - `migrations/0002_production_upgrade.sql`: Pack pricing fields, RBAC staff/sessions/invitations/audit logs, verified notification recipients, durable notification outbox, portal alerts, and WhatsApp dedupe/consent tables.
    - `migrations/0003_fulfillment_and_webhooks.sql`: Checkout delivery metadata, product price history tracking, and payment webhook deduplication tables.

## 3. Secure Owner Provisioning & RBAC (No Default Passwords)
1. Configure server-only secrets in Cloudflare Pages (**Settings → Variables and Secrets**):
   - `OWNER_BOOTSTRAP_TOKEN`: Strong random 32+ character secret used once to create the initial Store Owner.
   - `SESSION_SECRET`: Strong random 64+ character hex string.
   - `INTERNAL_CRON_SECRET`: Secret bearer token for scheduled notification outbox retries (`POST /api/internal/process-outbox`).
2. Visit `https://chocobyammu.com/admin`, select **Owner Setup**, enter `OWNER_BOOTSTRAP_TOKEN`, your email, display name, and a strong password (12+ characters).
3. Immediately scan/copy the one-time **Base32 TOTP Secret** into Google Authenticator / Authy / 1Password and safely store all **8 single-use recovery codes**.
4. Remove or rotate `OWNER_BOOTSTRAP_TOKEN` after initial setup (bootstrap is also permanently locked server-side once any staff account exists).
5. To add operational staff, sign in as Owner → **Staff & Sessions** → generate a 48-hour one-time **Manager** invitation token. Managers must enroll mandatory TOTP MFA upon accepting their invite.

## 4. External Integrations & Pre-Launch Safety Flags
All commercial and live messaging flags default to `false` (`RELEASE_MODE=production_preview`):
- **Business Email**: Kept hidden publicly until owner confirms spelling and sets `BUSINESS_OWNER_EMAIL` (or updates in `/admin → Settings`).
- **Transactional Email**: Set `EMAIL_API_KEY`, `EMAIL_FROM`, verify recipient in `/admin → Outbox & Channels`, then enable `ENABLE_LIVE_EMAIL=true`.
- **Business SMS (India TRAI DLT / MSG91)**: Register Sender ID & DLT templates, set `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_DLT_ORDER_TEMPLATE_ID`, then enable `ENABLE_LIVE_SMS=true`.
- **Official WhatsApp Business Cloud API**: Configure Meta webhook pointing to `https://chocobyammu.com/api/webhooks/whatsapp`, set `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, then enable `ENABLE_AUTOMATED_WHATSAPP=true`. Click-to-chat (`https://wa.me/918977927589`) remains available independently.
- **Razorpay Online Payments**: Complete KYC, set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, then enable `ENABLE_ONLINE_PAYMENTS=true`.
- **Scheduled Outbox Retries**: Point a Cloudflare Cron Worker (every 2–5 minutes) to `POST https://chocobyammu.com/api/internal/process-outbox` with header `Authorization: Bearer <INTERNAL_CRON_SECRET>`.

## 5. Pre-Launch Owner Verification Checklist
- [ ] Confirm whether **Coffee Chocolate & Coffee Crunch (Pack of 50)** is sold as separate SKUs or a mixed 50-piece assortment, then enable `priceConfirmed` in `/admin`.
- [ ] Confirm bulk minimum pack threshold (`bulkMinPacks`) and Visakhapatnam delivery fees (`localDeliveryFee` / `freeDeliveryThreshold`) in `/admin`.
- [ ] Confirm official business email address (`BUSINESS_OWNER_EMAIL`).
- [ ] Upload verified FSSAI registration details in `/admin → Settings & Certs` before enabling `ENABLE_PUBLIC_CERTIFICATES=true`.
- [ ] Verify final ingredient, allergen, net weight, and shelf-life labels per SKU.
- [ ] Switch `RELEASE_MODE=live_commercial` and `ENABLE_COMMERCIAL_ORDERING=true` when ready to accept live orders.
