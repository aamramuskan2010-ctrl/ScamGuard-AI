export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type ScanKind = 'message' | 'url' | 'email' | 'offer' | 'screenshot';
export type Language = 'en' | 'hi' | 'te';
export type LanguageCode = Language | 'mixed';
export type EvidenceSource = 'observed' | 'heuristic' | 'ai' | 'external';
export type AiStatus = 'used' | 'unavailable' | 'error' | 'disabled';

export interface EvidenceItem {
  id: string;
  category: string;
  label: string;
  explanation: string;
  weight: number;
  source: EvidenceSource;
  matched: string[];
  confidence: number;
}

export interface Technique {
  id: string;
  name: string;
  explanation: string;
}

export interface IntelFinding {
  provider: 'google-safe-browsing' | 'urlhaus' | 'dns' | 'tls';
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
  dns: {
    status: 'resolved' | 'not_found' | 'error' | 'skipped';
    addresses: string[];
    privateAddressBlocked: boolean;
    note: string;
  };
  tls: {
    status: 'valid' | 'invalid' | 'skipped' | 'error';
    issuer?: string;
    validTo?: string;
    daysRemaining?: number;
    note: string;
  };
  intel: IntelFinding[];
}

export interface EmailAttachment {
  filename: string;
  risky: boolean;
  reason: string;
}

export interface EmailReport {
  from: { name: string | null; address: string | null; domain: string | null };
  replyTo: { name: string | null; address: string | null; domain: string | null };
  returnPath: string | null;
  subject: string;
  authentication: { spf: string | null; dkim: string | null; dmarc: string | null };
  mismatches: string[];
  links: { text: string; href: string; mismatch: boolean }[];
  attachments: EmailAttachment[];
  hasHtml: boolean;
  receivedHops: number;
  parseNotes: string[];
}

export interface ScoringDetail {
  ruleWeight: number;
  baseScore: number;
  urlRisk: number;
  aiScore: number | null;
  finalScore: number;
  formula: string;
  thresholds: Record<RiskLevel, string>;
  adjustments: string[];
}

export interface AiDetail {
  status: AiStatus;
  model?: string;
  note?: string;
  interpretation?: string;
  latencyMs?: number;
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
  ai: AiDetail;
  scoring: ScoringDetail;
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
  aiStatus: AiStatus;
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

export interface ScanInput {
  kind: ScanKind;
  text: string;
  channel?: string;
  language?: Language;
  offerType?: string;
  emailRaw?: string;
  meta?: Record<string, string>;
}
