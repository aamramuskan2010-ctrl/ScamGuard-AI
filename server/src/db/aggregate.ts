import type { ScanKind, StatsResponse } from '../types.js';

interface StatRow {
  kind: unknown;
  risk_score: unknown;
  risk_level: unknown;
  created_at: unknown;
  techniques_json: unknown;
}

export function aggregateStats(rows: ReadonlyArray<StatRow | Record<string, unknown>>): StatsResponse {
  const out: StatsResponse = {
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
  if (rows.length === 0) return out;
  out.isEmpty = false;
  out.totalScans = rows.length;
  let sum = 0;
  const kindCount = new Map<string, number>();
  const techCount = new Map<string, number>();
  const dayCount = new Map<string, { scans: number; threats: number }>();
  const now = Date.now();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000).toISOString().slice(0, 10);
    dayCount.set(d, { scans: 0, threats: 0 });
  }
  for (const r of rows) {
    const level = String(r.risk_level);
    sum += Number(r.risk_score);
    kindCount.set(String(r.kind), (kindCount.get(String(r.kind)) ?? 0) + 1);
    if (level === 'critical') out.critical++;
    if (level === 'high') out.high++;
    if (level === 'medium') out.medium++;
    if (level === 'low') out.low++;
    if (level === 'high' || level === 'critical') out.threats++;
    const bucket = dayCount.get(String(r.created_at).slice(0, 10));
    if (bucket) {
      bucket.scans++;
      if (level === 'high' || level === 'critical') bucket.threats++;
    }
    const techniques = Array.isArray(r.techniques_json)
      ? (r.techniques_json as { name?: string }[])
      : safeParse(r.techniques_json);
    for (const t of techniques) {
      if (t?.name) techCount.set(t.name, (techCount.get(t.name) ?? 0) + 1);
    }
  }
  out.averageScore = Math.round(sum / rows.length);
  out.byKind = [...kindCount.entries()].map(([kind, count]) => ({ kind: kind as ScanKind, count }));
  out.topTechniques = [...techCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));
  out.last7Days = [...dayCount.entries()].map(([date, v]) => ({ date, ...v }));
  return out;
}

function safeParse(value: unknown): { name?: string }[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
