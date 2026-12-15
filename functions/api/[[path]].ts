// Cloudflare Pages Function catch-all API handler for chocobyammu.com
// Mirrors server.ts API contract when deployed to Cloudflare Pages with D1 binding `env.DB`.

interface Env {
  DB?: {
    prepare: (query: string) => {
      bind: (...params: unknown[]) => {
        all: () => Promise<{ results: unknown[] }>;
        first: () => Promise<Record<string, unknown> | null>;
        run: () => Promise<{ success: boolean }>;
      };
    };
  };
  APP_URL?: string;
  RELEASE_MODE?: string;
  BUSINESS_ORDER_PHONE?: string;
  ENABLE_COMMERCIAL_ORDERING?: string;
  ENABLE_ONLINE_PAYMENTS?: string;
  ENABLE_LIVE_SMS?: string;
  MSG91_AUTH_KEY?: string;
  MSG91_SENDER_ID?: string;
  MSG91_DLT_ORDER_TEMPLATE_ID?: string;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });

export const onRequest = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === '/api/health') {
    return json({
      ok: true,
      brand: 'Choco by Ammu',
      domain: env.APP_URL || 'https://chocobyammu.com',
      runtime: 'cloudflare-pages-functions',
      databaseBound: Boolean(env.DB),
      releaseMode: env.RELEASE_MODE || 'production_preview',
      timestamp: new Date().toISOString(),
    });
  }

  if (path === '/api/config' && request.method === 'GET') {
    return json({
      brandName: 'Choco by Ammu',
      domain: env.APP_URL || 'https://chocobyammu.com',
      releaseMode: env.RELEASE_MODE || 'production_preview',
      featureFlags: {
        enableCommercialOrdering: env.ENABLE_COMMERCIAL_ORDERING === 'true',
        enableOnlinePayments: env.ENABLE_ONLINE_PAYMENTS === 'true',
        enableLiveSms: env.ENABLE_LIVE_SMS === 'true' && Boolean(env.MSG91_AUTH_KEY),
        enableAutomatedWhatsApp: false,
        enablePublicCertificates: true,
        enableExperimentalProducts: true,
        maintenanceMode: false,
      },
    });
  }

  if (!env.DB) {
    return json(
      {
        error:
          'Cloudflare D1 database binding (DB) is not yet configured. Bind choco-by-ammu-db in Cloudflare Pages Settings -> Functions -> D1 database bindings and apply migrations/0001_initial_schema.sql.',
      },
      503
    );
  }

  if (path === '/api/products' && request.method === 'GET') {
    const { results } = await env.DB.prepare(
      "SELECT * FROM products WHERE publish_state = 'published' AND is_active = 1 ORDER BY featured DESC, name ASC"
    )
      .bind()
      .all();
    return json({ products: results });
  }

  if (path === '/api/certificates' && request.method === 'GET') {
    const { results } = await env.DB.prepare(
      'SELECT id, name, issuing_authority, registration_number, issue_date, expiry_date, verification_url, verification_status, public_document_url, redacted_for_public, renewal_note FROM certificates ORDER BY id ASC'
    )
      .bind()
      .all();
    return json({ certificates: results });
  }

  return json({ error: 'Endpoint requires full D1 deployment or Express server runtime.' }, 404);
};
