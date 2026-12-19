// Cloudflare Pages Function catch-all API handler for chocobyammu.com
// Executes the exact same shared coreApi engine as Express preview, backed by Cloudflare D1 (`env.DB`).

import { ApiEnv, handleApiRequest } from '../../src/server/coreApi.ts';
import { D1DatabaseLike, D1DataStore, MemoryFileStore } from '../../src/server/storage.ts';

interface CloudflareEnv extends ApiEnv {
  DB?: D1DatabaseLike;
}

export const onRequest = async (context: { request: Request; env: CloudflareEnv }): Promise<Response> => {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  // Public read-only health/config can still respond gracefully if D1 isn't bound yet
  if (!env.DB) {
    if (path === '/api/health' || path === '/api/config' || path === '/api/products') {
      const fallbackStore = new MemoryFileStore();
      return handleApiRequest(request, env, fallbackStore, {
        runtime: 'cloudflare-pages-functions',
        databaseBound: false,
      });
    }
    return new Response(
      JSON.stringify({
        error:
          'Cloudflare D1 database binding (DB) is not yet configured. Bind choco-by-ammu-db in Cloudflare Pages Settings -> Functions -> D1 database bindings and apply migrations/0001_initial_schema.sql and migrations/0002_production_upgrade.sql.',
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  const d1Store = new D1DataStore(env.DB);
  return handleApiRequest(request, env, d1Store, {
    runtime: 'cloudflare-pages-functions',
    databaseBound: true,
  });
};
