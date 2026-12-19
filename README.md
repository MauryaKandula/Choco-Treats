# Choco by Ammu — Handcrafted Artisan Chocolates (`chocobyammu.com`)

Luxury handcrafted small-batch chocolate boutique in Visakhapatnam, Andhra Pradesh.

- **Official Website:** `https://chocobyammu.com`
- **Business & WhatsApp:** `+91 8977927589` (`https://wa.me/918977927589`)
- **Developer:** [Maurya Kandula](https://mauryakandula.com)
- **Business Email:** Configurable via `BUSINESS_OWNER_EMAIL` (hidden until confirmed by owner)

## Key Features
- **Verified Authentic Product Catalogue:** Pack-based pricing and authentic studio photography across Berry White Chocolate (Pack of 3 — ₹100 / ₹80 bulk), Berry Dark Chocolate (Pack of 3 — ₹100 / ₹80 bulk), Dry Fruit Chocolate (Pack of 4 — ₹60 / ₹50 bulk), White Chocolate Strips (Pack of 6 — ₹120 / ₹100 bulk), Plain Chocolate Lollipop (Pack of 5 — ₹100 / ₹80 bulk), Coffee Chocolate Package (Pack of 10 — ₹150), and Coffee Chocolate & Coffee Crunch (Pack of 50 — enquiry-only until SKU mix confirmed).
- **Bespoke Gift Message Card Builder:** Live miniature luxury stationery customizer inside the Cart Drawer (4 paper & foil themes, occasion presets, To/From fields, note) persisted through checkout, WhatsApp summaries, Order Tracking, Printable Documents, and Admin fulfillment.
- **Server-Authoritative Checkout, Tracking & Printable Documents:** Express preview API (`server.ts`) and Cloudflare Pages Functions (`/functions/api/[[path]].ts`) backed by D1 SQL migrations (`/migrations/0001–0003`), supporting Visakhapatnam PIN validation, policy acknowledgement, delivery slots, COD caps, Razorpay Orders/Webhook support, verified Order Tracking (`/track-order`), and downloadable Acknowledgements / Invoices / Paid Receipts / Packing Slips.
- **RBAC + MFA Admin & Operations Portal (`/admin`):** Token-gated single-use Owner provisioning (`OWNER_BOOTSTRAP_TOKEN`), mandatory RFC 6238 TOTP MFA + recovery codes, Role-Based Access Control (Owner vs Manager), Manual WhatsApp/Phone Order creation, COD collection, Courier/Dispatch assignment, Price History auditing, Durable Notification Outbox, and live Pre-Launch Feature Flags.

## Local Development & Verification

```bash
npm install
npm run dev      # Starts Express API + Vite dev server on http://localhost:3000
npm run lint     # TypeScript typecheck (tsc --noEmit)
npm run test     # Vitest unit & integration suite
npm run build    # Production Vite bundle in dist/
```

## Documentation
- [`docs/PROJECT_STATE.md`](./docs/PROJECT_STATE.md) — Current implementation state and launch defaults
- [`docs/RELEASE_CHECKLIST.md`](./docs/RELEASE_CHECKLIST.md) — Step-by-step owner verification and go-live checklist
- [`docs/CLOUDFLARE_SETUP.md`](./docs/CLOUDFLARE_SETUP.md) — Cloudflare Pages, D1 migrations, DNS, and secrets setup
- [`docs/PRODUCTION_DEPLOYMENT_AND_COMPLIANCE.md`](./docs/PRODUCTION_DEPLOYMENT_AND_COMPLIANCE.md) — Security, TRAI DLT, Razorpay, and compliance register
