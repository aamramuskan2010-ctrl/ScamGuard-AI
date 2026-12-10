import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const dir = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(dir, '.tmp-test-data');

// Start every run from a clean database so persistence assertions are deterministic.
fs.rmSync(dataDir, { recursive: true, force: true });
fs.mkdirSync(dataDir, { recursive: true });

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // One database and one rate-limit map per process; run files sequentially.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 20_000,
    env: {
      NODE_ENV: 'test',
      DATA_DIR: dataDir,
      DB_DRIVER: 'sqlite',
      ENABLE_DNS_LOOKUP: 'false',
      ENABLE_TLS_INSPECTION: 'false',
      ENABLE_URLHAUS: 'false',
      ENABLE_OCR: 'false',
      GEMINI_API_KEY: '',
      GOOGLE_SAFE_BROWSING_KEY: '',
      RL_AUTH: '500',
      RL_SCAN: '500',
      RL_ASSISTANT: '500',
      RL_GLOBAL: '5000',
    },
  },
});
