# Choco by Ammu — Handcrafted Artisan Chocolates (`chocobyammu.com`)

Luxury handcrafted small-batch chocolate boutique by **Amanya** in Visakhapatnam, Andhra Pradesh.

- **Official Website:** `https://chocobyammu.com`
- **Business & WhatsApp:** `+91 8121216789` (`https://wa.me/918121216789`)
- **Email:** `puchakaralaamanya@gmail.com`

## Key Features
- **Artisan Catalog & 7-Tier Pricing Matrix:** Individual/Customer and Bulk/Retailer rates (auto-calculated savings at 12+ pieces) across Coffee, Roasted Dry Fruits, Fruit Infusions, Signature Kunafa Pastry, Classic Milk, Bespoke 6-Packs, and Curated 12-Boxes.
- **Bespoke Gift Message Card Builder:** Live miniature luxury stationery customizer inside the Cart Drawer (4 paper & foil themes, occasion presets, To/From fields, 220-character note) persisted through checkout, WhatsApp messages, Order Tracking, and Admin fulfillment.
- **Server-Authoritative Checkout & Order Tracking:** Express preview API (`server.ts`) and Cloudflare Pages Functions (`/functions/api/[[path]].ts`) backed by D1 SQL migrations (`/migrations/0001_initial_schema.sql`), with live Order Tracking (`/track`), email status alert opt-in, and privacy-safe Business SMS notifications to `+918121216789`.
- **Owner Admin Dashboard (`/admin`):** Secure passcode-protected management for orders, enclosed gift notes, catalog stock & pricing, Google Drive CSV/JSON import/export, food safety certifications, customer grievance tickets, SMS logs, and release/feature flags.
- **Indian Statutory Compliance & Transparency:** Dedicated Certifications & Food Safety page (`/certifications`) with zero fabricated credentials, 9 Indian statutory legal pages (`/legal/*`), and a live Grievance Redressal Desk.

## Local Development & Verification

```bash
npm install
npm run dev      # Starts Express API + Vite dev server on http://localhost:3000
npm run lint     # TypeScript typecheck (tsc --noEmit)
npm run test     # Vitest unit test suite
npm run build    # Production Vite bundle in dist/
```

## Production Deployment & Compliance
See [`docs/PRODUCTION_DEPLOYMENT_AND_COMPLIANCE.md`](./docs/PRODUCTION_DEPLOYMENT_AND_COMPLIANCE.md) for the full Cloudflare Pages + D1 deployment guide, `chocobyammu.com` DNS setup, MSG91/TRAI DLT SMS onboarding, Razorpay activation checklist, and Indian Regulatory Compliance Register.
