import { findBrands, isOfficialDomain, FREEMAIL_DOMAINS } from './brands.js';
import { registrableDomain, levenshtein } from './url.js';
import type { EmailReport, EmailAttachment, Language } from '../../types.js';

type L = Record<Language, string>;

interface EmailIssue {
  id: string;
  weight: number;
  label: L;
  explanation: L;
  matched: string[];
}

export interface ParsedEmail {
  report: EmailReport;
  analysisText: string;
  issues: EmailIssue[];
}

const RISKY_EXT = new Set([
  'exe', 'scr', 'js', 'jse', 'vbs', 'vbe', 'bat', 'cmd', 'com', 'pif', 'hta', 'lnk', 'jar',
  'ps1', 'iso', 'img', 'msi', 'dll', 'apk', 'docm', 'xlsm', 'pptm', 'reg', 'wsf', 'cpl',
]);
const MEDIUM_EXT = new Set(['zip', 'rar', '7z', 'html', 'htm', 'svg', 'pdf', 'doc', 'xls']);

const ISSUE_TEXT: Record<string, { label: L; explanation: L }> = {
  reply_to_mismatch: {
    label: { en: 'Reply-To differs from sender', hi: 'रिप्लाई-टू प्रेषक से अलग है', te: 'Reply-To పంపినవారి కంటే భిన్నం' },
    explanation: {
      en: 'Replies will go to a different domain ({match}) than the visible sender. This is used to move the conversation to an attacker-controlled inbox.',
      hi: 'जवाब दिखने वाले प्रेषक के बजाय किसी दूसरे डोमेन ({match}) पर जाएँगे। इससे बातचीत ठग के नियंत्रण वाले इनबॉक्स में ले जाई जाती है।',
      te: 'ప్రత్యుత్తరాలు కనిపించే పంపినవారి కంటే వేరే డొమైన్కు ({match}) వెళ్తాయి. దీని ద్వారా సంభాషణ మోసగాడి ఇన్బాక్స్కు మళ్లించబడుతుంది.',
    },
  },
  return_path_mismatch: {
    label: { en: 'Return-Path differs from sender', hi: 'रिटर्न-पाथ प्रेषक से अलग है', te: 'Return-Path పంపినవారి కంటే భిన్నం' },
    explanation: {
      en: 'The bounce address ({match}) belongs to a different domain, which can indicate a spoofed or bulk-mail sender.',
      hi: 'बाउंस पता ({match}) दूसरे डोमेन का है, जो नकली या बल्क मेल प्रेषक का संकेत हो सकता है।',
      te: 'బౌన్స్ చిరునామా ({match}) వేరే డొమైన్కు చెందింది, ఇది స్పూఫ్ చేసిన లేదా బల్క్ మెయిల్ పంపినవారిని సూచించవచ్చు.',
    },
  },
  display_name_brand: {
    label: { en: 'Brand name in display name only', hi: 'ब्रांड नाम केवल प्रदर्शित नाम में', te: 'బ్రాండ్ పేరు ప్రదర్శన పేరులో మాత్రమే' },
    explanation: {
      en: 'The display name claims "{match}", but the sending domain is not an official domain of that organisation.',
      hi: 'प्रदर्शित नाम "{match}" का दावा करता है, लेकिन भेजने वाला डोमेन उस संस्था का आधिकारिक डोमेन नहीं है।',
      te: 'ప్రదర్శన పేరు "{match}" అని చెబుతోంది, కానీ పంపిన డొమైన్ ఆ సంస్థ అధికారిక డొమైన్ కాదు.',
    },
  },
  lookalike_sender: {
    label: { en: 'Lookalike sender domain', hi: 'प्रेषक डोमेन की नकल', te: 'పంపినవారి డొమైన్ నకిలీ' },
    explanation: {
      en: 'The sender domain "{match}" closely resembles a known brand domain but is not it.',
      hi: 'प्रेषक डोमेन "{match}" किसी ज्ञात ब्रांड डोमेन जैसा दिखता है, पर वह नहीं है।',
      te: 'పంపినవారి డొమైన్ "{match}" ప్రసిద్ధ బ్రాండ్ డొమైన్ను పోలి ఉంది, కానీ అది కాదు.',
    },
  },
  freemail_brand: {
    label: { en: 'Free email address claims a brand', hi: 'मुफ़्त ईमेल पता ब्रांड का दावा', te: 'ఉచిత ఇమెయిల్ చిరునామా బ్రాండ్ పేరు చెబుతోంది' },
    explanation: {
      en: 'A free mailbox ({match}) is being used while the message claims to be from a company or bank.',
      hi: 'मुफ़्त मेलबॉक्स ({match}) इस्तेमाल हो रहा है जबकि संदेश खुद को कंपनी या बैंक बता रहा है।',
      te: 'ఉచిత మెయిల్బాక్స్ ({match}) ఉపయోగిస్తున్నారు, కానీ సందేశం కంపెనీ లేదా బ్యాంకు నుండి వచ్చినట్లు చెబుతోంది.',
    },
  },
  auth_fail: {
    label: { en: 'Email authentication failed', hi: 'ईमेल प्रमाणीकरण विफल', te: 'ఇమెయిల్ ప్రామాణీకరణ విఫలమైంది' },
    explanation: {
      en: 'The included authentication results show {match}. A failed check means the message may not have come from the claimed domain.',
      hi: 'संदेश में दिए प्रमाणीकरण परिणाम {match} दिखाते हैं। विफल जाँच का मतलब हो सकता है कि संदेश दावा किए गए डोमेन से नहीं आया।',
      te: 'సందేశంలోని ప్రామాణీకరణ ఫలితాలు {match} చూపిస్తున్నాయి. విఫలమైన తనిఖీ అంటే సందేశం చెప్పిన డొమైన్ నుండి రాకపోవచ్చు.',
    },
  },
  link_text_mismatch: {
    label: { en: 'Link text does not match destination', hi: 'लिंक टेक्स्ट और गंतव्य अलग', te: 'లింక్ టెక్స్ట్ మరియు గమ్యం భిన్నం' },
    explanation: {
      en: 'The email shows "{match}" but the link actually points somewhere else. Always inspect the real destination.',
      hi: 'ईमेल "{match}" दिखाता है, पर लिंक असल में कहीं और जाता है। असली गंतव्य हमेशा जाँचें।',
      te: 'ఇమెయిల్ "{match}" చూపిస్తోంది, కానీ లింక్ నిజానికి వేరే చోటికి వెళ్తుంది. నిజమైన గమ్యాన్ని ఎప్పుడూ తనిఖీ చేయండి.',
    },
  },
  risky_attachment: {
    label: { en: 'Potentially dangerous attachment', hi: 'संभावित खतरनाक अटैचमेंट', te: 'ప్రమాదకర అటాచ్మెంట్' },
    explanation: {
      en: 'The email carries an attachment named "{match}". This file type can execute code or hide malicious content.',
      hi: 'ईमेल में "{match}" नाम का अटैचमेंट है। यह फ़ाइल प्रकार कोड चला सकता है या खतरनाक सामग्री छिपा सकता है।',
      te: 'ఇమెయిల్లో "{match}" అనే అటాచ్మెంట్ ఉంది. ఈ ఫైల్ రకం కోడ్ను అమలు చేయగలదు లేదా హానికర కంటెంట్ను దాచగలదు.',
    },
  },
};

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/g, "'");
}

function stripHtml(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseAddress(value: string): { name: string | null; address: string | null; domain: string | null } {
  if (!value) return { name: null, address: null, domain: null };
  const angle = /^(.*?)<([^>]+)>/.exec(value);
  let name: string | null = null;
  let address: string | null = null;
  if (angle) {
    name = angle[1]?.trim().replace(/^["']|["']$/g, '') || null;
    address = angle[2]?.trim() ?? null;
  } else if (value.includes('@')) {
    address = value.trim();
  } else {
    name = value.trim() || null;
  }
  if (address && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) address = null;
  const domain = address ? address.split('@')[1]?.toLowerCase() ?? null : null;
  return { name, address: address?.toLowerCase() ?? null, domain };
}

function parseHeaders(raw: string): { headers: Map<string, string[]>; body: string } {
  const normalized = raw.replace(/\r\n/g, '\n');
  const splitAt = normalized.indexOf('\n\n');
  const headerBlock = splitAt >= 0 ? normalized.slice(0, splitAt) : normalized;
  const body = splitAt >= 0 ? normalized.slice(splitAt + 2) : '';
  const headers = new Map<string, string[]>();
  let current: string | null = null;
  for (const line of headerBlock.split('\n')) {
    if (/^[ \t]/.test(line) && current) {
      const arr = headers.get(current) ?? [];
      arr[arr.length - 1] = `${arr[arr.length - 1] ?? ''} ${line.trim()}`;
      headers.set(current, arr);
      continue;
    }
    const idx = line.indexOf(':');
    if (idx <= 0) continue;
    const name = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    const arr = headers.get(name) ?? [];
    arr.push(value);
    headers.set(name, arr);
    current = name;
  }
  return { headers, body };
}

export function parseEmail(raw: string): ParsedEmail {
  const { headers, body } = parseHeaders(raw);
  const first = (name: string) => headers.get(name)?.[0] ?? '';
  const from = parseAddress(first('from'));
  const replyTo = parseAddress(first('reply-to'));
  const returnPathRaw = first('return-path');
  const returnPath = parseAddress(returnPathRaw).address ?? (returnPathRaw.includes('@') ? returnPathRaw.replace(/[<>]/g, '').trim() : null);
  const subject = decodeEntities(first('subject').replace(/\s+/g, ' ')).slice(0, 300) || '(no subject)';
  const contentType = first('content-type').toLowerCase();
  const hasHtml = contentType.includes('text/html') || /<html|<body|<a\s/i.test(body);
  const visible = hasHtml ? stripHtml(body) : body;

  const authHeader = [first('authentication-results'), first('arc-authentication-results')].join(' ');
  const receivedSpf = first('received-spf');
  const pick = (key: string): string | null => {
    const m = new RegExp(`${key}\\s*=\\s*([a-z]+)`, 'i').exec(authHeader);
    if (m?.[1]) return m[1].toLowerCase();
    if (key === 'spf') {
      const spf = /^([a-z]+)/i.exec(receivedSpf)?.[1];
      if (spf) return spf.toLowerCase();
    }
    return null;
  };
  const authentication = {
    spf: pick('spf'),
    dkim: pick('dkim'),
    dmarc: pick('dmarc'),
  };

  const htmlLinks: { text: string; href: string; mismatch: boolean }[] = [];
  if (hasHtml) {
    for (const m of body.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = m[1]?.trim();
      if (!href || !/^https?:\/\//i.test(href)) continue;
      const text = stripHtml(m[2] ?? '').trim().slice(0, 120);
      htmlLinks.push({ text, href, mismatch: linkLooksDeceptive(text, href) });
      if (htmlLinks.length >= 15) break;
    }
  }

  const attachments: EmailAttachment[] = [];
  for (const disp of headers.get('content-disposition') ?? []) {
    const m = /filename\*?=(?:"([^"]+)"|([^;\r\n]+))/i.exec(disp);
    const filename = (m?.[1] ?? m?.[2] ?? '').trim();
    if (!filename) continue;
    const ext = filename.split('.').pop()?.toLowerCase() ?? '';
    const risky = RISKY_EXT.has(ext);
    const medium = MEDIUM_EXT.has(ext);
    if (risky || medium) {
      attachments.push({
        filename: filename.slice(0, 120),
        risky,
        reason: risky
          ? 'Executable or macro-enabled file types can run code or download malware.'
          : 'Archive and web files can hide links or executables; inspect only in a sandbox.',
      });
    }
  }

  const mismatches: string[] = [];
  if (from.domain && replyTo.domain && replyTo.domain !== from.domain) {
    mismatches.push(`Reply-To domain "${replyTo.domain}" differs from sender domain "${from.domain}".`);
  }
  if (from.domain && returnPath && !returnPath.endsWith(`@${from.domain}`)) {
    mismatches.push(`Return-Path "${returnPath}" is outside the sender domain "${from.domain}".`);
  }
  if (authentication.dmarc === 'fail' || authentication.spf === 'fail' || authentication.dkim === 'fail') {
    const failed = (Object.entries(authentication) as [string, string | null][])
      .filter(([, v]) => v === 'fail')
      .map(([k]) => k.toUpperCase())
      .join(', ');
    mismatches.push(`Authentication results report failure: ${failed}.`);
  }
  for (const link of htmlLinks) {
    if (link.mismatch) mismatches.push(`Link text "${link.text}" points to a different domain (${safeHost(link.href)}).`);
  }
  for (const a of attachments) {
    mismatches.push(`Attachment "${a.filename}" is a ${a.risky ? 'high-risk' : 'potentially risky'} file type.`);
  }

  const report: EmailReport = {
    from,
    replyTo,
    returnPath,
    subject,
    authentication,
    mismatches,
    links: htmlLinks,
    attachments,
    hasHtml,
    receivedHops: (headers.get('received') ?? []).length,
    parseNotes: [
      hasHtml ? 'HTML body was converted to plain text for analysis.' : 'Plain-text body analysed.',
      'Header values can be forged by the sender; treat them as untrusted data.',
    ],
  };

  const issues: EmailIssue[] = [];
  if (from.domain && replyTo.domain && replyTo.domain !== from.domain) {
    issues.push({ id: 'reply_to_mismatch', weight: 3, ...ISSUE_TEXT.reply_to_mismatch!, matched: [`${from.domain} → ${replyTo.domain}`] });
  }
  if (from.domain && returnPath && !returnPath.endsWith(`@${from.domain}`)) {
    issues.push({ id: 'return_path_mismatch', weight: 2, ...ISSUE_TEXT.return_path_mismatch!, matched: [returnPath] });
  }

  const nameBrands = findBrands((from.name ?? '').toLowerCase());
  const senderDomain = from.domain;
  if (nameBrands.length > 0 && senderDomain && !nameBrands.some((b) => isOfficialDomain(b, senderDomain))) {
    const brand = nameBrands[0]!;
    if (FREEMAIL_DOMAINS.has(senderDomain)) {
      issues.push({ id: 'freemail_brand', weight: 3, ...ISSUE_TEXT.freemail_brand!, matched: [from.address ?? senderDomain] });
    } else {
      issues.push({ id: 'display_name_brand', weight: 4, ...ISSUE_TEXT.display_name_brand!, matched: [brand.label] });
    }
  }

  if (from.domain) {
    for (const brand of findBrands(`${from.domain.replace(/\./g, ' ')} ${from.address ?? ''}`)) {
      if (!isOfficialDomain(brand, from.domain)) {
        const sld = registrableDomain(from.domain).split('.')[0] ?? '';
        const targets = [brand.id, ...brand.aliases.map((a) => a.replace(/\s+/g, ''))].filter((t) => t.length >= 4);
        const near = targets.some((t) => {
          const a = skeletonLocal(sld);
          const b = skeletonLocal(t);
          return a.length >= 4 && b.length >= 4 && a !== b && levenshtein(a, b) <= (b.length <= 6 ? 1 : 2);
        });
        if (near) {
          issues.push({ id: 'lookalike_sender', weight: 5, ...ISSUE_TEXT.lookalike_sender!, matched: [from.domain] });
          break;
        }
      }
    }
  }

  const failed = (Object.entries(authentication) as [string, string | null][])
    .filter(([, v]) => v === 'fail')
    .map(([k]) => k);
  if (failed.length > 0 && !issues.some((i) => i.id === 'auth_fail')) {
    issues.push({
      id: 'auth_fail',
      weight: failed.includes('dmarc') ? 4 : 2,
      ...ISSUE_TEXT.auth_fail!,
      matched: [failed.map((f) => f.toUpperCase()).join(', ')],
    });
  }

  const deceptive = htmlLinks.find((l) => l.mismatch);
  if (deceptive) {
    issues.push({ id: 'link_text_mismatch', weight: 4, ...ISSUE_TEXT.link_text_mismatch!, matched: [deceptive.text || deceptive.href] });
  }

  const riskyAttachment = attachments.find((a) => a.risky);
  if (riskyAttachment) {
    issues.push({ id: 'risky_attachment', weight: 3, ...ISSUE_TEXT.risky_attachment!, matched: [riskyAttachment.filename] });
  }

  const analysisText = [
    `Subject: ${subject}`,
    visible.slice(0, 12000),
    ...htmlLinks.slice(0, 8).map((l) => l.href),
  ].join('\n');

  return { report, analysisText, issues };
}

function linkLooksDeceptive(text: string, href: string): boolean {
  if (!text) return false;
  const looksLikeUrl = /^(https?:\/\/|www\.)/i.test(text) || /^[a-z0-9-]+(\.[a-z]{2,})+(\/|$)/i.test(text);
  if (!looksLikeUrl) return false;
  try {
    const hrefHost = new URL(href).hostname.toLowerCase();
    const textHost = text.replace(/^https?:\/\//i, '').split(/[/?#]/)[0]?.toLowerCase() ?? '';
    if (!textHost) return false;
    return registrableDomain(hrefHost) !== registrableDomain(textHost);
  } catch {
    return false;
  }
}

function safeHost(href: string): string {
  try {
    return new URL(href).hostname;
  } catch {
    return 'unknown host';
  }
}

function skeletonLocal(s: string): string {
  return s.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/[^a-z]/g, '');
}
