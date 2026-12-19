import { D1DatabaseLike, D1DataStore, MemoryFileStore } from '../src/server/storage.ts';

interface CloudflareSitemapEnv {
  DB?: D1DatabaseLike;
  APP_URL?: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const onRequest = async (context: {
  env: CloudflareSitemapEnv;
}): Promise<Response> => {
  const baseUrl = (context.env.APP_URL || 'https://chocobyammu.com').replace(/\/+$/, '');
  const store = context.env.DB ? new D1DataStore(context.env.DB) : new MemoryFileStore();
  const [products, cfg] = await Promise.all([
    store.listProducts(false).catch(() => []),
    store.getConfig().catch(() => null),
  ]);

  const staticPaths = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/shop', priority: '0.9', changefreq: 'weekly' },
    { path: '/custom-box', priority: '0.85', changefreq: 'monthly' },
    { path: '/bulk-orders', priority: '0.8', changefreq: 'monthly' },
    { path: '/track-order', priority: '0.7', changefreq: 'monthly' },
    { path: '/about', priority: '0.7', changefreq: 'monthly' },
    { path: '/contact', priority: '0.7', changefreq: 'monthly' },
    ...(cfg?.featureFlags.enablePublicCertificates
      ? [{ path: '/certifications', priority: '0.6', changefreq: 'monthly' }]
      : []),
    { path: '/privacy-policy', priority: '0.4', changefreq: 'yearly' },
    { path: '/terms', priority: '0.4', changefreq: 'yearly' },
    { path: '/shipping-policy', priority: '0.4', changefreq: 'yearly' },
    { path: '/refund-policy', priority: '0.4', changefreq: 'yearly' },
    { path: '/legal/food-safety', priority: '0.4', changefreq: 'yearly' },
    { path: '/legal/grievance', priority: '0.4', changefreq: 'yearly' },
  ];

  const productUrls = products
    .filter((p) => p.isActive && p.publishState === 'published')
    .map((p) => ({
      path: `/product/${encodeURIComponent(p.slug)}`,
      priority: p.priceConfirmed ? '0.85' : '0.75',
      changefreq: 'weekly',
    }));

  const entries = [...staticPaths, ...productUrls]
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(`${baseUrl}${entry.path}`)}</loc>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
