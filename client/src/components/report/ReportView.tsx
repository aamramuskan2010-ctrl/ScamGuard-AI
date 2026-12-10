import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileJson,
  Fingerprint,
  Globe,
  Info,
  Languages,
  Lock,
  MailWarning,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
} from '../icons';
import { Badge, Card, CopyButton, Meter, ProgressRing, Button } from '../ui';
import { cn, formatDate, KIND_META, RISK_META, SOURCE_META } from '../../lib/format';
import { historyApi } from '../../lib/api';
import type { AnalysisReport, EvidenceItem } from '../../lib/types';

const LANGUAGE_NAME: Record<string, string> = { en: 'English', hi: 'हिन्दी', te: 'తెలుగు', mixed: 'Mixed' };

function SectionCard({
  title,
  description,
  icon,
  children,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('p-5 sm:p-6', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          {icon ? <span className="mt-0.5 text-blue-300">{icon}</span> : null}
          <div>
            <h3 className="text-base font-semibold text-white">{title}</h3>
            {description ? <p className="mt-0.5 text-xs text-slate-400">{description}</p> : null}
          </div>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

function SourceBadge({ source }: { source: EvidenceItem['source'] }) {
  const meta = SOURCE_META[source] ?? SOURCE_META.heuristic!;
  return <span className={cn('badge border', meta.className)}>{meta.label}</span>;
}

function AIStatusPanel({ report }: { report: AnalysisReport }) {
  const { ai } = report;
  if (ai.status === 'used') {
    return (
      <div className="rounded-xl border border-fuchsia-400/25 bg-fuchsia-500/10 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className="h-4 w-4 text-fuchsia-300" />
          <span className="text-sm font-semibold text-fuchsia-200">AI interpretation active</span>
          <Badge tone="violet">{ai.model ?? 'Gemini'}</Badge>
          {ai.latencyMs ? <span className="text-[0.7rem] text-slate-400">{ai.latencyMs} ms</span> : null}
        </div>
        {ai.interpretation ? <p className="mt-2 text-sm leading-relaxed text-slate-200">{ai.interpretation}</p> : null}
        <p className="mt-2 text-[0.7rem] leading-relaxed text-fuchsia-200/70">
          AI evidence is shown separately and only accepted when its quote matches the submitted text. Rule evidence remains the primary basis.
        </p>
      </div>
    );
  }
  const copy =
    ai.status === 'disabled'
      ? 'The AI layer was turned off for this scan. Results come entirely from the deterministic rule engine.'
      : ai.status === 'error'
        ? 'The AI layer could not complete this request, so the result relies only on the rule engine. This is not a failure of the scan.'
        : 'No AI model is configured on this server. All findings below come from the deterministic rule engine and documented URL checks.';
  return (
    <div className="rounded-xl border border-sky-400/20 bg-sky-500/10 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Info className="h-4 w-4 text-sky-300" />
        <span className="text-sm font-semibold text-sky-200">
          {ai.status === 'unavailable' ? 'AI layer unavailable' : ai.status === 'error' ? 'AI layer error — rules used instead' : 'AI layer disabled'}
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-sky-100/80">{ai.note ?? copy}</p>
      {ai.status === 'unavailable' ? <p className="mt-1 text-[0.7rem] text-sky-200/60">{copy}</p> : null}
    </div>
  );
}

function EvidenceCard({ item, index }: { item: EvidenceItem; index: number }) {
  return (
    <div className="rounded-xl border border-white/8 bg-navy-900/40 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white/5 text-[0.7rem] font-bold text-slate-400">
          {index + 1}
        </span>
        <SourceBadge source={item.source} />
        <span className="text-[0.68rem] font-medium uppercase tracking-wider text-slate-500">{item.category.replace(/_/g, ' ')}</span>
        <span className="ml-auto text-[0.68rem] text-slate-500">weight {item.weight} · {Math.round(item.confidence * 100)}%</span>
      </div>
      <p className="mt-2.5 text-sm font-semibold text-white">{item.label}</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">{item.explanation}</p>
      {item.matched.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {item.matched.map((match, i) => (
            <span key={`${match}-${i}`} className="max-w-full truncate rounded-md border border-white/10 bg-black/20 px-2 py-1 text-[0.7rem] text-slate-400">
              {match}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Collapsible({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-white/8 bg-navy-900/40">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="text-sm font-semibold text-slate-200">{title}</span>
        <ChevronDown className={cn('h-4 w-4 text-slate-400 transition', open && 'rotate-180')} />
      </button>
      {open ? <div className="border-t border-white/5 px-4 py-3.5">{children}</div> : null}
    </div>
  );
}

export function ReportView({
  report,
  saved,
  onReset,
}: {
  report: AnalysisReport;
  saved?: boolean;
  onReset?: () => void;
}) {
  const risk = RISK_META[report.riskLevel];
  const kind = KIND_META[report.kind];
  const isHighRisk = report.riskLevel === 'high' || report.riskLevel === 'critical';

  return (
    <div className="space-y-5">
      {/* Verdict header */}
      <Card className={cn('relative overflow-hidden p-5 sm:p-7', risk.glow)}>
        <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: `radial-gradient(600px 220px at 90% 0%, ${risk.hex}22, transparent 70%)` }} />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-5">
            <ProgressRing value={report.riskScore} color={risk.hex} size={128} stroke={10}>
              <span className="text-3xl font-bold text-white">{report.riskScore}</span>
              <span className="text-[0.65rem] font-medium uppercase tracking-wider text-slate-400">of 100</span>
            </ProgressRing>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn('badge border', risk.bg, risk.border, risk.text)}>{risk.label}</span>
                <Badge tone="blue">{kind.label}</Badge>
                {saved ? (
                  <span className="badge border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> Saved
                  </span>
                ) : null}
              </div>
              <h2 className="mt-2.5 text-xl font-bold leading-tight text-white sm:text-2xl">{report.verdict}</h2>
              <p className="mt-1 text-sm text-slate-300">{report.summary}</p>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-2 md:ml-auto md:w-64">
            <Stat label="Confidence" value={`${report.confidence}%`} />
            <Stat label="Signals" value={String(report.evidence.length)} />
            <Stat label="Language" value={LANGUAGE_NAME[report.language] ?? report.language.toUpperCase()} />
          </div>
        </div>

        <div className="relative mt-5 flex flex-wrap items-center gap-2 text-[0.7rem] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Fingerprint className="h-3.5 w-3.5" /> {report.id.slice(0, 8)}
          </span>
          <span className="text-slate-600">·</span>
          <span>{formatDate(report.createdAt)}</span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1">
            <Languages className="h-3.5 w-3.5" /> detected: {LANGUAGE_NAME[report.detectedLanguage] ?? report.detectedLanguage}
            {report.romanized ? ' (romanized)' : ''}
          </span>
          {report.inputTruncated ? (
            <>
              <span className="text-slate-600">·</span>
              <span className="text-amber-300">input truncated for analysis</span>
            </>
          ) : null}
          <div className="ml-auto flex flex-wrap gap-2">
            <CopyButton value={`${report.verdict}\nRisk ${report.riskScore}/100 (${report.riskLevel})\n${report.summary}\n\n${report.evidence.map((e) => `• ${e.label}`).join('\n')}`} label="Copy summary" />
            {saved ? (
              <>
                <a href={historyApi.exportUrl(report.id, 'pdf')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-blue-400/40 hover:text-white">
                  <Download className="h-3.5 w-3.5" /> PDF
                </a>
                <a href={historyApi.exportUrl(report.id, 'json')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-blue-400/40 hover:text-white">
                  <FileJson className="h-3.5 w-3.5" /> JSON
                </a>
              </>
            ) : null}
            {onReset ? (
              <Button variant="ghost" size="sm" onClick={onReset} className="text-xs">
                Scan another
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {isHighRisk ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-400/25 bg-red-500/10 p-4 sm:flex-row sm:items-center">
          <ShieldAlert className="h-6 w-6 shrink-0 text-red-300" />
          <div className="flex-1 text-sm text-red-100">
            <p className="font-semibold">Treat this as dangerous. Do not act on it.</p>
            <p className="mt-0.5 text-xs text-red-200/80">
              If you already lost money in India, call your bank now, report at cybercrime.gov.in or dial <span className="font-bold">1930</span>.
            </p>
          </div>
          <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="btn btn-danger shrink-0 text-xs">
            <ExternalLink className="h-3.5 w-3.5" /> Report now
          </a>
        </div>
      ) : null}

      <AIStatusPanel report={report} />

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-5">
          <SectionCard
            title="Evidence and explanation"
            description="Every finding is traceable to an observed pattern, a documented heuristic, an external lookup, or a verified AI quote."
            icon={<Target className="h-4 w-4" />}
            action={<Badge tone="blue">{report.evidence.length} findings</Badge>}
          >
            {report.evidence.length === 0 ? (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-4">
                <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-300" />
                <div>
                  <p className="text-sm font-semibold text-emerald-200">No documented scam indicators were found.</p>
                  <p className="mt-1 text-xs text-emerald-100/70">
                    This is not a guarantee of safety. Stay cautious with any request for money, codes or personal data.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {report.evidence.map((item, i) => (
                  <EvidenceCard key={item.id} item={item} index={i} />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Scam techniques identified" description="Named tactics make the manipulation easier to recognise next time." icon={<ShieldAlert className="h-4 w-4" />}>
            {report.techniques.length === 0 ? (
              <p className="text-sm text-slate-400">No specific technique was identified.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {report.techniques.map((t) => (
                  <div key={t.id} className="rounded-xl border border-white/8 bg-navy-900/40 p-3.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-500/15 text-violet-300">
                        <Swords className="h-3.5 w-3.5" />
                      </span>
                      <p className="text-sm font-semibold text-white">{t.name}</p>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{t.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="What to do next" description="Practical steps ordered by urgency." icon={<CheckCircle2 className="h-4 w-4" />}>
            <ol className="space-y-2.5">
              {report.actions.map((action, i) => (
                <li key={`${action}-${i}`} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-blue-400/30 bg-blue-500/10 text-[0.7rem] font-bold text-blue-300">
                    {i + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-slate-200">{action}</span>
                </li>
              ))}
            </ol>
            {isHighRisk ? (
              <div className="mt-4 rounded-xl border border-red-400/20 bg-red-500/10 p-3.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-red-200">
                  <PhoneCall className="h-4 w-4" /> India — if money was lost
                </p>
                <p className="mt-1 text-xs leading-relaxed text-red-100/80">
                  Call your bank first to block the account/card, then report at{' '}
                  <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="underline">
                    cybercrime.gov.in
                  </a>{' '}
                  or dial <span className="font-bold">1930</span>. Keep transaction IDs and screenshots.
                </p>
              </div>
            ) : null}
          </SectionCard>
        </div>

        <div className="space-y-5">
          <SectionCard title="Trust and confidence" icon={<BadgeCheck className="h-4 w-4" />}>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Assessment confidence</span>
              <span className="font-semibold text-white">{report.confidence}%</span>
            </div>
            <Meter value={report.confidence} className="mt-2" color="linear-gradient(90deg,#38bdf8,#8b5cf6)" />
            <p className="mt-2 text-xs leading-relaxed text-slate-400">{report.confidenceRationale}</p>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-[0.7rem] text-slate-500">
                <span>Rule contribution</span>
                <span>weight {report.scoring.ruleWeight}</span>
              </div>
              <Meter value={Math.min(100, report.scoring.ruleWeight * 3.33)} />
              {report.scoring.aiScore !== null ? (
                <>
                  <div className="flex items-center justify-between text-[0.7rem] text-slate-500">
                    <span>AI score (blended 35%)</span>
                    <span>{report.scoring.aiScore}/100</span>
                  </div>
                  <Meter value={report.scoring.aiScore} color="linear-gradient(90deg,#a855f7,#ec4899)" />
                </>
              ) : null}
              {report.scoring.urlRisk > 0 ? (
                <>
                  <div className="flex items-center justify-between text-[0.7rem] text-slate-500">
                    <span>Link structural risk</span>
                    <span>{report.scoring.urlRisk}/100</span>
                  </div>
                  <Meter value={report.scoring.urlRisk} color="linear-gradient(90deg,#f59e0b,#ef4444)" />
                </>
              ) : null}
            </div>
          </SectionCard>

          <SectionCard title="Reasoning trail" description="How the conclusion was reached." icon={<CircleHelp className="h-4 w-4" />}>
            <ol className="space-y-2">
              {report.reasoning.map((line, i) => (
                <li key={`${line}-${i}`} className="flex gap-2 text-xs leading-relaxed text-slate-400">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-blue-400" />
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </SectionCard>

          <SectionCard title="Limitations" description="What this assessment cannot tell you." icon={<AlertTriangle className="h-4 w-4" />}>
            <ul className="space-y-2">
              {report.limitations.map((l, i) => (
                <li key={`${l}-${i}`} className="flex gap-2 text-xs leading-relaxed text-amber-100/80">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                  <span>{l}</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>

      {report.url ? (
        <SectionCard title="URL analysis detail" description="Structural inspection performed without opening the page." icon={<Globe className="h-4 w-4" />}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Normalised URL" value={report.url.normalizedUrl ?? report.url.input} mono />
            <Detail label="Hostname" value={report.url.hostname ?? '—'} mono />
            <Detail label="Registrable domain" value={report.url.registrableDomain ?? '—'} mono />
            <Detail label="Scheme" value={(report.url.scheme ?? '—').toUpperCase()} />
            <Detail label="DNS" value={`${report.url.dns.status}${report.url.dns.addresses.length ? ` · ${report.url.dns.addresses.length} addr` : ''}`} />
            <Detail label="TLS" value={report.url.tls.status} />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">{report.url.dns.note}</p>
          {report.url.tls.note ? <p className="mt-1 text-xs leading-relaxed text-slate-400">{report.url.tls.note}</p> : null}

          <div className="mt-4 space-y-2">
            {report.url.checks.map((check) => (
              <div key={check.id} className="flex items-start gap-2.5 rounded-lg border border-white/6 bg-navy-900/40 px-3 py-2.5">
                <span
                  className={cn(
                    'mt-1 h-1.5 w-1.5 shrink-0 rounded-full',
                    check.weight === 0 ? 'bg-slate-500' : check.weight >= 4 ? 'bg-red-400' : check.weight >= 2 ? 'bg-amber-400' : 'bg-sky-400',
                  )}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-200">
                    {check.label} {check.weight > 0 ? <span className="font-normal text-slate-500">· weight {check.weight}</span> : null}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{check.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {report.email ? (
        <SectionCard title="Email header findings" description="Headers can be forged. They are treated as untrusted evidence." icon={<MailWarning className="h-4 w-4" />}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Detail label="From" value={report.email.from.address ?? 'unknown'} mono />
            <Detail label="Reply-To" value={report.email.replyTo.address ?? 'not set'} mono />
            <Detail label="Return-Path" value={report.email.returnPath ?? 'not set'} mono />
            <Detail label="Subject" value={report.email.subject} />
            <Detail label="SPF" value={report.email.authentication.spf ?? 'not present'} />
            <Detail label="DKIM" value={report.email.authentication.dkim ?? 'not present'} />
            <Detail label="DMARC" value={report.email.authentication.dmarc ?? 'not present'} />
            <Detail label="Received hops" value={String(report.email.receivedHops)} />
          </div>
          {report.email.mismatches.length > 0 ? (
            <ul className="mt-4 space-y-1.5">
              {report.email.mismatches.map((m, i) => (
                <li key={`${m}-${i}`} className="flex gap-2 text-xs leading-relaxed text-amber-100/80">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  {m}
                </li>
              ))}
            </ul>
          ) : null}
          {report.email.attachments.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {report.email.attachments.map((a) => (
                <span key={a.filename} className={cn('chip', a.risky ? 'border-red-400/30 text-red-300' : 'border-amber-400/30 text-amber-300')}>
                  <FileJson className="h-3 w-3" /> {a.filename}
                </span>
              ))}
            </div>
          ) : null}
        </SectionCard>
      ) : null}

      {report.intel.length > 0 || report.ocr ? (
        <SectionCard title="External signals and extraction" description="Third-party lookups and how the input was captured." icon={<Globe className="h-4 w-4" />}>
          {report.ocr ? (
            <div className="mb-3 rounded-xl border border-white/8 bg-navy-900/40 p-3.5">
              <p className="text-xs font-semibold text-slate-200">Screenshot OCR</p>
              <p className="mt-1 text-xs text-slate-400">
                Engine: {report.ocr.engine} · {report.ocr.charCount} characters extracted
                {report.ocr.confidence !== null ? ` · ${report.ocr.confidence}% average confidence` : ''}
              </p>
              <p className="mt-1 text-[0.7rem] text-slate-500">OCR can misread characters. Verify the original image for critical details.</p>
            </div>
          ) : null}
          <div className="space-y-2">
            {report.intel.map((finding, i) => (
              <div key={`${finding.provider}-${i}`} className="flex items-start gap-2.5 rounded-lg border border-white/6 bg-navy-900/40 px-3 py-2.5">
                <span
                  className={cn(
                    'badge border',
                    finding.status === 'match'
                      ? 'border-red-400/30 bg-red-500/10 text-red-300'
                      : finding.status === 'clean'
                        ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-slate-400/20 bg-white/5 text-slate-400',
                  )}
                >
                  {finding.status}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-200">{finding.provider}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{finding.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      ) : null}

      <SectionCard title="Scoring transparency" description="The exact inputs, thresholds and adjustments used." icon={<CircleHelp className="h-4 w-4" />}>
        <p className="text-xs leading-relaxed text-slate-400">{report.scoring.formula}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(['low', 'medium', 'high', 'critical'] as const).map((level) => (
            <div key={level} className={cn('rounded-lg border px-3 py-2', report.riskLevel === level ? cn(RISK_META[level].border, RISK_META[level].bg) : 'border-white/8 bg-navy-900/40')}>
              <p className={cn('text-[0.65rem] font-bold uppercase tracking-wide', RISK_META[level].text)}>{level}</p>
              <p className="text-xs text-slate-400">{report.scoring.thresholds[level]}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 space-y-1.5">
          {report.scoring.adjustments.map((adj, i) => (
            <p key={`${adj}-${i}`} className="text-xs text-slate-500">• {adj}</p>
          ))}
        </div>
        <Collapsible title={`Input preview${report.inputTruncated ? ' (truncated)' : ''}`}>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-400">{report.inputPreview}</pre>
        </Collapsible>
      </SectionCard>

      <p className="px-2 text-center text-[0.7rem] leading-relaxed text-slate-500">
        Automated assessment, not a legal or financial guarantee. Sensitive values are masked. Never share OTPs, PINs or passwords with anyone.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/8 bg-navy-950/40 px-3 py-2.5 text-center">
      <p className="truncate text-sm font-bold text-white">{value}</p>
      <p className="mt-0.5 truncate text-[0.6rem] font-medium uppercase tracking-wider text-slate-500">{label}</p>
    </div>
  );
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-lg border border-white/6 bg-navy-900/40 px-3 py-2.5">
      <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={cn('mt-0.5 break-words text-xs text-slate-200', mono && 'font-mono text-[0.7rem]')}>{value}</p>
    </div>
  );
}

export { Lock, ArrowUpRight, ClipboardCheck, Download };
