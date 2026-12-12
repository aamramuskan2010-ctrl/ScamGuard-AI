import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Eye,
  Fingerprint,
  Globe,
  GraduationCap,
  Languages,
  LayoutDashboard,
  Lock,
  MessageSquare,
  MessagesSquare,
  Quote,
  ScanLine,
  Shield,
  ShieldAlert,
  Sparkles,
  Target,
  Zap,
} from '../components/icons';
import { Button, Card, Input, InlineNote } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useLocale, LANGUAGE_LABELS } from '../context/LocaleContext';
import { useConfig } from '../context/ConfigContext';
import { cn } from '../lib/format';
import type { Language } from '../lib/types';

const FEATURES = [
  {
    icon: MessageSquare,
    title: 'Message scanner',
    body: 'Paste an SMS, WhatsApp or chat message. Detect urgency, OTP requests, fake prizes, threats and impersonation.',
    to: '/app/scan/message',
  },
  {
    icon: Globe,
    title: 'URL scanner',
    body: 'Inspect structure, lookalike domains, punycode, redirects and threat-intelligence records — without opening the page.',
    to: '/app/scan/url',
  },
  {
    icon: ShieldAlert,
    title: 'Email scanner',
    body: 'Upload an .eml file or paste headers. Check Reply-To mismatches, authentication results and risky attachments.',
    to: '/app/scan/email',
  },
  {
    icon: ScanLine,
    title: 'Screenshot scanner',
    body: 'Upload a screenshot and OCR extracts the text for analysis. OCR errors are disclosed, not hidden.',
    to: '/app/scan/screenshot',
  },
  {
    icon: Target,
    title: 'Offer scanner',
    body: 'Evaluate jobs, loans, lotteries, refunds and investment offers against known advance-fee and Ponzi patterns.',
    to: '/app/scan/offer',
  },
  {
    icon: MessagesSquare,
    title: 'Safety assistant',
    body: 'Ask what to do next. Guidance covers India-specific recovery steps with official sources linked.',
    to: '/app/assistant',
  },
];

const STEPS = [
  { title: 'Submit content', body: 'Paste text, a link, an email file or a screenshot. Nothing is executed or visited automatically.' },
  { title: 'Deterministic analysis', body: 'A documented rule engine extracts indicators and weights them with a transparent logistic formula.' },
  { title: 'Optional AI layer', body: 'When configured, Gemini adds semantic interpretation. Its quotes are verified against your text before being shown.' },
  { title: 'Explainable report', body: 'Get a 0–100 score, evidence with provenance, techniques, a reasoning trail and concrete next steps.' },
];

export function LandingPage() {
  const { user } = useAuth();
  const { locale, setLocale } = useLocale();
  const { config } = useConfig();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [langOpen, setLangOpen] = useState(false);

  const startScan = (e: FormEvent) => {
    e.preventDefault();
    navigate('/app/scan/message', { state: { draft } });
  };

  return (
    <div className="app-bg min-h-screen">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-navy-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-blue-900/40">
              <Shield className="h-5 w-5 text-white" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold text-white">ScamGuard AI</p>
              <p className="hidden text-[0.62rem] font-medium uppercase tracking-[0.16em] text-blue-300/80 sm:block">Detect. Explain. Protect.</p>
            </div>
          </Link>

          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Primary">
            <a href="#features" className="nav-link px-3 py-2 text-sm">Scanners</a>
            <a href="#how" className="nav-link px-3 py-2 text-sm">How it works</a>
            <a href="#explain" className="nav-link px-3 py-2 text-sm">Explainability</a>
            <Link to="/awareness" className="nav-link px-3 py-2 text-sm">Awareness</Link>
            <Link to="/emergency" className="nav-link px-3 py-2 text-sm">Emergency help</Link>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-blue-400/40"
                aria-haspopup="listbox"
                aria-expanded={langOpen}
              >
                <Languages className="h-3.5 w-3.5" /> {LANGUAGE_LABELS[locale].native}
              </button>
              {langOpen ? (
                <div className="glass-strong absolute right-0 z-50 mt-2 w-40 rounded-xl p-1 shadow-2xl" role="listbox">
                  {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                    <button
                      key={code}
                      onClick={() => {
                        setLocale(code);
                        setLangOpen(false);
                      }}
                      className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm', locale === code ? 'bg-blue-500/20 text-white' : 'text-slate-300 hover:bg-white/5')}
                    >
                      {LANGUAGE_LABELS[code].native}
                      <span className="text-[0.6rem] font-bold text-slate-500">{LANGUAGE_LABELS[code].code}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            {user ? (
              <Link to="/app" className="btn btn-primary px-3.5 py-2 text-xs">
                <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost hidden px-3.5 py-2 text-xs sm:inline-flex">Sign in</Link>
                <Link to="/register" className="btn btn-primary px-3.5 py-2 text-xs">
                  Get started <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 top-24 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl" />
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
            <div className="relative">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-3 py-1 text-[0.7rem] font-semibold text-blue-200">
                <Sparkles className="h-3.5 w-3.5" />
                Explainable scam detection · English · हिन्दी · తెలుగు
              </div>
              <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Know if it&apos;s a scam.
                <br />
                <span className="text-gradient">Know exactly why.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
                ScamGuard AI analyses messages, links, emails, screenshots and offers with a transparent rule engine — plus an optional AI layer.
                Every finding is labelled by source, so you can see what was observed, inferred or verified.
              </p>

              <form onSubmit={startScan} className="mt-7 max-w-xl">
                <div className="glass flex flex-col gap-2 rounded-2xl p-2 sm:flex-row">
                  <Input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Paste a suspicious message or link to begin…"
                    aria-label="Suspicious message to scan"
                    className="border-transparent bg-transparent focus:border-transparent focus:shadow-none"
                  />
                  <Button type="submit" className="shrink-0">
                    <ScanLine className="h-4 w-4" /> Analyse now
                  </Button>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[0.7rem] text-slate-500">
                  <Lock className="h-3 w-3" /> No URL is opened automatically. Sensitive values are masked.
                </p>
              </form>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Evidence provenance</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Deterministic scoring</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> India-aware guidance</span>
              </div>
            </div>

            {/* Live status card */}
            <div className="relative">
              <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-blue-500/20 via-transparent to-violet-600/20 blur-2xl" />
              <Card className="relative overflow-hidden p-0">
                <div className="flex items-center justify-between border-b border-white/5 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                    <span className="text-xs font-semibold text-slate-200">Engine status</span>
                  </div>
                  <span className="text-[0.65rem] font-medium uppercase tracking-wider text-slate-500">live</span>
                </div>
                <div className="space-y-3 p-5">
                  <StatusRow label="Rule engine" detail="26 documented rules · always on" ok />
                  <StatusRow
                    label="AI layer"
                    detail={config ? (config.aiConfigured ? `${config.aiModel} configured` : 'No model configured — rules only') : 'Checking configuration…'}
                    ok={Boolean(config?.aiConfigured)}
                    neutral={!config?.aiConfigured}
                  />
                  <StatusRow
                    label="Threat intelligence"
                    detail={
                      config
                        ? `${config.threatIntel.safeBrowsing ? 'Safe Browsing' : 'Safe Browsing off'} · ${config.threatIntel.urlhaus ? 'URLhaus on' : 'URLhaus off'}`
                        : 'Checking configuration…'
                    }
                    ok={Boolean(config?.threatIntel.safeBrowsing || config?.threatIntel.urlhaus)}
                    neutral
                  />
                  <StatusRow
                    label="Screenshot OCR"
                    detail={config ? (config.ocrEnabled ? 'Tesseract ready' : 'Disabled on this server') : 'Checking configuration…'}
                    ok={Boolean(config?.ocrEnabled)}
                    neutral={!config?.ocrEnabled}
                  />
                  <div className="divider my-1" />
                  <p className="text-[0.72rem] leading-relaxed text-slate-500">
                    <Fingerprint className="mr-1 inline h-3.5 w-3.5 text-blue-400" />
                    Scoring is published: a logistic mapping of rule weights, with URL risk and AI scores blended under documented guardrails.
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mb-9 max-w-2xl">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-blue-300">Five scanners, one standard of evidence</p>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Cover the channels scammers actually use</h2>
            <p className="mt-2 text-sm text-slate-400">Every scanner produces the same structured, auditable report format.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Link key={f.title} to={f.to} className="group">
                <Card className="glass-hover h-full p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-400/20 bg-gradient-to-br from-blue-500/15 to-violet-600/15 text-blue-300 transition group-hover:text-white">
                    <f.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 flex items-center gap-1.5 text-base font-semibold text-white">
                    {f.title}
                    <ChevronRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-blue-300" />
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{f.body}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="border-y border-white/5 bg-navy-950/40">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="mb-9 max-w-2xl">
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-violet-300">Transparent by construction</p>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">From raw content to an explainable verdict</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, i) => (
                <div key={step.title} className="relative rounded-2xl border border-white/8 bg-navy-900/40 p-5">
                  <span className="text-3xl font-bold text-white/10">0{i + 1}</span>
                  <h3 className="mt-2 text-sm font-semibold text-white">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{step.body}</p>
                  {i < STEPS.length - 1 ? <ChevronRight className="absolute -right-3 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-slate-600 lg:block" /> : null}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Explainability */}
        <section id="explain" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-blue-300">No black boxes</p>
              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Four evidence sources, always labelled</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                ScamGuard never invents findings. If a check could not run — because a key is missing, a lookup timed out, or DNS failed — the
                report says so instead of guessing.
              </p>
              <ul className="mt-5 space-y-2.5">
                <SourceRow tone="observed" title="Observed" body="Directly present in your text or parsed email headers." />
                <SourceRow tone="heuristic" title="Heuristic" body="A documented pattern, such as urgency plus a credential request." />
                <SourceRow tone="external" title="External" body="A third-party blocklist result, timestamped and attributable." />
                <SourceRow tone="ai" title="AI" body="An interpretation whose quoted evidence was verified against your content." />
              </ul>
            </div>
            <Card className="p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Quote className="h-4 w-4 text-violet-300" /> What a report contains
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Target, label: 'Risk score 0–100', body: 'With Low/Medium/High/Critical thresholds.' },
                  { icon: BadgeCheck, label: 'Confidence', body: 'Separate from risk, with a stated rationale.' },
                  { icon: BookOpen, label: 'Techniques', body: 'Named tactics explained in plain language.' },
                  { icon: ShieldAlert, label: 'Limitations', body: 'What the scan could not verify.' },
                  { icon: Fingerprint, label: 'Provenance', body: 'Every signal tagged by source.' },
                  { icon: Zap, label: 'Actions', body: 'Ordered, practical next steps.' },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-white/8 bg-navy-900/40 p-3.5">
                    <item.icon className="h-4 w-4 text-blue-300" />
                    <p className="mt-2 text-xs font-semibold text-white">{item.label}</p>
                    <p className="mt-0.5 text-[0.7rem] leading-relaxed text-slate-500">{item.body}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <InlineNote>
                  Example: the score is <span className="font-semibold">not</span> a probability. It is a calibrated risk index derived from rule weights, link structure and — when available — a verified AI score.
                </InlineNote>
              </div>
            </Card>
          </div>
        </section>

        {/* India + CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="overflow-hidden rounded-3xl border border-red-400/20 bg-gradient-to-br from-red-500/10 via-navy-900/60 to-violet-600/10 p-6 sm:p-9">
            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
              <div>
                <div className="flex items-center gap-2 text-red-300">
                  <ShieldAlert className="h-5 w-5" />
                  <p className="text-[0.7rem] font-bold uppercase tracking-[0.16em]">If money was already lost</p>
                </div>
                <h2 className="mt-2 text-2xl font-bold text-white">Speed matters more than anything else</h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
                  In India, call your bank immediately to block the account or card, then report the financial fraud at cybercrime.gov.in or call
                  the national helpline 1930. Keep transaction IDs, screenshots and the sender&apos;s details.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="btn btn-danger text-xs">
                    cybercrime.gov.in <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a href="tel:1930" className="btn btn-ghost text-xs">
                    Call 1930
                  </a>
                  <Link to="/emergency" className="btn btn-ghost text-xs">
                    Full response directory <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
              <Card className="p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <GraduationCap className="h-4 w-4 text-violet-300" /> Learn the patterns
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  The awareness hub explains OTP fraud, lookalike domains, task scams and recovery fraud with a knowledge check.
                </p>
                <Link to="/awareness" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200">
                  Open awareness hub <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600">
              <Shield className="h-4 w-4 text-white" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">ScamGuard AI</p>
              <p className="text-[0.65rem] text-slate-500">Automated assessments are not guarantees.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
            <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="hover:text-slate-300">cybercrime.gov.in</a>
            <a href="https://www.rbi.org.in" target="_blank" rel="noopener noreferrer" className="hover:text-slate-300">RBI</a>
            <a href="https://www.sebi.gov.in" target="_blank" rel="noopener noreferrer" className="hover:text-slate-300">SEBI</a>
            <Link to="/awareness" className="hover:text-slate-300">Awareness</Link>
            <Link to="/emergency" className="hover:text-slate-300">Emergency directory</Link>
            <span className="text-slate-600">Helpline 1930</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function StatusRow({ label, detail, ok, neutral }: { label: string; detail: string; ok?: boolean; neutral?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/6 bg-navy-900/40 px-3.5 py-2.5">
      <span
        className={cn(
          'h-1.5 w-1.5 shrink-0 rounded-full',
          neutral ? 'bg-slate-500' : ok ? 'bg-emerald-400' : 'bg-amber-400',
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-slate-200">{label}</p>
        <p className="truncate text-[0.68rem] text-slate-500">{detail}</p>
      </div>
      <Eye className="h-3.5 w-3.5 text-slate-600" />
    </div>
  );
}

function SourceRow({ tone, title, body }: { tone: 'observed' | 'heuristic' | 'external' | 'ai'; title: string; body: string }) {
  const colors = {
    observed: 'bg-sky-400',
    heuristic: 'bg-violet-400',
    external: 'bg-red-400',
    ai: 'bg-fuchsia-400',
  };
  return (
    <li className="flex gap-3">
      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', colors[tone])} />
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs leading-relaxed text-slate-400">{body}</p>
      </div>
    </li>
  );
}
