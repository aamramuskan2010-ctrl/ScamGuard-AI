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
