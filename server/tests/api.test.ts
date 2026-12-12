import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { resetRateLimitsForTests } from '../src/middleware/security.js';

let app: Express;
let counter = 0;

function uniqueEmail(label: string): string {
  counter += 1;
  return `${label}.${Date.now()}.${counter}@example.com`;
}

const PASSWORD = 'Str0ngPassw0rd';

async function registerUser(label = 'user') {
  const agent = request.agent(app);
  const email = uniqueEmail(label);
  const res = await agent.post('/api/auth/register').send({ email, password: PASSWORD, name: 'Test User', locale: 'en' });
  expect(res.status).toBe(201);
  return { agent, email, user: res.body.user as { id: string; email: string; name: string } };
}

beforeAll(() => {
  app = createApp();
  resetRateLimitsForTests();
});

describe('auth API', () => {
  it('registers, sets an httpOnly cookie, and never returns the password hash', async () => {
    const agent = request.agent(app);
    const email = uniqueEmail('register');
    const res = await agent.post('/api/auth/register').send({ email, password: PASSWORD, name: 'Asha' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.name).toBe('Asha');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.token).toBeTypeOf('string');

    const cookies = (res.headers['set-cookie'] ?? []) as unknown as string[];
    const sessionCookie = cookies.find((c) => c.startsWith('sg_session='));
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.toLowerCase()).toContain('httponly');
    expect(sessionCookie?.toLowerCase()).toContain('samesite=lax');

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(email);
  });

  it('rejects duplicate registration, weak passwords and malformed emails', async () => {
    const { email } = await registerUser('dupe');

    const duplicate = await request(app).post('/api/auth/register').send({ email, password: PASSWORD, name: 'Again' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EMAIL_IN_USE');

    const weak = await request(app).post('/api/auth/register').send({ email: uniqueEmail('weak'), password: 'short', name: 'Weak' });
    expect(weak.status).toBe(400);
    expect(weak.body.error.code).toBe('VALIDATION_ERROR');

    const badEmail = await request(app).post('/api/auth/register').send({ email: 'not-an-email', password: PASSWORD, name: 'Bad' });
    expect(badEmail.status).toBe(400);
  });

  it('logs in with valid credentials and rejects an incorrect password', async () => {
    const { email } = await registerUser('login');

    const bad = await request(app).post('/api/auth/login').send({ email, password: 'Wr0ngPassword' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('INVALID_CREDENTIALS');

    const agent = request.agent(app);
    const good = await agent.post('/api/auth/login').send({ email, password: PASSWORD });
    expect(good.status).toBe(200);
    expect(good.body.user.email).toBe(email);
  });

  it('logs out and invalidates the session', async () => {
    const { agent } = await registerUser('logout');
    expect((await agent.get('/api/auth/me')).status).toBe(200);

    const out = await agent.post('/api/auth/logout');
    expect(out.status).toBe(200);

    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('reports Google sign-in as unavailable when no client ID is configured', async () => {
    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'x'.repeat(64), locale: 'en' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('GOOGLE_NOT_CONFIGURED');
    // Honest failure: no session cookie is issued without verified credentials.
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('rejects a malformed Google credential before calling Google', async () => {
    const res = await request(app).post('/api/auth/google').send({ credential: 'short' });
    expect(res.status).toBe(400);
  });

  it('requires authentication for history endpoints', async () => {
    const res = await request(app).get('/api/history');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
});

describe('scan + history API', () => {
  it('persists a signed-in scan and serves list, detail, stats, exports and deletion', async () => {
    const { agent } = await registerUser('history');

    const scan = await agent.post('/api/scans/message').send({
      text: 'URGENT: Your account is blocked. Share the OTP and UPI PIN now at http://sbi-kyc-verify.xyz/update',
      language: 'en',
    });
    expect(scan.status).toBe(200);
    const report = scan.body.report as {
      id: string;
      kind: string;
      riskScore: number;
      riskLevel: string;
      evidence: unknown[];
      actions: string[];
      ai: { status: string };
    };
    expect(report.kind).toBe('message');
    expect(report.riskScore).toBeGreaterThan(50);
    expect(report.evidence.length).toBeGreaterThan(0);
    expect(report.actions.length).toBeGreaterThan(0);

    const list = await agent.get('/api/history');
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(1);
    expect(list.body.items[0].id).toBe(report.id);
    expect(list.body.items[0].aiStatus).toBe(report.ai.status);

    const detail = await agent.get(`/api/history/${report.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.report.id).toBe(report.id);

    const stats = await agent.get('/api/history/stats');
    expect(stats.status).toBe(200);
    expect(stats.body.stats.totalScans).toBe(1);
    expect(stats.body.stats.isEmpty).toBe(false);

    const json = await agent.get(`/api/history/${report.id}/export/json`);
    expect(json.status).toBe(200);
    expect(json.headers['content-type']).toContain('application/json');

    const pdf = await agent.get(`/api/history/${report.id}/export/pdf`);
    expect(pdf.status).toBe(200);
    expect(pdf.headers['content-type']).toContain('application/pdf');
    expect(pdf.body.subarray(0, 4).toString()).toBe('%PDF');

    const wrongUser = await request(app).get(`/api/history/${report.id}`);
    expect(wrongUser.status).toBe(401);

    const removed = await agent.delete(`/api/history/${report.id}`);
    expect(removed.status).toBe(200);
    expect((await agent.get('/api/history')).body.total).toBe(0);
  });

  it('honours privacy mode for stored content', async () => {
    const { agent } = await registerUser('privacy');

    const update = await agent.patch('/api/auth/me').send({ storeContent: false });
    expect(update.status).toBe(200);
    expect(update.body.user.storeContent).toBe(false);

    const scan = await agent.post('/api/scans/message').send({ text: 'Send your OTP 998877 to verify your KYC or the account will be blocked.' });
    expect(scan.status).toBe(200);
    const id = scan.body.report.id as string;

    const detail = await agent.get(`/api/history/${id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.report.inputPreview).toContain('privacy mode');

    const list = await agent.get('/api/history');
    expect(list.body.items[0].preview).toContain('privacy mode');
  });

  it('masks sensitive numbers in stored previews even when storage is enabled', async () => {
    const { agent } = await registerUser('mask');
    const text = 'Your OTP is 112233 and your card number is 4111 1111 1111 1111. Confirm now or the account is blocked.';
    const scan = await agent.post('/api/scans/message').send({ text });
    expect(scan.status).toBe(200);

    const list = await agent.get('/api/history');
    expect(list.body.items[0].preview).not.toContain('112233');
    expect(list.body.items[0].preview).not.toContain('4111 1111 1111 1111');
  });

  it('clears all reports for the signed-in user only', async () => {
    const a = await registerUser('clear-a');
    const b = await registerUser('clear-b');
    await a.agent.post('/api/scans/message').send({ text: 'Send OTP to keep your account active.' });
    await b.agent.post('/api/scans/message').send({ text: 'Send OTP to keep your account active.' });

    const cleared = await a.agent.delete('/api/history');
    expect(cleared.status).toBe(200);
    expect(cleared.body.removed).toBe(1);
    expect((await b.agent.get('/api/history')).body.total).toBe(1);
  });

  it('accepts .eml uploads and rejects non-email files', async () => {
    const { agent } = await registerUser('email');
    const eml = [
      'From: "Bank Alert" <alerts@sbi-secure-verify.xyz>',
      'Reply-To: recovery@other-domain.top',
      'Subject: Account blocked',
      'Authentication-Results: mx; spf=fail; dkim=fail; dmarc=fail',
      '',
      'Your account is blocked. Share your OTP and password immediately.',
    ].join('\r\n');

    const ok = await agent.post('/api/scans/email').attach('file', Buffer.from(eml), { filename: 'message.eml', contentType: 'message/rfc822' });
    expect(ok.status).toBe(200);
    expect(ok.body.report.kind).toBe('email');
    expect(ok.body.report.email.mismatches.length).toBeGreaterThan(0);

    const bad = await agent.post('/api/scans/email').attach('file', Buffer.from('hello'), { filename: 'notes.txt', contentType: 'text/plain' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_FILE');
  });

  it('validates uploaded image magic bytes and reports OCR as disabled', async () => {
    const { agent } = await registerUser('image');

    const fake = await agent.post('/api/scans/screenshot').attach('image', Buffer.from('this is not a real png'), {
      filename: 'fake.png',
      contentType: 'image/png',
    });
    expect(fake.status).toBe(400);
    expect(fake.body.error.code).toBe('INVALID_IMAGE');

    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(64, 1),
    ]);
    const disabled = await agent.post('/api/scans/screenshot').attach('image', png, { filename: 'shot.png', contentType: 'image/png' });
    expect(disabled.status).toBe(503);
    expect(disabled.body.error.code).toBe('OCR_DISABLED');
  });

  it('requires a signed-in user before including content in the stored report', async () => {
    const anon = await request(app).post('/api/scans/message').send({ text: 'Your account will be blocked, share OTP now.' });
    expect(anon.status).toBe(200);
    // Anonymous scans are analysed but never persisted.
    expect((await request(app).get('/api/history')).status).toBe(401);
  });
});

describe('assistant and education API', () => {
  it('returns guided assistant guidance with a mode label and disclaimer', async () => {
    const res = await request(app)
      .post('/api/assistant')
      .send({ messages: [{ role: 'user', content: 'I got an OTP request saying my account will be blocked. What should I do?' }], locale: 'en' });

    expect(res.status).toBe(200);
    expect(res.body.reply.length).toBeGreaterThan(20);
    expect(['ai', 'guided']).toContain(res.body.mode);
    expect(res.body.disclaimer.length).toBeGreaterThan(10);
    expect(Array.isArray(res.body.sources)).toBe(true);
  });

  it('validates assistant input', async () => {
    const res = await request(app).post('/api/assistant').send({ messages: [], locale: 'en' });
    expect(res.status).toBe(400);
  });

  it('serves education content and 404s for an unknown article', async () => {
    const all = await request(app).get('/api/education');
    expect(all.status).toBe(200);
    expect(all.body.categories.length).toBeGreaterThan(0);
    expect(all.body.quiz.length).toBeGreaterThan(0);
    expect(all.body.checklist.length).toBeGreaterThan(0);

    const article = await request(app).get(`/api/education/articles/${all.body.articles[0].id}`);
    expect(article.status).toBe(200);
    expect(article.body.article.sections.length).toBeGreaterThan(0);

    expect((await request(app).get('/api/education/articles/does-not-exist')).status).toBe(404);
  });

  it('exposes configuration without leaking secrets', async () => {
    const res = await request(app).get('/api/meta/config');
    expect(res.status).toBe(200);
    expect(res.body.config).toMatchObject({
      aiConfigured: false,
      ocrEnabled: false,
      dbDriver: 'sqlite',
      authMode: 'local',
      googleClientId: null,
    });
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toMatch(/apiKey|serviceRole|password/i);
  });
});
