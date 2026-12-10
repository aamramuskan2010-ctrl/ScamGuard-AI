import { config } from '../../config.js';
import type { IntelFinding } from '../../types.js';

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  timer.unref?.();
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const SB_THREATS = ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'];

/**
 * Queries threat-intelligence databases. These calls never fetch or execute
 * the inspected URL itself; they only ask third-party databases about it.
 */
export async function checkThreatIntel(url: string): Promise<IntelFinding[]> {
  const checkedAt = new Date().toISOString();
  const tasks: Promise<IntelFinding>[] = [safeBrowsing(url, checkedAt), urlhaus(url, checkedAt)];
  const results = await Promise.allSettled(tasks);
  return results.map((r) =>
    r.status === 'fulfilled'
      ? r.value
      : { provider: 'urlhaus', status: 'error', detail: 'Threat-intelligence lookup crashed unexpectedly.', checkedAt },
  );
}

async function safeBrowsing(url: string, checkedAt: string): Promise<IntelFinding> {
  const key = config.intel.safeBrowsingKey;
  if (!key) {
    return {
      provider: 'google-safe-browsing',
      status: 'unavailable',
      detail: 'Google Safe Browsing key is not configured on this server; this URL was not checked against its blocklist.',
      checkedAt,
    };
  }
  const body = {
    client: { clientId: 'scamguard-ai', clientVersion: '1.0.0' },
    threatInfo: {
      threatTypes: SB_THREATS,
      platformTypes: ['ANY_PLATFORM'],
      threatEntryTypes: ['URL'],
      threatEntries: [{ url }],
    },
  };
  try {
    const res = await fetchWithTimeout(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`,
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
      config.intel.timeoutMs,
    );
    if (!res.ok) {
      return {
        provider: 'google-safe-browsing',
        status: 'error',
        detail: `Safe Browsing returned HTTP ${res.status}. No conclusion can be drawn.`,
        checkedAt,
      };
    }
    const data = (await res.json()) as { matches?: { threatType?: string }[] };
    const matches = data.matches ?? [];
    if (matches.length > 0) {
      return {
        provider: 'google-safe-browsing',
        status: 'match',
        detail: 'Google Safe Browsing lists this URL as unsafe.',
        threatTypes: [...new Set(matches.map((m) => m.threatType ?? 'UNKNOWN'))],
        checkedAt,
      };
    }
    return {
      provider: 'google-safe-browsing',
      status: 'clean',
      detail: 'Google Safe Browsing returned no match. This does not prove the site is safe.',
      checkedAt,
    };
  } catch {
    return {
      provider: 'google-safe-browsing',
      status: 'error',
      detail: 'Safe Browsing lookup timed out or could not be reached.',
      checkedAt,
    };
  }
}

async function urlhaus(url: string, checkedAt: string): Promise<IntelFinding> {
  if (!config.intel.urlhausEnabled) {
    return { provider: 'urlhaus', status: 'unavailable', detail: 'URLhaus lookup is disabled by server configuration.', checkedAt };
  }
  if (!config.intel.urlhausAuthKey) {
    return {
      provider: 'urlhaus',
      status: 'unavailable',
      detail: 'URLhaus requires an abuse.ch Auth-Key. Set URLHAUS_AUTH_KEY on the server to enable this provider.',
      checkedAt,
    };
  }
  try {
    const res = await fetchWithTimeout(
      'https://urlhaus-api.abuse.ch/v1/url/',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'Auth-Key': config.intel.urlhausAuthKey,
        },
        body: new URLSearchParams({ url }).toString(),
      },
      config.intel.timeoutMs,
    );
    if (!res.ok) {
      return { provider: 'urlhaus', status: 'error', detail: `URLhaus returned HTTP ${res.status}. No conclusion can be drawn.`, checkedAt };
    }
    const data = (await res.json()) as {
      query_status?: string;
      threat?: string;
      tags?: string[];
      url_status?: string;
    };
    if (data.query_status === 'ok') {
      return {
        provider: 'urlhaus',
        status: 'match',
        detail: `URLhaus reports this URL as ${data.threat ?? 'malicious'}${data.url_status ? ` (${data.url_status})` : ''}.`,
        threatTypes: [data.threat ?? 'malware'].concat(data.tags ?? []).slice(0, 5),
        checkedAt,
      };
    }
    if (data.query_status === 'no_results') {
      return {
        provider: 'urlhaus',
        status: 'clean',
        detail: 'URLhaus has no record of this URL. Absence from the dataset is not evidence of safety.',
        checkedAt,
      };
    }
    return { provider: 'urlhaus', status: 'error', detail: `URLhaus returned an unexpected status: ${data.query_status ?? 'unknown'}.`, checkedAt };
  } catch {
    return { provider: 'urlhaus', status: 'error', detail: 'URLhaus lookup timed out or could not be reached.', checkedAt };
  }
}

export function intelMatched(findings: IntelFinding[]): boolean {
  return findings.some((f) => f.status === 'match');
}
