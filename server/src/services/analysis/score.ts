import type { RiskLevel, ScanKind } from '../../types.js';
import type { RuleHit } from './rules.js';

export interface RiskInput {
  hits: RuleHit[];
  urlScore: number;
  intelMatch: boolean;
  aiScore: number | null;
  kind: ScanKind;
  benignSignals: string[];
}

export interface RiskComputation {
  score: number;
  level: RiskLevel;
  heuristic: number;
  ruleWeight: number;
  urlRisk: number;
  aiScore: number | null;
  adjustments: string[];
}

export function levelFor(score: number): RiskLevel {
  if (score >= 85) return 'critical';
  if (score >= 55) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

const THRESHOLDS = { low: '0–24', medium: '25–54', high: '55–84', critical: '85–100' } as const;

export function thresholdTable(): Record<RiskLevel, string> {
  return { ...THRESHOLDS };
}

function logistic(weight: number): number {
  return 100 / (1 + Math.exp(-(weight - 7) / 2.8));
}

export function computeRisk(input: RiskInput): RiskComputation {
  const unique = new Map<string, RuleHit>();
  for (const hit of input.hits) {
    const existing = unique.get(hit.ruleId);
    if (!existing || hit.weight > existing.weight) unique.set(hit.ruleId, hit);
  }
  const hits = [...unique.values()];
  const ruleWeight = Math.min(30, hits.reduce((sum, h) => sum + h.weight, 0));
  const base = Math.round(Math.min(99, Math.max(3, logistic(ruleWeight))));
  const adjustments: string[] = [];

  let score: number;
  if (input.kind === 'url') {
    score = input.urlScore;
    adjustments.push(`URL checks produced a structural risk score of ${input.urlScore}/100.`);
  } else if (input.urlScore >= 60) {
    score = Math.max(base, Math.round(input.urlScore * 0.9));
    adjustments.push(`Strong link evidence raised the score to ${score} (link score ${input.urlScore}).`);
  } else {
    score = Math.max(base, Math.round(base * 0.8 + input.urlScore * 0.2));
    if (input.urlScore > 0) {
      adjustments.push(`Link checks contributed ${input.urlScore}/100 to the final score.`);
    }
  }
  const heuristic = score;

  const categories = new Set(hits.map((h) => h.category));
  const hasStrongCredential = hits.some(
    (h) => h.category === 'credentials' && ['otp_request', 'card_financial', 'credential_harvest'].includes(h.ruleId) && h.weight >= 5,
  );

  if (hasStrongCredential && (categories.has('payment') || categories.has('link'))) {
    score = Math.max(score, 75);
    adjustments.push('Credential request combined with a payment or link signal: floor of 75 applied.');
  }

  if (input.intelMatch) {
    score = Math.max(score, 92);
    adjustments.push('A threat-intelligence provider returned an explicit match: floor of 92 applied.');
  }

  if (input.benignSignals.includes('otp_warning')) {
    adjustments.push('The text warns the recipient not to share the OTP, which matches legitimate bank notifications; the OTP rule was down-weighted.');
  }

  const nonFormat = hits.filter((h) => h.ruleId !== 'format_anomaly');
  if (nonFormat.length === 0 && hits.length > 0) {
    score = Math.min(score, 15);
    adjustments.push('Only formatting anomalies were found, which are weak evidence; score capped at 15.');
  }

  if (hits.length === 0 && input.urlScore < 15) {
    adjustments.push('No documented rule matched and link checks were neutral.');
  }

  if (input.aiScore !== null) {
    const blended = Math.round(heuristic * 0.65 + input.aiScore * 0.35);
    adjustments.push(`AI score ${input.aiScore} blended 35/65 with the rule score ${heuristic}.`);
    score = blended;
    if (hasStrongCredential) {
      score = Math.max(score, 70);
      adjustments.push('Guardrail: strong credential-harvesting evidence keeps the score at or above 70.');
    }
    if (input.intelMatch) score = Math.max(score, 90);
    if (heuristic >= 70) {
      score = Math.max(score, Math.min(heuristic, 85));
      adjustments.push('Guardrail: strong observed evidence prevents the AI interpretation from lowering the score below the rule engine.');
    }
    if (input.aiScore >= 85 && heuristic >= 40) {
      score = Math.max(score, input.aiScore - 8);
      adjustments.push('Guardrail: a very high AI score with corroborating evidence is preserved.');
    }
  }

  score = Math.round(Math.min(99, Math.max(2, score)));
  return {
    score,
    level: levelFor(score),
    heuristic,
    ruleWeight,
    urlRisk: input.urlScore,
    aiScore: input.aiScore,
    adjustments,
  };
}

export function confidenceFor(
  evidenceCount: number,
  aiUsed: boolean,
  textLength: number,
  kind: ScanKind,
  intelVerified: boolean,
): { confidence: number; rationaleKey: string } {
  let confidence = 52;
  confidence += Math.min(28, evidenceCount * 4);
  if (aiUsed) confidence += 10;
  if (intelVerified) confidence += 5;
  if (textLength < 40) confidence -= 12;
  if (kind === 'url') confidence += 5;
  if (kind === 'screenshot') confidence -= 4;
  if (evidenceCount === 0) confidence -= 6;
  const clamp = Math.max(25, Math.min(95, Math.round(confidence)));
  return { confidence: clamp, rationaleKey: `${evidenceCount}|${aiUsed ? 'ai' : 'no-ai'}` };
}
