import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { config } from '../config.js';
import { getStore, type UserRecord } from '../db/index.js';
import { HttpError } from '../lib/errors.js';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P }).toString('hex');
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, n, r, p, salt, hash] = stored.split('$');
    if (scheme !== 'scrypt' || !salt || !hash) return false;
    const derived = crypto.scryptSync(password, salt, hash.length / 2, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    const expected = Buffer.from(hash, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const store = await getStore();
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + config.auth.sessionTtlDays * 86400000);
  await store.createSession({
    id: crypto.randomUUID(),
    userId,
    tokenHash: hashToken(token),
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString(),
  });
  return { token, expiresAt };
}

export function readSessionToken(req: Request): { token: string; fromCookie: boolean } | null {
  const auth = req.headers.authorization;
  if (auth && auth.toLowerCase().startsWith('bearer ')) {
    const token = auth.slice(7).trim();
    if (token.length >= 20) return { token, fromCookie: false };
  }
  const cookie = req.cookies?.[config.auth.cookieName];
  if (typeof cookie === 'string' && cookie.length >= 20) return { token: cookie, fromCookie: true };
  return null;
}

export function setSessionCookie(res: Response, token: string, expiresAt: Date): void {
  res.cookie(config.auth.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.auth.secureCookies,
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(config.auth.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.auth.secureCookies,
    path: '/',
  });
}

/** Attaches req.user when a valid, unexpired session exists. Never throws. */
export async function attachUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const found = readSessionToken(req);
    if (!found) return next();
    const store = await getStore();
    const session = await store.findSessionByTokenHash(hashToken(found.token));
    if (!session) return next();
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      await store.deleteSession(session.tokenHash);
      return next();
    }
    const user = await store.findUserById(session.userId);
    if (user) {
      req.user = user;
      req.sessionToken = found.token;
      req.authSource = found.fromCookie ? 'cookie' : 'bearer';
    }
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req: Request): UserRecord {
  if (!req.user) {
    throw new HttpError(401, 'AUTH_REQUIRED', 'Please sign in to access this feature.');
  }
  return req.user;
}

export function publicUser(user: UserRecord) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    locale: user.locale,
    storeContent: user.storeContent,
    createdAt: user.createdAt,
  };
}

export async function revokeSession(token: string): Promise<void> {
  const store = await getStore();
  await store.deleteSession(hashToken(token));
}
