import { randomUUID } from 'node:crypto';
import { config } from '../../config.js';
import { HttpError } from '../../lib/errors.js';
import type {
  AnalysisReport,
  AiDetail,
  EmailReport,
  EvidenceItem,
  IntelFinding,
  Language,
  ScanKind,
  Technique,
  UrlReport,
} from '../../types.js';
import { detectLanguage, resolveOutputLanguage } from './language.js';
import { ensureHttpUrl, maskSensitive, normalizeText, previewOf } from './text.js';
import { matchRules, type RuleHit } from './rules.js';
import { checkThreatIntel, intelMatched } from './intel.js';
import { inspectUrl, urlRiskScore } from './url.js';
import { parseEmail } from './email.js';
import { computeRisk, confidenceFor, thresholdTable } from './score.js';
import { runAiAnalysis } from '../ai/gemini.js';
import {
  ACTIONS,
  CATEGORY_EXPLAIN,
  CONFIDENCE_TEXT,
  FORMULA_TEXT,
  LIMITATIONS,
  REASONING_PREFIX,
  RULE_LABEL,
  SUMMARY,
  SUMMARY_CLEAN,
  TECHNIQUE_ACTIONS,
  TECHNIQUE_NAME,
  VERDICT,
  fill,
} from './i18n.js';

export interface AnalyzeOptions {
  kind: ScanKind;
  text: string;
  language?: Language;
  channel?: string;
  offerType?: string;
  emailRaw?: string;
  ocr?: { engine: string; confidence: number | null; charCount: number };
  enableAi?: boolean;
  skipNetwork?: boolean;
}

const MAX_EVIDENCE = 14;

export async function analyzeContent(opts: AnalyzeOptions): Promise<AnalysisReport> {
  const kind = opts.kind;
  if (!['message', 'url', 'email', 'offer', 'screenshot'].includes(kind)) {
    throw new HttpError(400, 'INVALID_KIND', 'Unknown scan type.');
  }
  if (opts.text.trim().length < (kind === 'url' ? 3 : 2)) {
    throw new HttpError(400, 'EMPTY_INPUT', 'Please provide some content to analyse.');
  }

  const emailRaw = kind === 'email' ? (opts.emailRaw ?? opts.text) : '';
  if (kind === 'email' && emailRaw.trim().length < 5) {
    throw new HttpError(400, 'EMAIL_REQUIRED', 'Paste the full email including headers, or upload an .eml file.');
  }
  const parsedEmail = kind === 'email' ? parseEmail(emailRaw) : null;
  const emailReport: EmailReport | undefined = parsedEmail?.report;
  const analysisSource = parsedEmail ? parsedEmail.analysisText : opts.text;

  const normalized = normalizeText(analysisSource, config.maxInputChars);
  const detection = detectLanguage(normalized.normalized || analysisSource);
  const language = resolveOutputLanguage(opts.language, detection);
  const ruleResult = matchRules(normalized);
  const hits: RuleHit[] = ruleResult.hits.slice();
  let benignSignals = ruleResult.benignSignals;

  if (benignSignals.includes('otp_warning')) {
    const idx = hits.findIndex((h) => h.ruleId === 'otp_request');
    if (idx >= 0) hits.splice(idx, 1);
  }

  // ---- URL analysis -------------------------------------------------------
  let urlReports: UrlReport[] = [];
  let primaryUrl: UrlReport | undefined;
  let intel: IntelFinding[] = [];
  let urlScore = 0;

  if (kind === 'url') {
    const candidate = ensureHttpUrl(opts.text);
    if (!candidate) {
      throw new HttpError(400, 'INVALID_URL', 'Enter a valid http:// or https:// web address.');
    }
    primaryUrl = await inspectUrl(candidate, { skipNetwork: opts.skipNetwork });
    if (!primaryUrl.valid) {
      throw new HttpError(400, 'UNSAFE_OR_INVALID_URL', 'This address is invalid or points to a private/local network and cannot be inspected.');
    }
    urlReports = [primaryUrl];
    urlScore = urlRiskScore(primaryUrl);
    if (!opts.skipNetwork) {
      intel = await checkThreatIntel(candidate);
      primaryUrl.intel = intel;
    } else {
      intel = [
        {
          provider: 'urlhaus',
          status: 'unavailable',
          detail: 'External lookups were skipped for this analysis.',
          checkedAt: new Date().toISOString(),
        },
      ];
    }
    primaryUrl.intel = intel;
  } else {
    const candidates = normalized.urls
      .map((u) => ensureHttpUrl(u))
      .filter((u): u is string => Boolean(u))
      .slice(0, 3);
    urlReports = await Promise.all(candidates.map((u) => inspectUrl(u, { skipNetwork: true })));
    urlScore = urlReports.reduce((max, r) => Math.max(max, urlRiskScore(r)), 0);
    if (urlReports.length === 0) urlScore = 0;
  }

  // ---- Email header evidence ---------------------------------------------
  if (parsedEmail) {
    for (const issue of parsedEmail.issues) {
      hits.push({
        ruleId: `email_${issue.id}`,
        category: 'email_header',
        weight: issue.weight,
        matched: issue.matched,
        confidence: 0.85,
      });
    }
  }

  // ---- Evidence construction ---------------------------------------------
  const evidence: EvidenceItem[] = [];
  const seenEvidence = new Set<string>();

  for (const hit of hits) {
    const label = RULE_LABEL[hit.ruleId]?.[language] ?? TECHNIQUE_NAME[hit.category]?.[language] ?? hit.category;
    const template = CATEGORY_EXPLAIN[hit.category]?.[language] ?? CATEGORY_EXPLAIN.format?.[language] ?? '';
    const matched = hit.matched.slice(0, 3).map((m) => m.slice(0, 140));
    const explanation = fill(template, {
      match: matched.length ? matched.map((m) => `"${m}"`).join(', ') : '—',
    });
    const key = `${hit.ruleId}:${label}`;
    if (seenEvidence.has(key)) continue;
    seenEvidence.add(key);
    evidence.push({
      id: `${hit.ruleId}-${evidence.length}`,
      category: hit.category,
      label,
      explanation,
      weight: hit.weight,
      source: hit.ruleId.startsWith('email_') ? 'observed' : 'heuristic',
      matched,
      confidence: hit.confidence,
    });
  }

  if (parsedEmail) {
    for (const issue of parsedEmail.issues) {
      const existing = evidence.find((e) => e.id.startsWith(`email_${issue.id}`));
      const explanation = fill(issue.explanation[language], {
        match: issue.matched.slice(0, 2).join(', ').slice(0, 140) || '—',
      });
      if (existing) {
        existing.explanation = explanation;
        existing.label = issue.label[language];
      }
    }
  }

  // Add the strongest URL-structure findings as evidence.
  const topUrl = [...urlReports].sort((a, b) => urlRiskScore(b) - urlRiskScore(a))[0];
  if (topUrl) {
    const significant = topUrl.checks.filter((c) => c.weight > 0).slice(0, 4);
    for (const check of significant) {
      const key = `url:${check.id}:${topUrl.hostname}`;
      if (seenEvidence.has(key)) continue;
      seenEvidence.add(key);
      evidence.push({
        id: `url-${check.id}-${evidence.length}`,
        category: 'url_structure',
        label: RULE_LABEL.url_structure?.[language] ?? 'Suspicious URL structure',
        explanation: fill(CATEGORY_EXPLAIN.url_structure?.[language] ?? '', {
          match: `${check.label} (${topUrl.hostname ?? topUrl.input})`,
        }),
        weight: Math.min(5, Math.max(1, Math.round(check.weight))),
        source: 'observed',
        matched: [topUrl.hostname ?? topUrl.input].filter(Boolean) as string[],
        confidence: 0.9,
      });
    }
    if (topUrl.dns.status === 'not_found') {
      evidence.push({
        id: `dns-${evidence.length}`,
        category: 'url_structure',
        label: RULE_LABEL.url_structure?.[language] ?? 'Suspicious URL structure',
        explanation: fill(CATEGORY_EXPLAIN.url_structure?.[language] ?? '', {
          match: `${topUrl.hostname} did not resolve in DNS`,
        }),
        weight: 2,
        source: 'observed',
        matched: [topUrl.hostname ?? topUrl.input].filter(Boolean) as string[],
        confidence: 0.7,
      });
    }
  }

  // ---- External intelligence ---------------------------------------------
  if (intelMatched(intel)) {
    const match = intel.find((i) => i.status === 'match');
    evidence.push({
      id: `intel-${evidence.length}`,
      category: 'intel',
      label: RULE_LABEL.intel_match?.[language] ?? 'Threat-intelligence match',
      explanation: fill(CATEGORY_EXPLAIN.intel?.[language] ?? '', { match: match?.detail ?? 'external blocklist' }),
      weight: 6,
      source: 'external',
      matched: primaryUrl?.hostname ? [primaryUrl.hostname] : [],
      confidence: 0.95,
    });
  }
  if (primaryUrl) {
    if (primaryUrl.dns.status === 'resolved') {
      intel.push({
        provider: 'dns',
        status: 'info',
        detail: `Resolved to ${primaryUrl.dns.addresses.length} public address(es). No page content was requested.`,
        checkedAt: new Date().toISOString(),
      });
    } else if (primaryUrl.dns.status !== 'skipped') {
      intel.push({
        provider: 'dns',
        status: 'unavailable',
        detail: primaryUrl.dns.note,
        checkedAt: new Date().toISOString(),
      });
    }
    if (primaryUrl.tls.status !== 'skipped') {
      intel.push({
        provider: 'tls',
        status: primaryUrl.tls.status === 'valid' ? 'info' : 'unavailable',
        detail: primaryUrl.tls.note,
        checkedAt: new Date().toISOString(),
      });
    }
  }

  // ---- AI semantic layer --------------------------------------------------
  let ai: AiDetail = { status: config.gemini.apiKey ? 'disabled' : 'unavailable' };
  let aiData: Awaited<ReturnType<typeof runAiAnalysis>>['data'];
  if (opts.enableAi !== false && config.gemini.apiKey) {
    const urlFacts = urlReports.flatMap((r) =>
      r.checks.filter((c) => c.weight > 0).map((c) => `${c.label}: ${c.detail}`),
    );
    const aiResult = await runAiAnalysis({
      kind,
      language,
      text: normalized.normalized,
      heuristics: hits.map((h) => ({ ruleId: h.ruleId, category: h.category, weight: h.weight, matched: h.matched })),
      urlFacts: urlFacts.slice(0, 6),
      emailFacts: emailReport ? emailReport.mismatches.slice(0, 6) : [],
      intelFacts: intel.map((i) => `${i.provider}: ${i.status} — ${i.detail}`),
      ocr: Boolean(opts.ocr),
    });
    ai = {
      status: aiResult.status === 'used' ? 'used' : aiResult.status === 'unavailable' ? 'unavailable' : 'error',
      model: aiResult.model,
      note: aiResult.note,
      interpretation: aiResult.data?.interpretation,
      latencyMs: aiResult.latencyMs,
    };
    aiData = aiResult.data;

    if (aiResult.status === 'used' && aiResult.data) {
      for (const item of aiResult.data.evidence) {
        if (evidence.length >= MAX_EVIDENCE) break;
        evidence.push({
          id: `ai-${evidence.length}`,
          category: 'ai',
          label: RULE_LABEL.ai_interpretation?.[language] ?? 'AI interpretation',
          explanation: item.reason,
          weight: 3,
          source: 'ai',
          matched: [item.quote.slice(0, 140)],
          confidence: 0.8,
        });
      }
    }
  } else if (!config.gemini.apiKey) {
    ai = { status: 'unavailable', note: 'GEMINI_API_KEY is not configured on this server.' };
  } else {
    ai = { status: 'disabled', note: 'AI analysis was disabled for this request.' };
  }

  const aiScore = ai.status === 'used' && aiData ? aiData.riskScore : null;

  // ---- Risk ---------------------------------------------------------------
  const scoringHits = kind === 'url' ? [] : hits;
  const risk = computeRisk({
    hits: scoringHits,
    urlScore,
    intelMatch: intelMatched(intel),
    aiScore,
    kind,
    benignSignals,
  });

  const confidenceResult = confidenceFor(
    evidence.filter((e) => e.source !== 'ai').length,
    ai.status === 'used',
    normalized.normalized.length,
    kind,
    intel.some((i) => i.status === 'clean' || i.status === 'match'),
  );

  const topEvidence = [...evidence].sort((a, b) => b.weight - a.weight)[0];
  const categories = new Set(evidence.map((e) => e.category));
  const summary =
    evidence.length === 0
      ? SUMMARY_CLEAN[language]
      : fill(SUMMARY[language], {
          count: evidence.length,
          categories: Math.max(1, categories.size),
          top: topEvidence?.label ?? (TECHNIQUE_NAME[topEvidence?.category ?? '']?.[language] ?? 'suspicious pattern'),
        });

  const reasoning: string[] = [];
  const prefix = REASONING_PREFIX[language];
  for (const item of evidence.filter((e) => e.source !== 'ai').slice(0, 5)) {
    reasoning.push(
      `${prefix[item.source === 'external' ? 'external' : item.source === 'observed' ? 'observed' : 'heuristic']}: ${item.label}` +
        (item.matched.length ? ` — ${item.matched.slice(0, 2).join(', ').slice(0, 120)}` : ''),
    );
  }
  if (benignSignals.includes('otp_warning')) {
    reasoning.push(
      {
        en: 'Observed: the message tells you not to share the OTP, which matches legitimate bank notifications.',
        hi: 'देखा गया: संदेश ओटीपी साझा न करने को कहता है, जो असली बैंक सूचनाओं जैसा है।',
        te: 'గమనించినది: సందేశం OTP పంచుకోవద్దని చెబుతోంది, ఇది నిజమైన బ్యాంకు నోటిఫికేషన్లను పోలి ఉంటుంది.',
      }[language],
    );
  }
  if (ai.status === 'used' && ai.interpretation) {
    reasoning.push(`${prefix.ai}: ${ai.interpretation}`);
  }
  for (const adjustment of risk.adjustments) reasoning.push(`Scoring: ${adjustment}`);

  const techniqueMap = new Map<string, Technique>();
  for (const item of evidence) {
    const name =
      item.category === 'ai'
        ? 'AI semantic analysis'
        : TECHNIQUE_NAME[item.category]?.[language] ?? item.label;
    if (!techniqueMap.has(item.category)) {
      techniqueMap.set(item.category, {
        id: item.category,
        name,
        explanation: item.explanation,
      });
    }
  }
  if (aiData) {
    for (const t of aiData.techniques) {
      techniqueMap.set(`ai:${t.name}`, { id: `ai:${t.name}`, name: t.name, explanation: t.explanation });
    }
  }

  const actionSet = new Set<string>([...ACTIONS[risk.level][language]]);
  const techniqueOrder = [...new Set(evidence.map((e) => e.category))];
  for (const cat of techniqueOrder) {
    const action = TECHNIQUE_ACTIONS[cat]?.[language];
    if (action) actionSet.add(action);
    if (actionSet.size >= 8) break;
  }
  if (aiData && ai.status === 'used') {
    for (const a of aiData.actions.slice(0, 2)) actionSet.add(a);
  }
  if (kind === 'url' && risk.score >= 55) {
    actionSet.add(
      {
        en: 'Do not open this link or enter any details on the page.',
        hi: 'इस लिंक को न खोलें और पेज पर कोई जानकारी न भरें।',
        te: 'ఈ లింక్ను తెరవవద్దు, పేజీలో ఏ వివరాలు నమోదు చేయవద్దు.',
      }[language],
    );
  }

  const limitations = new Set<string>([LIMITATIONS.base![language]]);
  if (kind === 'url') limitations.add(LIMITATIONS.urlOnly![language]);
  if (kind === 'screenshot') limitations.add(LIMITATIONS.screenshot![language]);
  if (kind === 'email') limitations.add(LIMITATIONS.email![language]);
  if (kind !== 'url' && urlReports.length > 0) limitations.add(LIMITATIONS.embeddedLinks![language]);
  if (normalized.truncated) limitations.add(LIMITATIONS.truncated![language]);
  if (ai.status === 'unavailable') limitations.add(LIMITATIONS.aiMissing![language]);
  if (ai.status === 'error') limitations.add(LIMITATIONS.aiFailed![language]);
  if (kind === 'url' && !intel.some((i) => i.status === 'clean' || i.status === 'match')) {
    limitations.add(LIMITATIONS.intelMissing![language]);
  }
  if (kind === 'url' && primaryUrl?.dns.status !== 'resolved') {
    limitations.add(LIMITATIONS.dnsUnverified![language]);
  }
  if (aiData && ai.status === 'used') {
    for (const l of aiData.limitations.slice(0, 2)) limitations.add(l);
  }

  const aiClean: AiDetail = {
    status: ai.status,
    model: ai.model,
    note: ai.note,
    interpretation: ai.interpretation,
    latencyMs: ai.latencyMs,
  };

  return {
    id: randomUUID(),
    kind,
    createdAt: new Date().toISOString(),
    language,
    detectedLanguage: detection.language,
    romanized: detection.romanized,
    verdict: VERDICT[risk.level][language],
    riskScore: risk.score,
    riskLevel: risk.level,
    confidence: confidenceResult.confidence,
    confidenceRationale: fill(CONFIDENCE_TEXT[language], {
      evidence: evidence.filter((e) => e.source !== 'ai').length,
      ai: ai.status === 'used' ? 'used' : 'not used',
    }),
    summary,
    evidence: evidence.slice(0, MAX_EVIDENCE),
    techniques: [...techniqueMap.values()].slice(0, 10),
    reasoning: reasoning.slice(0, 12),
    actions: [...actionSet].slice(0, 8),
    limitations: [...limitations].slice(0, 7),
    intel,
    ai: aiClean,
    scoring: {
      ruleWeight: risk.ruleWeight,
      baseScore: risk.heuristic,
      urlRisk: risk.urlRisk,
      aiScore,
      finalScore: risk.score,
      formula: fill(FORMULA_TEXT[language], { weight: risk.ruleWeight }),
      thresholds: thresholdTable(),
      adjustments: risk.adjustments,
    },
    url: primaryUrl,
    email: emailReport,
    ocr: opts.ocr,
    inputPreview: maskSensitive(previewOf(opts.text, 220)),
    inputTruncated: normalized.truncated,
  };
}

const REPORT_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isReportId(id: string): boolean {
  return REPORT_ID_RE.test(id);
}
