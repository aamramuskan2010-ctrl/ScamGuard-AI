import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { getStore } from '../db/index.js';
import { HttpError } from '../lib/errors.js';
import { parseWith } from '../lib/validate.js';
import {
  clearSessionCookie,
  createSession,
  hashPassword,
  publicUser,
  requireAuth,
  revokeSession,
  setSessionCookie,
  verifyPassword,
} from '../services/auth.js';
import { rateLimit } from '../middleware/security.js';

const router = Router();

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(200)
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Password must include at least one letter and one number.');

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1, 'Please enter your name.').max(80),
  locale: z.enum(['en', 'hi', 'te']).optional(),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});

const googleSchema = z.object({
  credential: z.string().trim().min(20, 'Missing Google credential.').max(8192),
  locale: z.enum(['en', 'hi', 'te']).optional(),
});

const GOOGLE_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

/**
 * Verifies a Google Identity Services ID token server-side. Google's tokeninfo
 * endpoint checks the signature and expiry; we additionally pin the audience to
 * this deployment's client ID and require a verified email.
 */
async function verifyGoogleCredential(credential: string): Promise<{ email: string; name: string }> {
  const clientId = config.auth.googleClientId;
  if (!clientId) {
    throw new HttpError(
      503,
      'GOOGLE_NOT_CONFIGURED',
      'Google sign-in is not configured on this server. Use email and password instead.',
    );
  }

  let payload: Record<string, unknown>;
  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      throw new HttpError(401, 'GOOGLE_TOKEN_INVALID', 'Google could not verify this sign-in. Please try again.');
    }
    payload = (await response.json()) as Record<string, unknown>;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(503, 'GOOGLE_UNAVAILABLE', 'Google sign-in is temporarily unavailable. Try email sign-in instead.');
  }

  const expired = Number(payload.exp) * 1000 < Date.now();
  if (
    String(payload.aud ?? '') !== clientId ||
    !GOOGLE_ISSUERS.has(String(payload.iss ?? '')) ||
    String(payload.email_verified ?? '') !== 'true' ||
    expired
  ) {
    throw new HttpError(401, 'GOOGLE_TOKEN_INVALID', 'This Google sign-in could not be verified. Please try again.');
  }

  const email = String(payload.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(401, 'GOOGLE_EMAIL_UNAVAILABLE', 'Google did not share a verified email address for this account.');
  }

  const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
  const name = (rawName || email.split('@')[0] || 'ScamGuard user').replace(/\s+/g, ' ').slice(0, 80);
  return { email, name };
}

const authLimiter = rateLimit({ max: config.rateLimits.authPer15Min, windowMs: 15 * 60_000, scope: 'auth' });

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const body = parseWith(registerSchema, req.body);
    const store = await getStore();
    const existing = await store.findUserByEmail(body.email);
    if (existing) {
      throw new HttpError(409, 'EMAIL_IN_USE', 'An account with this email already exists. Try signing in.');
    }
    const user = {
      id: crypto.randomUUID(),
      email: body.email,
      passwordHash: hashPassword(body.password),
      name: body.name,
      locale: body.locale ?? 'en',
      storeContent: true,
      createdAt: new Date().toISOString(),
    };
    await store.createUser(user);
    const session = await createSession(user.id);
    setSessionCookie(res, session.token, session.expiresAt);
    res.status(201).json({ user: publicUser(user), token: session.token, expiresAt: session.expiresAt.toISOString() });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const body = parseWith(loginSchema, req.body);
    const store = await getStore();
    const user = await store.findUserByEmail(body.email);
    // Constant-ish work even when the account does not exist, to reduce user enumeration timing signals.
    const storedHash = user?.passwordHash ?? 'scrypt$16384$8$1$00000000000000000000000000000000$' + '0'.repeat(128);
    const ok = verifyPassword(body.password, storedHash) && Boolean(user);
    if (!ok || !user) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }
    await store.deleteExpiredSessions(new Date().toISOString());
    const session = await createSession(user.id);
    setSessionCookie(res, session.token, session.expiresAt);
    res.json({ user: publicUser(user), token: session.token, expiresAt: session.expiresAt.toISOString() });
  } catch (err) {
    next(err);
  }
});

router.post('/google', authLimiter, async (req, res, next) => {
  try {
    const body = parseWith(googleSchema, req.body);
    const profile = await verifyGoogleCredential(body.credential);
    const store = await getStore();

    let user = await store.findUserByEmail(profile.email);
    if (!user) {
      const created = {
        id: crypto.randomUUID(),
        email: profile.email,
        // Google-verified accounts get an unguessable password hash: they sign in
        // with Google, never with a password. Linking a password later stays possible.
        passwordHash: hashPassword(crypto.randomBytes(32).toString('hex')),
        name: profile.name,
        locale: body.locale ?? 'en',
        storeContent: true,
        createdAt: new Date().toISOString(),
      };
      try {
        await store.createUser(created);
        user = created;
      } catch (err) {
        // A concurrent first sign-in may have created the same email already.
        user = await store.findUserByEmail(profile.email);
        if (!user) throw err;
      }
    }

    await store.deleteExpiredSessions(new Date().toISOString());
    const session = await createSession(user.id);
    setSessionCookie(res, session.token, session.expiresAt);
    res.json({ user: publicUser(user), token: session.token, expiresAt: session.expiresAt.toISOString() });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    if (req.sessionToken) await revokeSession(req.sessionToken);
    clearSessionCookie(res);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/me', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

const updateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  locale: z.enum(['en', 'hi', 'te']).optional(),
  storeContent: z.boolean().optional(),
});

router.patch('/me', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const body = parseWith(updateSchema, req.body);
    const store = await getStore();
    await store.updateUserPreferences(user.id, { locale: body.locale, storeContent: body.storeContent });
    if (body.name && body.name !== user.name) {
      await store.updateUserName(user.id, body.name);
    }
    const updated = await store.findUserById(user.id);
    res.json({ user: publicUser(updated ?? user) });
  } catch (err) {
    next(err);
  }
});

router.delete('/me', async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const store = await getStore();
    if (req.sessionToken) await revokeSession(req.sessionToken);
    await store.deleteUser(user.id);
    clearSessionCookie(res);
    res.json({ ok: true, message: 'Account and stored scans deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
