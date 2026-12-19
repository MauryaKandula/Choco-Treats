# Store orders and business alerts

The storefront saves orders, deducts stock, and creates a portal alert and outbox entries in one D1 batch. Payment is due at pickup or local delivery. Online payments remain disabled.

Use the production Pages project choco-by-ammu with its DB binding. Apply migrations before deploying. Keep preview deployments isolated from live data. Never submit test orders to the public site.

The choco-by-ammu-alerts Worker runs once per minute without a public route. Deploy it separately with `wrangler deploy --config wrangler.alerts.toml`. Cloudflare sends only to the verified owner mailbox through the EMAIL binding. Verify the mailbox before relying on email.

Configure SMS secrets on **choco-by-ammu-alerts**, not in frontend code. Use MSG91_AUTH_KEY, MSG91_SENDER_ID and MSG91_DLT_ORDER_TEMPLATE_ID. The last value must be the MSG91 SMS template ID mapped to the approved DLT template. Configure one variable named order_reference. Verify that the approved content matches the provider configuration. Keep provider keys private.

Use the dashboard's Outbox & Channels tab to retry disabled or failed jobs after setup. Sent means accepted by the provider. Check the provider for delivery confirmation. The in-app order list remains authoritative.

The first owner sets a password and enrolls an authenticator through /admin with the private OWNER_BOOTSTRAP_TOKEN. Save recovery codes offline. Remove the bootstrap secret after setup. Never share the token or codes.
