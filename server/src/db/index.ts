import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';
import { config } from '../config.js';
import type { RiskLevel, ScanKind, StatsResponse, ScanListItem, Paginated } from '../types.js';

// `node:sqlite` is new enough that bundler/test transforms may not recognise it.
// Loading it through Node's own resolver keeps it a real built-in in every environment.
const nodeRequire = createRequire(import.meta.url);
const { DatabaseSync } = nodeRequire('node:sqlite') as typeof import('node:sqlite');

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  locale: string;
  storeContent: boolean;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

export interface ScanRecord {
  id: string;
  userId: string | null;
  kind: ScanKind;
  inputHash: string;
  inputPreview: string;
  riskScore: number;
  riskLevel: RiskLevel;
  verdict: string;
  language: string;
  aiStatus: string;
  techniques: { name: string }[];
  report: unknown;
  createdAt: string;
}

export interface ListOptions {
  q?: string;
  kind?: ScanKind;
  risk?: RiskLevel;
  page: number;
  pageSize: number;
}

export interface Store {
  readonly driver: 'sqlite' | 'supabase';
  init(): Promise<void>;
  createUser(u: UserRecord): Promise<void>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  updateUserPreferences(id: string, prefs: { locale?: string; storeContent?: boolean }): Promise<void>;
  updateUserName(id: string, name: string): Promise<void>;
  deleteUser(id: string): Promise<void>;
  createSession(s: SessionRecord): Promise<void>;
  findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteExpiredSessions(nowIso: string): Promise<void>;
  insertScan(s: ScanRecord): Promise<void>;
  listScans(userId: string, opts: ListOptions): Promise<Paginated<ScanListItem>>;
  getScan(id: string, userId: string | null): Promise<ScanRecord | null>;
  deleteScan(id: string, userId: string): Promise<boolean>;
  deleteAllScans(userId: string): Promise<number>;
  stats(userId: string): Promise<StatsResponse>;
  countSince(userId: string, sinceIso: string): Promise<number>;
}

function rowToUser(row: Record<string, unknown>): UserRecord {
  return {
    id: String(row.id),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    name: String(row.name),
    locale: String(row.locale ?? 'en'),
    storeContent: Boolean(row.store_content ?? 1),
    createdAt: String(row.created_at),
  };
}

function emptyStats(): StatsResponse {
  return {
    totalScans: 0,
    threats: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    averageScore: 0,
    last7Days: [],
    byKind: [],
    topTechniques: [],
    isEmpty: true,
  };
}

class SqliteStore implements Store {
  readonly driver = 'sqlite' as const;
  private db!: DatabaseSyncType;

  async init(): Promise<void> {
    fs.mkdirSync(config.dataDir, { recursive: true });
    const file = path.join(config.dataDir, 'scamguard.db');
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        locale TEXT NOT NULL DEFAULT 'en',
        store_content INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT UNIQUE NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
      CREATE TABLE IF NOT EXISTS scans (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        input_hash TEXT NOT NULL,
        input_preview TEXT NOT NULL DEFAULT '',
        risk_score INTEGER NOT NULL,
        risk_level TEXT NOT NULL,
        verdict TEXT NOT NULL,
        language TEXT NOT NULL,
        ai_status TEXT NOT NULL,
        techniques_json TEXT NOT NULL DEFAULT '[]',
        report_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_scans_user_created ON scans(user_id, created_at DESC);
    `);
  }

  async createUser(u: UserRecord): Promise<void> {
    this.db
      .prepare(
        'INSERT INTO users (id,email,password_hash,name,locale,store_content,created_at) VALUES (?,?,?,?,?,?,?)',
      )
      .run(u.id, u.email, u.passwordHash, u.name, u.locale, u.storeContent ? 1 : 0, u.createdAt);
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    return row ? rowToUser(row as Record<string, unknown>) : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    return row ? rowToUser(row as Record<string, unknown>) : null;
  }

  async updateUserPreferences(
    id: string,
    prefs: { locale?: string; storeContent?: boolean },
  ): Promise<void> {
    if (prefs.locale !== undefined) {
      this.db.prepare('UPDATE users SET locale = ? WHERE id = ?').run(prefs.locale, id);
    }
    if (prefs.storeContent !== undefined) {
      this.db.prepare('UPDATE users SET store_content = ? WHERE id = ?').run(prefs.storeContent ? 1 : 0, id);
    }
  }

  async updateUserName(id: string, name: string): Promise<void> {
    this.db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, id);
  }

  async deleteUser(id: string): Promise<void> {
    this.db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }

  async createSession(s: SessionRecord): Promise<void> {
    this.db
      .prepare('INSERT INTO sessions (id,user_id,token_hash,expires_at,created_at) VALUES (?,?,?,?,?)')
      .run(s.id, s.userId, s.tokenHash, s.expiresAt, s.createdAt);
  }

  async findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    const row = this.db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(tokenHash);
    if (!row) return null;
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      userId: String(r.user_id),
      tokenHash: String(r.token_hash),
      expiresAt: String(r.expires_at),
      createdAt: String(r.created_at),
    };
  }

  async deleteSession(tokenHash: string): Promise<void> {
    this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }

  async deleteExpiredSessions(nowIso: string): Promise<void> {
    this.db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(nowIso);
  }

  async insertScan(s: ScanRecord): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO scans (id,user_id,kind,input_hash,input_preview,risk_score,risk_level,verdict,language,ai_status,techniques_json,report_json,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        s.id,
        s.userId,
        s.kind,
        s.inputHash,
        s.inputPreview,
        s.riskScore,
        s.riskLevel,
        s.verdict,
        s.language,
        s.aiStatus,
        JSON.stringify(s.techniques),
        JSON.stringify(s.report),
        s.createdAt,
      );
  }

  async listScans(userId: string, opts: ListOptions): Promise<Paginated<ScanListItem>> {
    const where: string[] = ['user_id = ?'];
    const params: (string | number)[] = [userId];
    if (opts.kind) {
      where.push('kind = ?');
      params.push(opts.kind);
    }
    if (opts.risk) {
      where.push('risk_level = ?');
      params.push(opts.risk);
    }
    if (opts.q) {
      where.push('(verdict LIKE ? OR input_preview LIKE ?)');
      const like = `%${opts.q}%`;
      params.push(like, like);
    }
    const whereSql = where.join(' AND ');
    const totalRow = this.db.prepare(`SELECT COUNT(*) AS c FROM scans WHERE ${whereSql}`).get(...params) as
      | { c: number }
      | undefined;
    const total = Number(totalRow?.c ?? 0);
    const pageSize = Math.min(Math.max(opts.pageSize, 1), 100);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(opts.page, 1), pages);
    const offset = (page - 1) * pageSize;
    const rows = this.db
      .prepare(
        `SELECT id,kind,risk_score,risk_level,verdict,input_preview,language,ai_status,created_at
         FROM scans WHERE ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      )
      .all(...params, pageSize, offset) as unknown as Record<string, unknown>[];
    return {
      items: rows.map((r) => ({
        id: String(r.id),
        kind: String(r.kind) as ScanKind,
        riskScore: Number(r.risk_score),
        riskLevel: String(r.risk_level) as RiskLevel,
        verdict: String(r.verdict),
        preview: String(r.input_preview),
        language: String(r.language) as ScanListItem['language'],
        aiStatus: String(r.ai_status) as ScanListItem['aiStatus'],
        createdAt: String(r.created_at),
      })),
      total,
      page,
      pageSize,
      pages,
    };
  }

  async getScan(id: string, userId: string | null): Promise<ScanRecord | null> {
    const row = this.db.prepare('SELECT * FROM scans WHERE id = ?').get(id);
    if (!row) return null;
    const r = row as Record<string, unknown>;
    if (userId && r.user_id && r.user_id !== userId) return null;
    return {
      id: String(r.id),
      userId: r.user_id ? String(r.user_id) : null,
      kind: String(r.kind) as ScanKind,
      inputHash: String(r.input_hash),
      inputPreview: String(r.input_preview),
      riskScore: Number(r.risk_score),
      riskLevel: String(r.risk_level) as RiskLevel,
      verdict: String(r.verdict),
      language: String(r.language),
      aiStatus: String(r.ai_status),
      techniques: JSON.parse(String(r.techniques_json)) as { name: string }[],
      report: JSON.parse(String(r.report_json)),
      createdAt: String(r.created_at),
    };
  }

  async deleteScan(id: string, userId: string): Promise<boolean> {
    const result = this.db.prepare('DELETE FROM scans WHERE id = ? AND user_id = ?').run(id, userId);
    return Number(result.changes) > 0;
  }

  async deleteAllScans(userId: string): Promise<number> {
    const result = this.db.prepare('DELETE FROM scans WHERE user_id = ?').run(userId);
    return Number(result.changes);
  }

  async countSince(userId: string, sinceIso: string): Promise<number> {
    const row = this.db
      .prepare('SELECT COUNT(*) AS c FROM scans WHERE user_id = ? AND created_at >= ?')
      .get(userId, sinceIso) as { c: number } | undefined;
    return Number(row?.c ?? 0);
  }

  async stats(userId: string): Promise<StatsResponse> {
    const rows = this.db
      .prepare(
        'SELECT kind,risk_score,risk_level,created_at,techniques_json FROM scans WHERE user_id = ? ORDER BY created_at DESC LIMIT 5000',
      )
      .all(userId) as unknown as Record<string, unknown>[];
    const { aggregateStats } = await import('./aggregate.js');
    return aggregateStats(rows);
  }
}

let store: Store | null = null;

export async function getStore(): Promise<Store> {
  if (store) return store;
  if (config.dbDriver === 'supabase') {
    const { SupabaseStore } = await import('./supabase.js');
    store = new SupabaseStore();
  } else {
    store = new SqliteStore();
  }
  await store.init();
  return store;
}

export function resetStoreForTests(): void {
  store = null;
}
