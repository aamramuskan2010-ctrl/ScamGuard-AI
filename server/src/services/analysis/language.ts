import type { Language, LanguageCode } from '../../types.js';

const DEVANAGARI = /[\u0900-\u097F]/;
const TELUGU = /[\u0C00-\u0C7F]/;
const ARABIC = /[\u0600-\u06FF]/;
const CYRILLIC = /[\u0400-\u04FF]/;
const CJK = /[\u4E00-\u9FFF]/;

const HINDI_ROMAN = [
  'aap', 'aapka', 'aapko', 'hai', 'hain', 'nahi', 'nahin', 'kya', 'kaise', 'kyun',
  'bhejo', 'bhej', 'karo', 'karein', 'kar', 'turant', 'abhi', 'jaldi', 'paisa', 'paise',
  'rupaye', 'inam', 'jeeta', 'jeete', 'khata', 'khate', 'band', 'kholo', 'bhai',
  'didi', 'ji', 'mera', 'meri', 'hum', 'tum', 'aur', 'par', 'se', 'ko', 'ka', 'ki',
  'milta', 'milega', 'dega', 'dena', 'batao', 'bataye', 'chahiye', 'sakta', 'sakte',
];

const TELUGU_ROMAN = [
  'miru', 'mee', 'meeru', 'cheyandi', 'cheyyandi', 'pampandi', 'pampistunnam', 'kavali',
  'undi', 'ledu', 'enti', 'ela', 'enduku', 'ventane', 'ippude', 'twaraga', 'dabbulu',
  'dabbu', 'rupayalu', 'bangaru', 'gelicharu', 'bahumati', 'chey',
  'ichandi', 'teesukondi', 'chudandi', 'koraku', 'gurinchi', 'manam',
];

/**
 * Frequent English tokens. Used only to avoid calling English text "romanized
 * Hindi" just because a short Hindi token appears inside an English word.
 */
const ENGLISH_COMMON = new Set([
  'the', 'and', 'you', 'your', 'yours', 'for', 'with', 'this', 'that', 'these', 'those',
  'are', 'was', 'were', 'will', 'would', 'can', 'could', 'should', 'have', 'has', 'had',
  'not', 'from', 'our', 'their', 'they', 'them', 'his', 'her', 'its', 'please', 'click',
  'now', 'today', 'tomorrow', 'account', 'bank', 'card', 'payment', 'pay', 'paid', 'money',
  'code', 'link', 'links', 'login', 'password', 'otp', 'pin', 'share', 'send', 'sent',
  'urgent', 'blocked', 'block', 'suspend', 'suspended', 'kyc', 'verify', 'verification',
  'update', 'updated', 'confirm', 'call', 'contact', 'number', 'details', 'online',
  'offer', 'free', 'prize', 'win', 'won', 'winner', 'delivery', 'parcel', 'order',
  'service', 'support', 'team', 'india', 'indian', 'rupees', 'lakh', 'crore', 'limited',
  'time', 'only', 'available', 'valid', 'minutes', 'hours', 'days', 'week', 'month',
  'year', 'new', 'get', 'use', 'using', 'apply', 'sale', 'discount', 'store', 'flat',
  'off', 'selected', 'styles', 'standard', 'returns', 'till', 'sunday', 'example',
  'what', 'when', 'where', 'which', 'who', 'how', 'why', 'all', 'any', 'about', 'after',
  'before', 'just', 'like', 'more', 'most', 'other', 'some', 'than', 'then', 'there',
]);

const HINDI_SET = new Set(HINDI_ROMAN);
const TELUGU_SET = new Set(TELUGU_ROMAN);

function countMatches(text: string, re: RegExp): number {
  const m = text.match(re);
  return m ? m.length : 0;
}

export interface LanguageDetection {
  language: LanguageCode;
  romanized: boolean;
  script: 'latin' | 'devanagari' | 'telugu' | 'mixed' | 'other';
  confidence: number;
}

/**
 * Script-based detection first, then romanized keyword scoring for
 * Hindi/Telugu written in Latin script. Mixed-language content is reported
 * as "mixed" while explanations still use the caller's requested language.
 */
export function detectLanguage(text: string, requested?: Language): LanguageDetection {
  const devanagari = countMatches(text, new RegExp(DEVANAGARI.source, 'g'));
  const telugu = countMatches(text, new RegExp(TELUGU.source, 'g'));
  const latin = countMatches(text, /[a-z]/gi);
  const totalLetters = Math.max(1, devanagari + telugu + latin);
  const romanLower = text.toLowerCase();

  // Match whole tokens only: substring checks turn English words such as
  // "selected" ("se") into false Hindi hits.
  const tokens = romanLower.split(/[^a-z]+/).filter(Boolean);
  let hindiHits = 0;
  let teluguHits = 0;
  let englishHits = 0;
  for (const token of tokens) {
    if (HINDI_SET.has(token)) hindiHits += 1;
    else if (TELUGU_SET.has(token)) teluguHits += 1;
    else if (ENGLISH_COMMON.has(token)) englishHits += 1;
  }

  let script: LanguageDetection['script'] = 'latin';
  if (devanagari > 0 && telugu > 0) script = 'mixed';
  else if (devanagari > 0) script = 'devanagari';
  else if (telugu > 0) script = 'telugu';
  else if (countMatches(text, new RegExp(CYRILLIC.source, 'g')) > 0) script = 'other';

  if (requested) {
    // The user's explicit selection controls the output language; detection is
    // still reported so mixed-language content can be flagged.
    return {
      language: requested,
      romanized: requested !== 'en' && script === 'latin',
      script,
      confidence: 0.99,
    };
  }

  if (script === 'devanagari') {
    return { language: 'hi', romanized: false, script, confidence: Math.min(0.99, 0.6 + devanagari / totalLetters) };
  }
  if (script === 'telugu') {
    return { language: 'te', romanized: false, script, confidence: Math.min(0.99, 0.6 + telugu / totalLetters) };
  }
  if (script === 'mixed') {
    return { language: 'mixed', romanized: false, script, confidence: 0.8 };
  }

  if (hindiHits >= 2 && hindiHits >= teluguHits && hindiHits > englishHits) {
    return { language: 'hi', romanized: true, script: 'latin', confidence: Math.min(0.9, 0.45 + hindiHits * 0.06) };
  }
  if (teluguHits >= 2 && teluguHits > hindiHits && teluguHits > englishHits) {
    return { language: 'te', romanized: true, script: 'latin', confidence: Math.min(0.9, 0.45 + teluguHits * 0.06) };
  }
  if (countMatches(text, new RegExp(CJK.source, 'g')) > 0) {
    return { language: 'en', romanized: false, script: 'other', confidence: 0.3 };
  }
  return { language: 'en', romanized: false, script: 'latin', confidence: latin > 20 ? 0.7 : 0.45 };
}

export function resolveOutputLanguage(
  requested: Language | undefined,
  detected: LanguageDetection,
  fallback: Language = 'en',
): Language {
  if (requested) return requested;
  if (detected.language === 'hi' || detected.language === 'te' || detected.language === 'en') {
    return detected.language;
  }
  return fallback;
}

export function hasArabicScript(text: string): boolean {
  return ARABIC.test(text);
}
