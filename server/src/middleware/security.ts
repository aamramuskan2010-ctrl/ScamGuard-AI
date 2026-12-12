import type { NextFunction, Request, Response } from 'express';
import { config } from '../config.js';
import { HttpError, isHttpError } from '../lib/errors.js';

const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";
const APP_CSP = [
  "default-src 'self'",
  // Google Identity Services loads its client from accounts.google.com and opens
  // a verification frame there. Nothing else is allowed to execute.
  "script-src 'self' https://accounts.google.com",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://accounts.google.com",
  "frame-src https://accounts.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // APIs never need to load resources; the SPA needs its own bundled assets.
  res.setHeader('Content-Security-Policy', req.path.startsWith('/api') ? API_CSP : APP_CSP);
  res.setHeader('Cache-Control', 'no-store');
  if (config.isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

function sweep(now: number): void {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function rateLimit(opts: { max: number; windowMs: number; scope: string }) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    sweep(now);
    const identity = req.user?.id ?? req.ip ?? 'unknown';
    const key = `${opts.scope}:${identity}`;
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + opts.windowMs };
      buckets.set(key, bucket);
    }
    bucket.count++;
    const remaining = Math.max(0, opts.max - bucket.count);
    res.setHeader('RateLimit-Limit', String(opts.max));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));
    if (bucket.count > opts.max) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      next(new HttpError(429, 'RATE_LIMITED', 'Too many requests. Please wait a few minutes and try again.'));
      return;
    }
    next();
  };
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}

/** Defense-in-depth CSRF check for cookie-authenticated state changes. */
export function originCheck(req: Request, _res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.authSource !== 'cookie') return next();
  const origin = req.headers.origin;
  if (!origin) return next();
  if (config.clientOrigins.includes(origin)) return next();
  // Same-origin deployments (Vercel, Render, a custom domain) must not require
  // duplicating the public URL in CLIENT_ORIGIN. Compare the Origin host to Host.
  try {
    const host = req.get('host');
    if (host && new URL(origin).host.toLowerCase() === host.toLowerCase()) return next();
  } catch {
    /* malformed Origin falls through to rejection */
  }
  next(new HttpError(403, 'ORIGIN_REJECTED', 'Request origin is not allowed.'));
}

export function notFound(_req: Request, _res: Response, next: NextFunction): void {
  next(new HttpError(404, 'NOT_FOUND', 'The requested endpoint does not exist.'));
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (isHttpError(err)) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details ?? undefined },
    });
    return;
  }
  if (err instanceof Error && err.name === 'PayloadTooLargeError') {
    res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'The submitted content is too large.' } });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' } });
    return;
  }
  if (err instanceof Error && err.name === 'MulterError') {
    const code = (err as Error & { code?: string }).code;
    if (code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: { code: 'FILE_TOO_LARGE', message: 'The uploaded file is larger than the allowed limit.' } });
      return;
    }
    res.status(400).json({ error: { code: 'UPLOAD_REJECTED', message: 'The file upload could not be accepted.' } });
    return;
  }
  if (err instanceof Error && /^Only .*(files?|screenshots?|images?)/i.test(err.message)) {
    res.status(400).json({ error: { code: 'INVALID_FILE', message: err.message } });
    return;
  }
  if (err instanceof Error && err.message.includes('Only .eml')) {
    res.status(400).json({ error: { code: 'INVALID_FILE', message: err.message } });
    return;
  }
  // Never leak stack traces or upstream payloads to clients.
  console.error('[scamguard] unhandled error:', err instanceof Error ? err.message : 'unknown');
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side. Please try again.' },
  });
}
