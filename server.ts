import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ApiEnv, handleApiRequest } from './src/server/coreApi.ts';
import { MemoryFileStore } from './src/server/storage.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, '.data');
const DEV_STORE_PATH = path.join(DATA_DIR, 'choco-dev-store.json');

function loadDevStoreJson(): string | null {
  try {
    if (fs.existsSync(DEV_STORE_PATH)) {
      return fs.readFileSync(DEV_STORE_PATH, 'utf-8');
    }
  } catch {
    // ignore read failure and start from clean defaults
  }
  return null;
}

function persistDevStoreJson(filePath: string, data: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, data, 'utf-8');
}

const devStore = new MemoryFileStore({
  filePath: DEV_STORE_PATH,
  loadInitialJson: loadDevStoreJson(),
  persistFn: persistDevStoreJson,
});

function buildEnvFromProcess(): ApiEnv {
  return {
    APP_URL: process.env.APP_URL,
    RELEASE_MODE: process.env.RELEASE_MODE,
    BUSINESS_ORDER_PHONE: process.env.BUSINESS_ORDER_PHONE,
    BUSINESS_WHATSAPP_NUMBER: process.env.BUSINESS_WHATSAPP_NUMBER,
    BUSINESS_OWNER_EMAIL: process.env.BUSINESS_OWNER_EMAIL,
    ENABLE_COMMERCIAL_ORDERING: process.env.ENABLE_COMMERCIAL_ORDERING,
    ENABLE_ONLINE_PAYMENTS: process.env.ENABLE_ONLINE_PAYMENTS,
    ENABLE_LIVE_SMS: process.env.ENABLE_LIVE_SMS,
    ENABLE_LIVE_EMAIL: process.env.ENABLE_LIVE_EMAIL,
    ENABLE_AUTOMATED_WHATSAPP: process.env.ENABLE_AUTOMATED_WHATSAPP,
    ENABLE_PUBLIC_CERTIFICATES: process.env.ENABLE_PUBLIC_CERTIFICATES,
    ENABLE_EXPERIMENTAL_PRODUCTS: process.env.ENABLE_EXPERIMENTAL_PRODUCTS,
    MAINTENANCE_MODE: process.env.MAINTENANCE_MODE,
    SESSION_SECRET: process.env.SESSION_SECRET,
    OWNER_BOOTSTRAP_TOKEN: process.env.OWNER_BOOTSTRAP_TOKEN,
    INTERNAL_CRON_SECRET: process.env.INTERNAL_CRON_SECRET,
    EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
    EMAIL_API_KEY: process.env.EMAIL_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    MSG91_AUTH_KEY: process.env.MSG91_AUTH_KEY,
    MSG91_SENDER_ID: process.env.MSG91_SENDER_ID,
    MSG91_DLT_ORDER_TEMPLATE_ID: process.env.MSG91_DLT_ORDER_TEMPLATE_ID,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
    WHATSAPP_CLOUD_ACCESS_TOKEN: process.env.WHATSAPP_CLOUD_ACCESS_TOKEN || process.env.WHATSAPP_ACCESS_TOKEN,
    WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN,
    WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID,
    WHATSAPP_ORDER_TEMPLATE_NAME: process.env.WHATSAPP_ORDER_TEMPLATE_NAME,
    WHATSAPP_VERIFY_TOKEN: process.env.WHATSAPP_VERIFY_TOKEN,
    WHATSAPP_APP_SECRET: process.env.WHATSAPP_APP_SECRET,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    PUSH_WEBHOOK_URL: process.env.PUSH_WEBHOOK_URL,
    NODE_ENV: process.env.NODE_ENV,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Capture raw text/JSON body for HMAC webhook signature verification & Web Request bridging
  app.use('/api', express.raw({ type: '*/*', limit: '2mb' }));

  app.all('/api/*', async (req, res) => {
    try {
      const protocol = req.protocol || 'http';
      const host = req.get('host') || `localhost:${PORT}`;
      const fullUrl = `${protocol}://${host}${req.originalUrl}`;

      const headers = new Headers();
      for (const [key, val] of Object.entries(req.headers)) {
        if (typeof val === 'string') {
          headers.set(key, val);
        } else if (Array.isArray(val)) {
          headers.set(key, val.join(', '));
        }
      }

      const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
      const rawBody =
        hasBody && Buffer.isBuffer(req.body) && req.body.length > 0 ? req.body : undefined;

      const webRequest = new Request(fullUrl, {
        method: req.method,
        headers,
        body: rawBody ? new Uint8Array(rawBody) : undefined,
      });

      const webResponse = await handleApiRequest(webRequest, buildEnvFromProcess(), devStore, {
        runtime: 'express-preview',
        databaseBound: true,
        clientIp: req.ip || 'unknown',
      });

      res.status(webResponse.status);
      webResponse.headers.forEach((value, key) => {
        if (key.toLowerCase() === 'set-cookie') {
          res.append('Set-Cookie', value);
        } else {
          res.setHeader(key, value);
        }
      });

      const responseBuffer = Buffer.from(await webResponse.arrayBuffer());
      res.send(responseBuffer);
    } catch (err) {
      console.error('[Choco by Ammu API Error]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // Security headers for frontend routes (preserve iframe compatibility for AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Choco by Ammu] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Choco by Ammu server:', err);
  process.exit(1);
});
