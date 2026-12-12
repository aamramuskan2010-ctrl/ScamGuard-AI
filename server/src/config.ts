import 'dotenv/config';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function bool(value: string | undefined, fallback = false): boolean {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
}

function int(value: string | undefined, fallback: number): number {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
}

const isProd = process.env.NODE_ENV === 'production';

// Vercel (and similar serverless hosts) expose a read-only bundle and only /tmp is
// writable. Keep SQLite on /tmp there and disable OCR by default because Tesseract
// cannot cache its language data in the read-only deployment directory. This is a
// demo-mode fallback: /tmp is ephemeral, so use Supabase for durable persistence.
const onVercel = Boolean(process.env.VERCEL);

export const config = {
  isProd,
  port: int(process.env.PORT, 8787),
  clientOrigins: (process.env.CLIENT_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  dataDir: process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : onVercel
      ? path.join(os.tmpdir(), 'scamguard')
      : path.join(rootDir, 'data'),
  dbDriver: (process.env.DB_DRIVER ?? 'sqlite').toLowerCase() === 'supabase' ? 'supabase' : 'sqlite',
  supabase: {
    url: process.env.SUPABASE_URL ?? '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? '',
    model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
    timeoutMs: int(process.env.GEMINI_TIMEOUT_MS, 20000),
  },
  intel: {
    safeBrowsingKey: process.env.GOOGLE_SAFE_BROWSING_KEY ?? '',
    urlhausEnabled: bool(process.env.ENABLE_URLHAUS, true),
    // abuse.ch requires an Auth-Key for the URLhaus v1 API (it returned 401 to
    // anonymous requests during live verification). Without a key the provider
    // is reported as unavailable instead of failing open.
    urlhausAuthKey: process.env.URLHAUS_AUTH_KEY ?? '',
    timeoutMs: int(process.env.INTEL_TIMEOUT_MS, 6000),
  },
  urlInspection: {
    dnsLookup: bool(process.env.ENABLE_DNS_LOOKUP, true),
    tlsInspection: bool(process.env.ENABLE_TLS_INSPECTION, false),
  },
  auth: {
    sessionTtlDays: int(process.env.SESSION_TTL_DAYS, 30),
    cookieName: 'sg_session',
    secureCookies: bool(process.env.SECURE_COOKIES, isProd),
    // Google Identity Services only needs the public client ID. The browser
    // receives an ID token and the server verifies it with Google; no client
    // secret is stored or shipped.
    googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  },
  rateLimits: {
    authPer15Min: int(process.env.RL_AUTH, 20),
    scanPer15Min: int(process.env.RL_SCAN, 40),
    assistantPer15Min: int(process.env.RL_ASSISTANT, 30),
    globalPer15Min: int(process.env.RL_GLOBAL, 300),
  },
  ocr: {
    enabled: bool(process.env.ENABLE_OCR, !onVercel),
    maxImageBytes: int(process.env.MAX_IMAGE_BYTES, 5 * 1024 * 1024),
    maxEmailBytes: int(process.env.MAX_EMAIL_BYTES, 1024 * 1024),
  },
  maxInputChars: int(process.env.MAX_INPUT_CHARS, 12000),
  trustProxy: bool(process.env.TRUST_PROXY, false),
} as const;

export type PublicConfig = {
  aiConfigured: boolean;
  aiModel: string;
  threatIntel: { safeBrowsing: boolean; urlhaus: boolean };
  ocrEnabled: boolean;
  dnsLookup: boolean;
  tlsInspection: boolean;
  dbDriver: 'sqlite' | 'supabase';
  authMode: 'local';
  googleClientId: string | null;
};

export function publicConfig(): PublicConfig {
  return {
    aiConfigured: Boolean(config.gemini.apiKey),
    aiModel: config.gemini.model,
    threatIntel: {
      safeBrowsing: Boolean(config.intel.safeBrowsingKey),
      urlhaus: config.intel.urlhausEnabled && Boolean(config.intel.urlhausAuthKey),
    },
    ocrEnabled: config.ocr.enabled,
    dnsLookup: config.urlInspection.dnsLookup,
    tlsInspection: config.urlInspection.tlsInspection,
    dbDriver: config.dbDriver,
    authMode: 'local',
    googleClientId: config.auth.googleClientId || null,
  };
}
