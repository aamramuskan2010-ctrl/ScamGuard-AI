export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type ScanKind = 'message' | 'url' | 'email' | 'offer' | 'screenshot';
export type Language = 'en' | 'hi' | 'te';
export type LanguageCode = Language | 'mixed';

export interface EvidenceItem {
  id: string;
  category: string;
  label: string;
  explanation: string;
  weight: number;
  source: 'observed' | 'heuristic' | 'ai' | 'external';
  matched: string[];
  confidence: number;
}

export interface Technique {
  id: string;
  name: string;
  explanation: string;
}

export interface IntelFinding {
  provider: string;
  status: 'match' | 'clean' | 'unavailable' | 'error' | 'info';
  detail: string;
  checkedAt: string;
  threatTypes?: string[];
}

export interface UrlCheck {
  id: string;
  label: string;
  detail: string;
  severity: 'info' | 'low' | 'medium' | 'high';
  weight: number;
}

export interface UrlReport {
  input: string;
  normalizedUrl: string | null;
  valid: boolean;
  scheme: string | null;
  hostname: string | null;
  registrableDomain: string | null;
  ipLiteral: boolean;
  punycode: boolean;
  nonAsciiHost: boolean;
  suspiciousTld: boolean;
  subdomainCount: number;
  checks: UrlCheck[];
  dns: { status: string; addresses: string[]; privateAddressBlocked: boolean; note: string };
  tls: { status: string; issuer?: string; validTo?: string; daysRemaining?: number; note: string };
  intel: IntelFinding[];
}

export interface EmailReport {
  from: { name: string | null; address: string | null; domain: string | null };
  replyTo: { name: string | null; address: string | null; domain: string | null };
  returnPath: string | null;
  subject: string;
  authentication: { spf: string | null; dkim: string | null; dmarc: string | null };
  mismatches: string[];
  links: { text: string; href: string; mismatch: boolean }[];
  attachments: { filename: string; risky: boolean; reason: string }[];
  hasHtml: boolean;
  receivedHops: number;
  parseNotes: string[];
}

export interface AnalysisReport {
  id: string;
  kind: ScanKind;
  createdAt: string;
  language: Language;
  detectedLanguage: LanguageCode;
  romanized: boolean;
  verdict: string;
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  confidenceRationale: string;
  summary: string;
  evidence: EvidenceItem[];
  techniques: Technique[];
  reasoning: string[];
  actions: string[];
  limitations: string[];
  intel: IntelFinding[];
  ai: { status: 'used' | 'unavailable' | 'error' | 'disabled'; model?: string; note?: string; interpretation?: string; latencyMs?: number };
  scoring: {
    ruleWeight: number;
    baseScore: number;
    urlRisk: number;
    aiScore: number | null;
    finalScore: number;
    formula: string;
    thresholds: Record<RiskLevel, string>;
    adjustments: string[];
  };
  url?: UrlReport;
  email?: EmailReport;
  ocr?: { engine: string; confidence: number | null; charCount: number };
  inputPreview: string;
  inputTruncated: boolean;
}

export interface ScanListItem {
  id: string;
  kind: ScanKind;
  riskScore: number;
  riskLevel: RiskLevel;
  verdict: string;
  preview: string;
  language: Language;
  aiStatus: string;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface StatsResponse {
  totalScans: number;
  threats: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  averageScore: number;
  last7Days: { date: string; scans: number; threats: number }[];
  byKind: { kind: ScanKind; count: number }[];
  topTechniques: { name: string; count: number }[];
  isEmpty: boolean;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  locale: string;
  storeContent: boolean;
  createdAt: string;
}

export interface PublicConfig {
  aiConfigured: boolean;
  aiModel: string;
  threatIntel: { safeBrowsing: boolean; urlhaus: boolean };
  ocrEnabled: boolean;
  dnsLookup: boolean;
  tlsInspection: boolean;
  dbDriver: 'sqlite' | 'supabase';
  authMode: string;
  googleClientId: string | null;
}

export interface AssistantReply {
  reply: string;
  mode: 'ai' | 'guided';
  sources: { label: string; url: string }[];
  disclaimer: string;
  analysis?: {
    riskScore: number;
    riskLevel: RiskLevel;
    verdict: string;
    topSignals: string[];
    reportId: string;
  };
}

export interface Article {
  id: string;
  title: string;
  category: string;
  readMinutes: number;
  summary: string;
  sections: { heading: string; body: string }[];
  takeaways: string[];
}

export interface EducationPayload {
  categories: { id: string; name: string; icon: string; description: string; redFlags: string[] }[];
  articles: { id: string; title: string; category: string; readMinutes: number; summary: string }[];
  quiz: {
    id: string;
    category: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  checklist: string[];
  stats: { figure: string; label: string; source: string; url: string; year: number }[];
  links: { label: string; url: string; note: string }[];
}
