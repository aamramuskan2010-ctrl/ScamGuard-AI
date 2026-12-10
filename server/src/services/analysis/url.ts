import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';
import { config } from '../../config.js';
import { BRANDS, SUSPICIOUS_TLDS, SHORTENER_HOSTS, isOfficialDomain } from './brands.js';
import type { UrlCheck, UrlReport } from '../../types.js';

const MULTI_SUFFIX = new Set([
  'co.in', 'net.in', 'org.in', 'gov.in', 'ac.in', 'edu.in', 'res.in', 'firm.in', 'gen.in', 'ind.in',
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'com.au', 'net.au', 'org.au', 'co.jp', 'co.nz', 'com.br',
  'com.sg', 'com.my', 'co.za', 'com.ae', 'com.sa', 'co.ke', 'com.pk', 'com.bd', 'com.np',
]);

const PRIVATE_HOST_SUFFIXES = ['.local', '.internal', '.localhost', '.home', '.lan', '.test', '.invalid', '.example'];

const SENSITIVE_PATH = /(login|signin|sign-in|verify|verification|kyc|secure|update|account|password|otp|bank|payment|refund|claim|reward|offer|gift|wallet|reset)/i;

export function isPrivateAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a = 0, b = 0] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fe80') || lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('::ffff:')) return isPrivateAddress(lower.replace('::ffff:', ''));
    return false;
  }
  return true;
}

export function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h === 'metadata.google.internal') return true;
  if (PRIVATE_HOST_SUFFIXES.some((s) => h.endsWith(s))) return true;
  if (net.isIP(h)) return isPrivateAddress(h);
  return false;
}

export function registrableDomain(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (net.isIP(host)) return host;
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  const lastTwo = parts.slice(-2).join('.');
  if (MULTI_SUFFIX.has(lastTwo)) return parts.slice(-3).join('.');
  return lastTwo;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min((cur[j - 1] ?? 0) + 1, (prev[j] ?? 0) + 1, (prev[j - 1] ?? 0) + cost);
    }
    prev = cur;
  }
  return prev[b.length] ?? Math.max(a.length, b.length);
}

function skeleton(s: string): string {
  return s
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
    .replace(/[^a-z]/g, '');
}

function hasBrandToken(host: string, brandId: string, aliases: string[]): boolean {
  const tokens = host.split('.').flatMap((label) => label.split('-'));
  const candidates = [brandId, ...aliases.map((a) => a.replace(/\s+/g, ''))].filter((c) => c.length >= 3);
  for (const token of tokens) {
    const clean = token.replace(/[^a-z0-9]/g, '');
    if (!clean) continue;
    for (const c of candidates) {
      if (clean === c) return true;
      if (c.length >= 4 && (clean.startsWith(c) || clean.endsWith(c))) return true;
    }
  }
  return false;
}

export async function inspectUrl(raw: string, opts?: { skipNetwork?: boolean }): Promise<UrlReport> {
  const checks: UrlCheck[] = [];
  const input = raw.trim();
  const base: UrlReport = {
    input,
    normalizedUrl: null,
    valid: false,
    scheme: null,
    hostname: null,
    registrableDomain: null,
    ipLiteral: false,
    punycode: false,
    nonAsciiHost: false,
    suspiciousTld: false,
    subdomainCount: 0,
    checks,
    dns: { status: 'skipped', addresses: [], privateAddressBlocked: false, note: 'No lookup performed.' },
    tls: { status: 'skipped', note: 'TLS inspection is disabled by server policy.' },
    intel: [],
  };

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    checks.push({ id: 'invalid_url', label: 'Unparseable URL', detail: 'The input is not a valid URL.', severity: 'high', weight: 0 });
    return base;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    checks.push({
      id: 'blocked_scheme',
      label: 'Non-web scheme blocked',
      detail: `The scheme "${url.protocol}" is not inspected. Only http and https URLs are analysed.`,
      severity: 'high',
      weight: 0,
    });
    return base;
  }

  const hostname = url.hostname.toLowerCase();
  const regDomain = registrableDomain(hostname);
  const isIp = net.isIP(hostname.replace(/^\[|\]$/g, ''));
  const hostParts = hostname.split('.');
  const subdomainCount = Math.max(0, hostParts.length - regDomain.split('.').length);
  const tld = hostParts[hostParts.length - 1] ?? '';

  const report: UrlReport = {
    ...base,
    valid: true,
    normalizedUrl: url.toString(),
    scheme: url.protocol.replace(':', ''),
    hostname,
    registrableDomain: regDomain,
    ipLiteral: Boolean(isIp),
    punycode: hostname.includes('xn--'),
    nonAsciiHost: /[^\x00-\x7F]/.test(url.hostname),
    suspiciousTld: SUSPICIOUS_TLDS.has(tld),
    subdomainCount,
  };

  if (isBlockedHost(hostname)) {
    checks.push({
      id: 'blocked_private_host',
      label: 'Private or local address blocked',
      detail: 'ScamGuard refuses to inspect localhost, private-network and internal hostnames to prevent server-side request forgery.',
      severity: 'medium',
      weight: 0,
    });
    report.valid = false;
    report.checks = checks;
    return report;
  }

  if (url.username || url.password) {
    checks.push({
      id: 'url_credentials',
      label: 'Credentials embedded in URL',
      detail: 'The URL contains a username or password before the hostname, a technique used to disguise the real destination.',
      severity: 'high',
      weight: 4,
    });
  }

  if (input.split('?')[0]?.includes('@') && !url.username) {
    checks.push({
      id: 'at_symbol',
      label: 'Misleading "@" in URL',
      detail: 'Some browsers ignore the part before "@", so the visible address can differ from the real host.',
      severity: 'high',
      weight: 4,
    });
  }

  if (isIp) {
    checks.push({
      id: 'ip_literal',
      label: 'Raw IP address instead of a domain',
      detail: 'Legitimate public services rarely share links that use a bare IP address.',
      severity: 'high',
      weight: 4,
    });
  }

  if (report.punycode) {
    checks.push({
      id: 'punycode',
      label: 'Punycode (internationalised) hostname',
      detail: 'The hostname uses encoded international characters. This is sometimes legitimate, but it is also used to imitate Latin-script brands.',
      severity: 'medium',
      weight: 3,
    });
  }

  const officialBrand = BRANDS.find((b) => isOfficialDomain(b, hostname));
  const brandHits = BRANDS.filter((b) => hasBrandToken(hostname, b.id, b.aliases));
  const sld = regDomain.split('.')[0] ?? '';

  if (!officialBrand && brandHits.length > 0) {
    const names = brandHits.map((b) => b.label).slice(0, 3);
    checks.push({
      id: 'brand_not_official',
      label: 'Brand name outside its official domain',
      detail: `The hostname mentions ${names.join(', ')} but is not one of the brand's known official domains.`,
      severity: 'high',
      weight: 4,
    });
  }

  if (!officialBrand) {
    for (const brand of BRANDS) {
      const targets = [brand.id, ...brand.aliases.map((a) => a.replace(/\s+/g, ''))].filter((t) => t.length >= 4);
      const candidate = skeleton(sld);
      for (const target of targets) {
        const t = skeleton(target);
        if (candidate.length >= 4 && t.length >= 4 && candidate !== t && levenshtein(candidate, t) <= (t.length <= 6 ? 1 : 2)) {
          checks.push({
            id: 'lookalike_domain',
            label: 'Lookalike domain spelling',
            detail: `The domain "${regDomain}" is visually or typographically close to "${brand.label}" (${brand.domains[0]}).`,
            severity: 'high',
            weight: 5,
          });
          break;
        }
      }
      if (checks.some((c) => c.id === 'lookalike_domain')) break;
    }
  }

  if (report.suspiciousTld) {
    checks.push({
      id: 'suspicious_tld',
      label: 'High-abuse top-level domain',
      detail: `".${tld}" is frequently abused for low-cost phishing campaigns. This alone is weak evidence; many legitimate sites also use it.`,
      severity: 'medium',
      weight: 2,
    });
  }

  if (subdomainCount >= 3) {
    checks.push({
      id: 'many_subdomains',
      label: 'Excessive subdomains',
      detail: `${subdomainCount} subdomain levels can push the real domain out of view on small screens.`,
      severity: 'medium',
      weight: 2,
    });
  }

  const hyphens = (hostname.match(/-/g) ?? []).length;
  if (hyphens >= 3) {
    checks.push({
      id: 'many_hyphens',
      label: 'Heavily hyphenated hostname',
      detail: `The hostname contains ${hyphens} hyphens, common in throwaway phishing domains.`,
      severity: 'low',
      weight: 1,
    });
  }

  if (hostname.length > 40) {
    checks.push({
      id: 'long_host',
      label: 'Unusually long hostname',
      detail: 'Long hostnames are used to bury the real domain or imitate a full support address.',
      severity: 'low',
      weight: 1,
    });
  }

  if (url.port && url.port !== '80' && url.port !== '443') {
    checks.push({
      id: 'unusual_port',
      label: 'Non-standard network port',
      detail: `The link uses port ${url.port}, which is typical of ad-hoc scam infrastructure.`,
      severity: 'medium',
      weight: 3,
    });
  }

  if (/%[0-9a-f]{2}/i.test(url.pathname + url.search)) {
    checks.push({
      id: 'encoded_chars',
      label: 'Encoded characters in the path',
      detail: 'Percent-encoding can hide the real page or parameters from a quick visual check.',
      severity: 'low',
      weight: 2,
    });
  }

  const shortener = SHORTENER_HOSTS.has(hostname.replace(/^www\./, '')) || hostname.endsWith('.bit.ly');
  if (shortener) {
    checks.push({
      id: 'shortener',
      label: 'Link shortener',
      detail: 'The destination is hidden until the short link is resolved. ScamGuard does not open it automatically.',
      severity: 'medium',
      weight: 2,
    });
  }

  const redirectKeys = [...url.searchParams.keys()].filter((k) =>
    /^(url|u|redirect|redirect_uri|redirect_url|next|target|dest|destination|return|continue|r)$/i.test(k),
  );
  if (redirectKeys.length > 0) {
    checks.push({
      id: 'redirect_param',
      label: 'Open-redirect style parameter',
      detail: `Query parameter "${redirectKeys[0]}" points to another destination, which can disguise the final page.`,
      severity: 'medium',
      weight: 2,
    });
  }

  if (url.searchParams.size > 8) {
    checks.push({
      id: 'many_params',
      label: 'Many query parameters',
      detail: 'Tracking-heavy or padded URLs are harder to read and are common in bulk phishing.',
      severity: 'low',
      weight: 1,
    });
  }

  if (SENSITIVE_PATH.test(url.pathname)) {
    const sensitive = /(login|verify|kyc|secure|password|otp|bank|refund|claim|reward|gift|wallet)/i.exec(url.pathname)?.[0];
    checks.push({
      id: 'sensitive_path',
      label: 'Credential-collection style path',
      detail: `The path contains "${sensitive}", typical of fake login, KYC or refund pages.`,
      severity: 'medium',
      weight: 2,
    });
  }

  if (url.protocol === 'http:') {
    checks.push({
      id: 'no_tls',
      label: 'No HTTPS encryption',
      detail: 'The link uses unencrypted HTTP, so anything entered on the page can be intercepted. HTTPS alone does not prove a site is trustworthy.',
      severity: 'medium',
      weight: 2,
    });
  }

  if (officialBrand) {
    checks.push({
      id: 'official_domain',
      label: 'Recognised official domain',
      detail: `The hostname belongs to a known official domain for ${officialBrand.label}. Always confirm through the app as well.`,
      severity: 'info',
      weight: 0,
    });
  }

  if (subdomainCount >= 1 && brandHits.length > 0 && !officialBrand) {
    checks.push({
      id: 'brand_subdomain',
      label: 'Brand name used in subdomain',
      detail: 'The trusted name appears in a subdomain while the actual registered domain belongs to someone else.',
      severity: 'high',
      weight: 4,
    });
  }

  report.checks = checks;

  if (!opts?.skipNetwork && config.urlInspection.dnsLookup) {
    report.dns = await resolvePublic(hostname);
  } else {
    report.dns = { status: 'skipped', addresses: [], privateAddressBlocked: false, note: 'DNS lookup disabled by server policy.' };
  }

  if (
    config.urlInspection.tlsInspection &&
    report.dns.status === 'resolved' &&
    report.dns.addresses.some((a) => !isPrivateAddress(a))
  ) {
    report.tls = await inspectTls(hostname);
  }

  return report;
}

async function resolvePublic(hostname: string): Promise<UrlReport['dns']> {
  const timeout = new Promise<never>((_, reject) => {
    const t = setTimeout(() => reject(new Error('DNS timeout')), 4000);
    t.unref?.();
  });
  try {
    const lookup = (async () => {
      const [v4, v6] = await Promise.allSettled([dns.resolve4(hostname), dns.resolve6(hostname)]);
      const addresses: string[] = [];
      if (v4.status === 'fulfilled') addresses.push(...v4.value);
      if (v6.status === 'fulfilled') addresses.push(...v6.value);
      return addresses;
    })();
    const addresses = await Promise.race([lookup, timeout]);
    if (addresses.length === 0) {
      return { status: 'not_found', addresses: [], privateAddressBlocked: false, note: 'The domain did not return a public DNS record at analysis time.' };
    }
    const blocked = addresses.some((a) => isPrivateAddress(a));
    return {
      status: 'resolved',
      addresses,
      privateAddressBlocked: blocked,
      note: blocked
        ? 'The hostname resolved to a private address and was not contacted.'
        : 'The hostname resolved to a public address. No page content was fetched.',
    };
  } catch {
    return { status: 'error', addresses: [], privateAddressBlocked: false, note: 'DNS lookup failed or timed out.' };
  }
}

async function inspectTls(hostname: string): Promise<UrlReport['tls']> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: UrlReport['tls']) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(value);
    };
    const socket = tls.connect(
      { host: hostname, port: 443, servername: hostname, rejectUnauthorized: false, timeout: 5000 },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const validTo = cert?.valid_to ? new Date(cert.valid_to) : null;
          const daysRemaining = validTo ? Math.ceil((validTo.getTime() - Date.now()) / 86400000) : undefined;
          const issuer = (cert?.issuer?.O as string | undefined) ?? (cert?.issuer?.CN as string | undefined);
          finish({
            status: socket.authorized ? 'valid' : 'invalid',
            issuer,
            validTo: validTo?.toISOString(),
            daysRemaining,
            note: socket.authorized
              ? 'A TLS certificate was presented and validated against the system trust store. A certificate does not prove the site is honest.'
              : `TLS certificate validation failed: ${socket.authorizationError ?? 'unknown reason'}.`,
          });
        } catch {
          finish({ status: 'error', note: 'TLS certificate could not be read.' });
        }
      },
    );
    socket.setTimeout(5000, () => finish({ status: 'error', note: 'TLS inspection timed out.' }));
    socket.on('error', () => finish({ status: 'error', note: 'TLS connection failed.' }));
  });
}

/** Transparent logistic mapping of URL check weights to 0-100. */
export function urlRiskScore(report: UrlReport): number {
  if (!report.valid) return 0;
  const weight = report.checks.reduce((sum, c) => sum + c.weight, 0);
  if (weight === 0) return 4;
  const raw = 100 / (1 + Math.exp(-(weight - 6) / 2.5));
  return Math.round(Math.min(100, Math.max(3, raw)));
}
