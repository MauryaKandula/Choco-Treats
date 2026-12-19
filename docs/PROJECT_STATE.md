# Choco by Ammu — Project State (`chocobyammu.com`)

## Official Business Details
- **Brand:** Choco by Ammu
- **Domain:** `https://chocobyammu.com`
- **Market:** Visakhapatnam, Andhra Pradesh, India (INR)
- **Business Phone & WhatsApp:** `+91 8977927589` (`https://wa.me/918977927589`)
- **Business Email:** Hidden by default until owner sets `BUSINESS_OWNER_EMAIL`
- **Developer:** Maurya Kandula (`https://mauryakandula.com`)

## Safe Pre-Launch Defaults (Active)
All external & commercial switches remain safely disabled in code defaults, `wrangler.toml`, and `.env.example` until explicitly activated by the owner:
- `RELEASE_MODE=production_preview`
- `ENABLE_COMMERCIAL_ORDERING=false`
- `ENABLE_ONLINE_PAYMENTS=false`
- `ENABLE_LIVE_EMAIL=false`
- `ENABLE_LIVE_SMS=false`
- `ENABLE_AUTOMATED_WHATSAPP=false`
- `ENABLE_PUBLIC_CERTIFICATES=false`
- `ENABLE_EXPERIMENTAL_PRODUCTS=false`
- `MAINTENANCE_MODE=false`

## Architecture Summary
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion (`src/`). Root-relative build (`base: '/'`) with SPA route support (`/`, `/shop`, `/product/:slug`, `/custom-box`, `/bulk-orders`, `/track-order`, `/about`, `/contact`, `/privacy-policy`, `/terms`, `/shipping-policy`, `/refund-policy`, `/admin`, plus legacy aliases).
- **Local Preview Backend:** Express (`server.ts`) mounting `handleApiRequest` (`src/server/coreApi.ts`) with persistent `.data/choco-dev-store.json`.
- **Production Serverless Backend:** Cloudflare Pages Functions (`/functions/api/[[path]].ts` and `/functions/sitemap.xml.ts`) backed by Cloudflare D1 (`migrations/0001_initial_schema.sql`, `migrations/0002_production_upgrade.sql`, `migrations/0003_fulfillment_and_webhooks.sql`).
- **Verified Authentic Catalogue:** 7 authentic chocolate SKUs sourced from verified studio imagery (`public/assets/chocolates/*.webp`) and pricing doc. The 50-piece Coffee Chocolate & Coffee Crunch pack remains enquiry-only (`requiresClarification: true`, `priceConfirmed: false`) until the owner confirms single-flavour vs mixed SKU handling.
