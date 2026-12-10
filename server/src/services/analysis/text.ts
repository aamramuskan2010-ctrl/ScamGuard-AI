export interface NormalizedText {
  original: string;
  normalized: string;
  truncated: boolean;
  removedInvisibleChars: number;
  homoglyphNormalized: boolean;
  urls: string[];
  emails: string[];
  phones: string[];
  amounts: string[];
  upiIds: string[];
  otpCodes: string[];
  cryptoAddresses: string[];
}

const HOMOGLYPHS: Record<string, string> = {
  // Cyrillic / Greek lookalikes commonly used to evade text filters.
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's',
  А: 'a', В: 'b', Е: 'e', К: 'k', М: 'm', Н: 'h', О: 'o', Р: 'p', С: 'c', Т: 't', Х: 'x',
  α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x',
};

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"'`\)\]}]+/gi;
const BARE_DOMAIN_RE =
  /\b[a-z0-9][a-z0-9-]{0,62}(?:\.[a-z0-9-]{2,30}){1,3}(?:\/[^\s<>"'`\)\]}]*)?/gi;
const TLDS = new Set([
  'com', 'in', 'net', 'org', 'co', 'io', 'xyz', 'top', 'club', 'info', 'site', 'online',
  'shop', 'app', 'link', 'live', 'icu', 'buzz', 'me', 'tv', 'cc', 'uk', 'us', 'ru', 'cn',
  'cf', 'ga', 'gq', 'ml', 'tk', 'work', 'click', 'rest', 'monster', 'biz', 'pro', 'store',
  'tech', 'space', 'website', 'fun', 'today', 'life', 'world', 'digital', 'su', 'ws',
]);
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){9,13}\d/g;
const AMOUNT_RE = /(?:₹|rs\.?|inr|\$)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:lakh|lac|crore|k|thousand|million))?/gi;
const UPI_RE = /\b[a-z0-9._-]{2,}@(?:ybl|okaxis|oksbi|okhdfcbank|paytm|apl|ibl|axisbank|upi|icici|hdfcbank)\b/gi;
const OTP_RE = /\b(?:otp|code|pin)\D{0,20}(\d{4,8})\b/gi;
const CRYPTO_RE = /\b(?:0x[a-fA-F0-9]{20,}|bc1[a-z0-9]{20,}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g;

export function normalizeText(input: string, maxChars: number): NormalizedText {
  const truncatedRaw = input.length > maxChars ? input.slice(0, maxChars) : input;
  let invisible = 0;
  const withoutInvisible = truncatedRaw.replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00AD]/g, () => {
    invisible++;
    return '';
  });
  const unified = withoutInvisible.normalize('NFKC').replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ');

  // Homoglyph normalization is used only for detection, never for display.
  let homoglyphNormalized = false;
  let detectionCopy = '';
  for (const ch of unified.toLowerCase()) {
    const mapped = HOMOGLYPHS[ch] ?? HOMOGLYPHS[ch.toUpperCase()] ?? ch;
    if (mapped !== ch) homoglyphNormalized = true;
    detectionCopy += mapped;
  }

  const urls = new Set<string>();
  for (const m of unified.matchAll(new RegExp(URL_RE.source, 'gi'))) {
    urls.add(cleanUrlCandidate(m[0]));
  }
  for (const m of unified.matchAll(new RegExp(BARE_DOMAIN_RE.source, 'gi'))) {
    const candidate = cleanUrlCandidate(m[0]);
    if (!candidate) continue;
    const at = m.index ?? 0;
    const before = unified.slice(Math.max(0, at - 1), at);
    if (before === '@') continue; // part of an email address
    const host = candidate.replace(/^https?:\/\//i, '').split(/[/?#]/)[0] ?? '';
    const tld = host.split('.').pop()?.toLowerCase() ?? '';
    if (!TLDS.has(tld)) continue;
    if (/^\d+(\.\d+)+$/.test(host)) continue; // version numbers / IPs handled by URL scanner
    urls.add(candidate);
  }

  const emails = [...new Set((unified.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase()))];
  const phones = [...new Set((unified.match(PHONE_RE) ?? []).map((p) => p.trim()))].filter(
    (p) => p.replace(/\D/g, '').length >= 10,
  );
  const amounts = [...new Set(unified.match(AMOUNT_RE) ?? [])].map((a) => a.trim());
  const upiIds = [...new Set((unified.match(UPI_RE) ?? []).map((u) => u.toLowerCase()))];
  const cryptoAddresses = [...new Set(unified.match(CRYPTO_RE) ?? [])];
  const otpCodes = [...new Set([...unified.matchAll(new RegExp(OTP_RE.source, 'gi'))].map((m) => m[1] ?? ''))].filter(
    Boolean,
  );

  return {
    original: truncatedRaw,
    normalized: unified,
    truncated: input.length > maxChars,
    removedInvisibleChars: invisible,
    homoglyphNormalized,
    urls: [...urls].filter(Boolean).slice(0, 20),
    emails,
    phones,
    amounts,
    upiIds,
    otpCodes,
    cryptoAddresses,
  };
}

function cleanUrlCandidate(raw: string): string {
  return raw.replace(/[.,;:!?]+$/, '').replace(/^[("'`]+/, '');
}

/** Mask sensitive identifiers before anything is persisted or logged. */
export function maskSensitive(text: string): string {
  return text
    .replace(/\b(?:\d[ -]?){13,19}\b/g, (m) => (m.replace(/\D/g, '').length >= 13 ? '[card redacted]' : m))
    .replace(/(?:\+?\d[\s-]?){9,14}\d/g, '[number redacted]')
    // Mask the value both after ("OTP is 483920") and before ("483920 is the OTP") a label.
    .replace(/\b(otp|code|pin)\b(\D{0,24})\b\d{4,8}\b/gi, (_m, label: string, gap: string) => `${label}${gap}[code redacted]`)
    .replace(/\b(\d{4,8})\b(?=[^\n]{0,24}\b(?:otp|code|pin)\b)/gi, '[code redacted]')
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi, '[email redacted]');
}

export function previewOf(text: string, max = 220): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

export function extractUrls(text: string): string[] {
  return normalizeText(text, 50_000).urls;
}

export function ensureHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    return null;
  }
}
