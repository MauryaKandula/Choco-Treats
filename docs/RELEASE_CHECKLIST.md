# Choco by Ammu — release gate (India)
Status: NOT APPROVED FOR COMMERCIAL LAUNCH. Proposed domain assumed chocobyammu.com; verify ownership and exact TLD before setting canonical URLs. Existing ChocoTreat brand is retained pending owner and trademark approval.

## Technical acceptance
- Use Node 22.12+ (prefer current Node 22 LTS patch); npm ci; npm run lint; npm run build; node --experimental-strip-types --test tests/order-utils.test.mts; npm audit --omit=dev; review full dependency audit.
- Verify built preview on desktop and mobile: shop filters, images, navigation, separate wrapper quantities/removal, cart persistence, custom box exact flavor composition and notes, 6/12/24 counts, retail/bulk totals, delivery/pickup, invalid phone/pincode, email and WhatsApp drafts, copy success/failure, accessibility, browser back and reload, no console errors.
- Test only with synthetic customer data. Do not send real messages or place real orders without permission.
- VITE_ENABLE_ORDERS defaults false; set true only on approved deployment. Verify VITE_WHATSAPP_NUMBER with owner in international format; existing email and delivery zones also need confirmation.
- GitHub Pages does not allow hosting an online business or e-commerce website. Keep as noncommercial preview only; choose a host whose terms permit the intended use. Cloudflare Pages candidate: connect repository, production branch main, build npm run build, output dist, Node 22, configure public build settings. Verify applicable host terms. Add purchased domain in hosting dashboard, follow DNS instructions, enforce HTTPS and redirect www or apex to one canonical host. Keep GitHub Pages demo non-transactional.
- Confirm deployed asset paths at root; add final canonical URL, Open Graph image, sitemap, Search Console verification after domain and brand approval. _headers applies on Cloudflare Pages only; review CSP after full browser tests.
- Rollback by redeploying last known good production commit. No payment handling or customer database exists; do not market this as automated checkout.

## Business owner sign-off required before enabling orders
- Verify legal seller name, business address, approved support phone/email and grievance officer/contact; publish applicable details and FSSAI number.
- Obtain food manufacturing registration/license via FoSCoS for the premises; confirm whether website/WhatsApp facilitated ordering requires additional E-Commerce central license. General turnover thresholds revised from 1 Apr 2026, but special category rules apply.
- Verify local GVMC trade licence/home business permissions and Legal Metrology registration where applicable; GST registration, invoicing and interstate supplies with CA.
- Product/packaging: actual ingredients and allergens (including cross-contact), net weight, MRP inclusive of applicable taxes, batch, date marking, shelf life validated by owner, storage, veg/nonveg mark, manufacturer details and FSSAI number, customer care. Confirm correct food category: chocolate vs compound/confectionery. No invented claims or registration numbers. Verify website food information before purchase.
- Approve pricing, delivery charges, areas, lead time, cancellation and refund process, grievance handling, safe handling, and order confirmation. Preserve statutory rights for defective/wrong/late goods. Publish full policies before launch.
- Approve privacy notice reflecting actual hosting, fonts, WhatsApp/email, purpose, retention, rights and contact. Confirm DPDP commencement dates and other applicable privacy obligations. Avoid storing unnecessary personal info.
- Search IP India for Choco by Ammu, ChocoByAmmu, ChocoTreat and similar marks (Class 30; consider 35), verify logo and domain rights, avoid registered mark symbol until registered. Domain availability is not trademark clearance.
- Review all photos, generated images, logos, fonts and source code rights; retain proof of permissions and AI tool terms. Identify representative imagery as illustrative. Repository is public and has no project-wide reuse licence; keep proprietary source rights subject to owner/developer agreement. Do not apply an MIT licence to owner assets. Lockfile license metadata is not full clearance; collect applicable dependency license texts/notices including MIT, Apache-2.0, BSD, ISC, MPL-2.0 and CC-BY-4.0, verify shipped code and fonts. Remove unused packages only after regression tests.

## Official reference entrypoints
- https://foscos.fssai.gov.in/
- https://ipindia.gov.in/
- https://consumeraffairs.gov.in/
- https://www.meity.gov.in/
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://developers.cloudflare.com/pages/configuration/custom-domains/

This is a readiness checklist, not a legal certificate, licence or trademark opinion. Do not claim a pass until the respective test has actually run.
