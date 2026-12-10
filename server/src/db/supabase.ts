import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config.js';
import type { RiskLevel, ScanKind, StatsResponse, ScanListItem, Paginated } from '../types.js';
import type { Store, UserRecord, SessionRecord, ScanRecord, ListOptions } from './index.js';

/**
 * Supabase (PostgreSQL) driver. Requires SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY plus the SQL migration in docs/DATABASE.md.
 * This driver is server-only; the service role key must never reach the client.
 */
export class SupabaseStore implements Store {
  readonly driver = 'supabase' as const;
  private sb: SupabaseClient;

  constructor() {
    if (!config.supabase.url || !config.supabase.serviceRoleKey) {
      throw new Error(
        'DB_DRIVER=supabase requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to be configured.',
      );
    }
    this.sb = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async init(): Promise<void> {
    // Schema is managed by the SQL migration in docs/DATABASE.md.
    const { error } = await this.sb.from('users').select('id', { head: true, count: 'exact' }).limit(1);
    if (error) throw new Error(`Supabase connection failed: ${error.message}`);
  }

  private fail(scope: string, error: { message: string } | null): void {
    if (error) throw new Error(`Supabase ${scope} failed: ${error.message}`);
  }

  async createUser(u: UserRecord): Promise<void> {
    const { error } = await this.sb.from('users').insert({
      id: u.id,
      email: u.email,
      password_hash: u.passwordHash,
      name: u.name,
      locale: u.locale,
      store_content: u.storeContent,
      created_at: u.createdAt,
    });
    this.fail('createUser', error);
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const { data, error } = await this.sb.from('users').select('*').eq('email', email.toLowerCase()).maybeSingle();
    this.fail('findUserByEmail', error);
    return data ? mapUser(data) : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const { data, error } = await this.sb.from('users').select('*').eq('id', id).maybeSingle();
    this.fail('findUserById', error);
    return data ? mapUser(data) : null;
  }

  async updateUserPreferences(
    id: string,
    prefs: { locale?: string; storeContent?: boolean },
  ): Promise<void> {
    const patch: Record<string, unknown> = {};
    if (prefs.locale !== undefined) patch.locale = prefs.locale;
    if (prefs.storeContent !== undefined) patch.store_content = prefs.storeContent;
    if (Object.keys(patch).length === 0) return;
    const { error } = await this.sb.from('users').update(patch).eq('id', id);
    this.fail('updateUserPreferences', error);
  }

  async updateUserName(id: string, name: string): Promise<void> {
    const { error } = await this.sb.from('users').update({ name }).eq('id', id);
    this.fail('updateUserName', error);
  }

  async deleteUser(id: string): Promise<void> {
    const { error } = await this.sb.from('users').delete().eq('id', id);
    this.fail('deleteUser', error);
  }

  async createSession(s: SessionRecord): Promise<void> {
    const { error } = await this.sb.from('sessions').insert({
      id: s.id,
      user_id: s.userId,
      token_hash: s.tokenHash,
      expires_at: s.expiresAt,
      created_at: s.createdAt,
    });
    this.fail('createSession', error);
  }

  async findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    const { data, error } = await this.sb.from('sessions').select('*').eq('token_hash', tokenHash).maybeSingle();
    this.fail('findSessionByTokenHash', error);
    if (!data) return null;
    return {
      id: String(data.id),
      userId: String(data.user_id),
      tokenHash: String(data.token_hash),
      expiresAt: String(data.expires_at),
      createdAt: String(data.created_at),
    };
  }

  async deleteSession(tokenHash: string): Promise<void> {
    const { error } = await this.sb.from('sessions').delete().eq('token_hash', tokenHash);
    this.fail('deleteSession', error);
  }

  async deleteExpiredSessions(nowIso: string): Promise<void> {
    const { error } = await this.sb.from('sessions').delete().lt('expires_at', nowIso);
    this.fail('deleteExpiredSessions', error);
  }

  async insertScan(s: ScanRecord): Promise<void> {
    const { error } = await this.sb.from('scans').insert({
      id: s.id,
      user_id: s.userId,
      kind: s.kind,
      input_hash: s.inputHash,
      input_preview: s.inputPreview,
      risk_score: s.riskScore,
      risk_level: s.riskLevel,
      verdict: s.verdict,
      language: s.language,
      ai_status: s.aiStatus,
      techniques_json: s.techniques,
      report_json: s.report,
      created_at: s.createdAt,
    });
    this.fail('insertScan', error);
  }

  async listScans(userId: string, opts: ListOptions): Promise<Paginated<ScanListItem>> {
    const from = (opts.page - 1) * opts.pageSize;
    let q = this.sb
      .from('scans')
      .select('id,kind,risk_score,risk_level,verdict,input_preview,language,ai_status,created_at', {
        count: 'exact',
      })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(from, from + opts.pageSize - 1);
    if (opts.kind) q = q.eq('kind', opts.kind);
    if (opts.risk) q = q.eq('risk_level', opts.risk);
    if (opts.q) q = q.or(`verdict.ilike.%${opts.q}%,input_preview.ilike.%${opts.q}%`);
    const { data, error, count } = await q;
    this.fail('listScans', error);
    const total = count ?? 0;
    const pageSize = opts.pageSize;
    return {
      items: (data ?? []).map((r) => ({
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
      page: opts.page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async getScan(id: string, userId: string | null): Promise<ScanRecord | null> {
    let q = this.sb.from('scans').select('*').eq('id', id);
    if (userId) q = q.eq('user_id', userId);
    const { data, error } = await q.maybeSingle();
    this.fail('getScan', error);
    if (!data) return null;
    return {
      id: String(data.id),
      userId: data.user_id ? String(data.user_id) : null,
      kind: String(data.kind) as ScanKind,
      inputHash: String(data.input_hash),
      inputPreview: String(data.input_preview),
      riskScore: Number(data.risk_score),
      riskLevel: String(data.risk_level) as RiskLevel,
      verdict: String(data.verdict),
      language: String(data.language),
      aiStatus: String(data.ai_status),
      techniques: Array.isArray(data.techniques_json) ? data.techniques_json : [],
      report: data.report_json,
      createdAt: String(data.created_at),
    };
  }

  async deleteScan(id: string, userId: string): Promise<boolean> {
    const { error, count } = await this.sb
      .from('scans')
      .delete({ count: 'exact' })
      .eq('id', id)
      .eq('user_id', userId);
    this.fail('deleteScan', error);
    return (count ?? 0) > 0;
  }

  async deleteAllScans(userId: string): Promise<number> {
    const { error, count } = await this.sb.from('scans').delete({ count: 'exact' }).eq('user_id', userId);
    this.fail('deleteAllScans', error);
    return count ?? 0;
  }

  async countSince(userId: string, sinceIso: string): Promise<number> {
    const { count, error } = await this.sb
      .from('scans')
      .select('id', { head: true, count: 'exact' })
      .eq('user_id', userId)
      .gte('created_at', sinceIso);
    this.fail('countSince', error);
    return count ?? 0;
  }

  async stats(userId: string): Promise<StatsResponse> {
    const { data, error } = await this.sb
      .from('scans')
      .select('kind,risk_score,risk_level,created_at,techniques_json')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5000);
    this.fail('stats', error);
    const rows = data ?? [];
    // Reuse the same aggregation logic shape as the SQLite driver.
    const { aggregateStats } = await import('./aggregate.js');
    return aggregateStats(rows);
  }
}

function mapUser(r: Record<string, unknown>): UserRecord {
  return {
    id: String(r.id),
    email: String(r.email),
    passwordHash: String(r.password_hash),
    name: String(r.name),
    locale: String(r.locale ?? 'en'),
    storeContent: Boolean(r.store_content ?? true),
    createdAt: String(r.created_at),
  };
}
