# Choco by Ammu — Pre-Launch & Production Release Checklist

## 1. Content & Business Confirmation (Owner Action Required)
- [ ] Confirm **Coffee Chocolate & Coffee Crunch (Pack of 50)** mix/SKU decision in `/admin -> Catalog & Pricing` before setting `priceConfirmed = published`.
- [ ] Confirm final per-SKU ingredient declarations, net weights, allergen lists, and shelf life labels in `/admin -> Catalog & Pricing`.
- [ ] Set official verified `BUSINESS_OWNER_EMAIL` in Cloudflare Pages variables or `/admin -> Settings` once domain inbox spelling is finalized.
- [ ] Confirm `bulkMinPacks`, `localDeliveryFee`, `freeDeliveryThreshold`, `minOrderValue`, `codEnabled`, `codMaxAmount`, and serviceable Visakhapatnam PIN codes in `/admin -> Settings`.

## 2. Security & Provisioning (Mandatory Before Going Live)
- [ ] Configure `OWNER_BOOTSTRAP_TOKEN`, `SESSION_SECRET`, and `INTERNAL_CRON_SECRET` in Cloudflare Pages secrets.
- [ ] Complete single-use Owner Setup at `/admin` and enroll TOTP MFA (save all 8 recovery codes offline).
- [ ] Verify `/api/admin/bootstrap` returns `409 Conflict` after Owner creation and remove `OWNER_BOOTSTRAP_TOKEN`.
- [ ] Verify `/admin` sets `<meta name="robots" content="noindex, nofollow">` and `/robots.txt` blocks `/admin` and `/api/`.

## 3. Compliance & Statutory Documents
- [ ] Enter verified FSSAI registration number and expiry dates in `/admin -> Settings & Certs` BEFORE toggling `ENABLE_PUBLIC_CERTIFICATES=true`.
- [ ] Review `/privacy-policy`, `/terms`, `/shipping-policy`, `/refund-policy`, `/legal/food-safety`, and `/legal/grievance` links.

## 4. Channel Activation Sequence
1. Keep `RELEASE_MODE=production_preview` during staging verification on `*.pages.dev`.
2. Add Resend/Email keys + verify owner email recipient -> test notification delivery -> set `ENABLE_LIVE_EMAIL=true`.
3. Add MSG91 TRAI DLT keys/templates -> set `ENABLE_LIVE_SMS=true`.
4. (Optional) Configure Razorpay KYC, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and webhook `/api/webhooks/razorpay` -> set `ENABLE_ONLINE_PAYMENTS=true`.
5. When ready for public orders, switch `RELEASE_MODE=live_commercial` and `ENABLE_COMMERCIAL_ORDERING=true`.
