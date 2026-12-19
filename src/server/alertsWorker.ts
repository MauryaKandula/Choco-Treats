import { D1DataStore, type D1DatabaseLike } from './storage.ts';
import { processNotificationOutbox, type NotificationEnv } from './notifications.ts';
import { buildEffectiveConfig } from './coreApi.ts';

interface Env extends NotificationEnv {
  DB: D1DatabaseLike;
}

// No public HTTP endpoint. Only process jobs persisted by the storefront.
export default {
  async scheduled(_event: unknown, env: Env) {
    const store = new D1DataStore(env.DB);
    const config = buildEffectiveConfig(await store.getConfig(), {
      ...env,
      ENABLE_LIVE_SMS: env.MSG91_AUTH_KEY && env.MSG91_SENDER_ID && env.MSG91_DLT_ORDER_TEMPLATE_ID ? env.ENABLE_LIVE_SMS : 'false',
    });
    const result = await processNotificationOutbox({ store, config, env });
    if (result.processed) console.log('Order alert processing', result);
  },
};
