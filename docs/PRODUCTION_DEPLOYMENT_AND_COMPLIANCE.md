# Choco by Ammu — Production Deployment, Operations & Compliance Handbook (V1.0)

**Brand:** Choco by Ammu  
**Owner:** Amanya (`puchakaralaamanya@gmail.com`)  
**Confirmed Business & WhatsApp Number:** `+91 8121216789` (`https://wa.me/918121216789`)  
**Official Domain:** `https://chocobyammu.com` (with `www.chocobyammu.com` 301-redirected to `https://chocobyammu.com`)  
**Primary Market:** Visakhapatnam, Andhra Pradesh, India (INR)

---

## 1. Launch Status Matrix

| Module / Capability | Status | Notes |
| :--- | :--- | :--- |
| Storefront, 7-Tier Pricing, Fuzzy Search, Sorting, Wishlist, Custom Box Builder | **Implemented & Tested** | Fully functional across mobile and desktop |
| Bespoke Gift Message Card Builder (4 luxury themes, live preview, persisted into orders/WhatsApp/Admin) | **Implemented & Tested** | Included inside checkout Cart Drawer |
| Authoritative Server-Side Checkout & Pricing Validation (`/api/orders`) | **Implemented & Tested** | Express preview server + Cloudflare Pages Function adapter |
| Order Tracking (`/track`) + Notify Me Alerts + Enclosed Gift Card Preview | **Implemented & Tested** | Privacy-safe reference lookup |
| Secure Owner Admin Dashboard (`/admin`) | **Implemented & Tested** | Protected by `scrypt` hashed passcode & HMAC Bearer token; first-run claim flow enabled when `ADMIN_PASSCODE` env var is unset |
| Cloudflare D1 SQL Schema & Migrations (`/migrations/0001_initial_schema.sql`) | **Implemented (Ready to Apply)** | Run `wrangler d1 migrations apply` after creating your Cloudflare D1 database |
| 9 Statutory Indian Legal Pages + Live Grievance Redressal Desk (`/legal/*`) | **Implemented & Tested** | Ticket submission & status lookup live |
| Certifications & Food Safety Transparency Page (`/certifications`) | **Implemented (Pending Owner Upload)** | Zero fabricated certificate numbers; awaiting verified FSSAI PDF & registration ID |
| Business SMS Notification Adapter (`+918121216789`) | **Development Adapter Active** | Ready for live MSG91 + TRAI DLT credentials |
| Online Payments (Razorpay UPI / Cards / NetBanking) | **Scaffolded & Safely Gated** | Disabled until Razorpay KYC + live API keys & webhook secret are set |
| Custom Domain (`chocobyammu.com`) & Cloudflare Edge Security | **Ready for DNS Connection** | Follow Section 2 below |

---

## 2. Cloudflare Pages + D1 Deployment & Custom Domain (`chocobyammu.com`)

### Step 1: Create the Cloudflare D1 Database
```bash
npx wrangler login
npx wrangler d1 create choco-by-ammu-db
```
Copy the returned `database_id` into `/wrangler.toml` under `[[d1_databases]]` (uncomment the block and set `binding = "DB"`).

### Step 2: Apply Initial SQL Migration
```bash
npx wrangler d1 migrations apply choco-by-ammu-db --remote
```

### Step 3: Configure Cloudflare Pages Project & Secrets
In the Cloudflare Dashboard → **Workers & Pages** → **Create** → connect your Git repository:
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Node version:** `20`

Add these **Encrypted Environment Variables (Production)** in Cloudflare Pages Settings:
- `ADMIN_PASSCODE` — Strong owner passphrase (min 12 characters, never committed to Git)
- `ADMIN_SESSION_SECRET` — Random 64-character hex string (`openssl rand -hex 32`)
- `BUSINESS_SMS_RECIPIENT` — `+918121216789`
- `RELEASE_MODE` — `production_preview` initially; switch to `live_commercial` only after FSSAI & owner launch sign-off
- `ENABLE_LIVE_SMS` — `false` until MSG91 & TRAI DLT templates are approved
- `ENABLE_ONLINE_PAYMENTS` — `false` until Razorpay KYC is live

### Step 4: Connect `chocobyammu.com` and Redirect `www`
1. In Cloudflare Pages → **Custom domains** → Add `chocobyammu.com` and `www.chocobyammu.com`.
2. Ensure SSL/TLS encryption mode is set to **Full (strict)** with **Always Use HTTPS** enabled.
3. Add a Cloudflare Redirect Rule (or keep `/public/_redirects`):
   - `https://www.chocobyammu.com/*` → `https://chocobyammu.com/$1` (`301 Permanent Redirect`).
4. Verify `/public/_headers` is active (`Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## 3. Indian Regulatory & Statutory Compliance Register

> **Important:** This register summarizes applicable Indian e-commerce and food-business rules for operational planning. Consult a qualified Chartered Accountant or legal counsel before switching `RELEASE_MODE` to `live_commercial`.

| Compliance Area | Official Authority & Portal | Required Owner Action Before Live Commercial Launch |
| :--- | :--- | :--- |
| **Food Safety & Licensing (FSSAI)** | Food Safety and Standards Authority of India — [fssai.gov.in](https://fssai.gov.in) / [foscos.fssai.gov.in](https://foscos.fssai.gov.in) | Obtain FSSAI Basic Registration or State Licence for your Visakhapatnam kitchen; upload the 14-digit licence number and redacted certificate via `/admin` → Certifications. Display the 14-digit FSSAI number on all physical packaging, invoices, and website footer. |
| **Food Packaging & Allergen Labelling** | FSSAI Packaging & Labelling Regulations — [fssai.gov.in](https://fssai.gov.in) | Confirm net weight, vegetarian green dot symbol, complete ingredients, allergens (milk, tree nuts, wheat/gluten), batch date, best-before date, and storage instructions on every box. |
| **Consumer Protection (E-Commerce) Rules, 2020** | Ministry of Consumer Affairs — [consumeraffairs.gov.in](https://consumeraffairs.gov.in) | Keep legal entity name, Visakhapatnam operational address, Grievance Officer details, transparent delivery charges, and cancellation/refund rules accurate on `/legal/*`. Acknowledge grievances within 48 hours and resolve within 1 month. |
| **Digital Personal Data Protection (DPDP Act, 2023)** | Ministry of Electronics & IT — [meity.gov.in](https://meity.gov.in) | Collect only minimal customer order details (name, phone, address, optional email); respond to deletion/correction requests submitted via Grievance Desk or `puchakaralaamanya@gmail.com`. |
| **Telecom Commercial Communications (TRAI DLT)** | Telecom Regulatory Authority of India — [trai.gov.in](https://trai.gov.in) | Register as a Principal Entity on an Indian DLT portal (e.g., Jio/Airtel/Vilpower) and obtain approved Sender ID + Transactional SMS Template ID before enabling live SMS. |
| **GST Registration & Threshold Monitoring** | Goods and Services Tax Network — [gst.gov.in](https://gst.gov.in) | Track annual aggregate turnover against statutory thresholds and inter-state supply rules; activate GST invoicing if/when applicable. |
| **Brand & Trademark Protection** | Controller General of Patents, Designs & Trade Marks — [ipindia.gov.in](https://ipindia.gov.in) | Conduct trademark search and consider filing Class 30 (confectionery/chocolates) for **Choco by Ammu**. |

---

## 4. External Integration Onboarding Guides

### A. Business SMS Alerts to `+918121216789` (MSG91 + TRAI DLT)
1. Complete TRAI DLT Principal Entity registration and register the approved transactional template:
   > `New Choco by Ammu order: {#var#}. Items: {#var#}. Total: ₹{#var#}. View the secure order dashboard for details.`
2. Create an account at MSG91 and link your DLT Entity ID, Sender ID (e.g., `CHOCAM`), and Template ID.
3. Add `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_TEMPLATE_ID`, and `ENABLE_LIVE_SMS=true` to Cloudflare Pages encrypted secrets.
4. Until then, the server cleanly logs every order alert in the **SMS Log** tab inside `/admin` marked `development_adapter`.

### B. Online Payments (Razorpay)
1. Complete Razorpay business KYC with bank account & FSSAI/PAN details.
2. Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `ENABLE_ONLINE_PAYMENTS=true` to Cloudflare Pages secrets.
3. Implement signed webhook verification (`X-Razorpay-Signature` via HMAC-SHA256) before marking online orders as `paid`. Until enabled, checkout safely offers **Pay on Delivery / UPI on Confirmation** and **WhatsApp Direct Confirmation**.

### C. Google Drive Catalog & Asset Import Workflow
1. In `/admin` → **Catalog**, click **Export CSV** to download the current catalog spreadsheet template.
2. Upload the CSV to Google Drive and edit it in Google Sheets (prices, stock, net weight, allergens, publish state).
3. Download the updated sheet as `.csv` (or export `.json`) and import it via `/admin` → **Catalog** → **Import CSV / JSON**.
4. New rows default to `draft` unless `publishState` is explicitly set to `published`, preventing unverified items from going live accidentally.

---

## 5. Security, Cost Controls & Rollback Plan

- **Admin Security:** Passcodes are hashed using `scrypt` with random per-record salts. Sessions use HMAC-SHA256 signed Bearer tokens kept exclusively in browser React memory (never persisted in `localStorage`).
- **Server-Authoritative Pricing:** Client-submitted totals are ignored; the server recalculates every line item, bulk tier, and delivery charge directly from the product catalog.
- **Cost Controls:** Cloudflare Pages & D1 Free Tiers generously cover boutique traffic (100,000+ daily requests, 5M D1 reads/day). Enable Cloudflare Rate Limiting on `/api/orders` and `/api/admin/login` to prevent abuse.
- **Rollback Plan:** Every Cloudflare Pages deployment is immutable. To roll back instantly, open **Cloudflare Pages → Deployments**, pick the previous verified deployment, and click **Rollback to this deployment**.

---

## 6. Third-Party Open Source Licences

This application uses MIT-licensed open-source packages including React, Vite, Tailwind CSS, Lucide React, Motion (`motion/react`), Express, and Vitest. Full licence texts are preserved in `node_modules`.
