import { createApp } from './app.js';
import { config } from './config.js';
import { getStore } from './db/index.js';

async function main(): Promise<void> {
  const store = await getStore();
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`[scamguard] API listening on http://localhost:${config.port} (driver: ${store.driver}, env: ${config.isProd ? 'production' : 'development'})`);
    console.log(
      `[scamguard] features — AI: ${config.gemini.apiKey ? 'configured' : 'not configured'}, Safe Browsing: ${
        config.intel.safeBrowsingKey ? 'configured' : 'not configured'
      }, URLhaus: ${config.intel.urlhausEnabled ? (config.intel.urlhausAuthKey ? 'on' : 'enabled, no Auth-Key') : 'off'}, OCR: ${config.ocr.enabled ? 'on' : 'off'}`,
    );
  });

  const shutdown = (signal: string) => {
    console.log(`[scamguard] ${signal} received, shutting down.`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[scamguard] failed to start:', err instanceof Error ? err.message : err);
  process.exit(1);
});
