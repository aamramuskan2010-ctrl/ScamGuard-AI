import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  Gift,
  GraduationCap,
  Heart,
  KeyRound,
  Lightbulb,
  ListChecks,
  Mail,
  Package,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  UserX,
  X,
} from '../components/icons';
import { Badge, Button, Card, EmptyState, Modal, ProgressRing, SectionHeading, Skeleton, Tabs } from '../components/ui';
import { educationApi, ApiError } from '../lib/api';
import { cn } from '../lib/format';
import type { Article, EducationPayload } from '../lib/types';

const ICON_MAP: Record<string, typeof Shield> = {
  Mail,
  Gift,
  Briefcase,
  TrendingUp,
  UserX,
  KeyRound,
  Package,
  Heart,
};

type TabId = 'learn' | 'quiz' | 'checklist' | 'resources';

export function AwarenessPage({ standalone = false }: { standalone?: boolean }) {
  const [data, setData] = useState<EducationPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>('learn');
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [articleLoading, setArticleLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    educationApi
      .all()
      .then((res) => mounted && setData(res))
      .catch((err) => mounted && setError(err instanceof ApiError ? err.message : 'Could not load awareness content.'))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  const openArticle = async (id: string) => {
    setArticleLoading(true);
    try {
      const res = await educationApi.article(id);
      setActiveArticle(res.article);
    } catch {
      setError('Could not open that article. Please try again.');
    } finally {
      setArticleLoading(false);
    }
  };

  const content = (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-500/20 to-blue-600/20 text-violet-300">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-violet-300">Awareness hub</p>
            <h1 className="mt-0.5 text-2xl font-bold text-white sm:text-3xl">Learn the patterns, not just the verdict</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              Short, practical guides on how scams work in India — plus a knowledge check and an official-links directory.
            </p>
          </div>
        </div>
        {standalone ? (
          <Link to="/" className="btn btn-ghost text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        ) : (
          <Link to="/app/scan/message" className="btn btn-ghost text-xs">
            <Shield className="h-3.5 w-3.5" /> Scan something
          </Link>
        )}
      </div>

      <Tabs
        tabs={[
          { id: 'learn', label: 'Guides', icon: <BookOpen className="h-3.5 w-3.5" /> },
          { id: 'quiz', label: 'Knowledge check', icon: <CircleHelp className="h-3.5 w-3.5" /> },
          { id: 'checklist', label: 'Safety checklist', icon: <ListChecks className="h-3.5 w-3.5" /> },
          { id: 'resources', label: 'Official links', icon: <ExternalLink className="h-3.5 w-3.5" /> },
        ]}
        value={tab}
        onChange={setTab}
      />

      {error ? (
        <div className="rounded-2xl border border-red-400/25 bg-red-500/10 p-4 text-sm text-red-200">{error}</div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
          <Skeleton className="h-64" />
        </div>
      ) : data ? (
        <>
          {tab === 'learn' ? <LearnTab data={data} onOpen={openArticle} loadingArticle={articleLoading} /> : null}
          {tab === 'quiz' ? <QuizTab data={data} /> : null}
          {tab === 'checklist' ? <ChecklistTab data={data} /> : null}
          {tab === 'resources' ? <ResourcesTab data={data} /> : null}
        </>
      ) : null}

      <Modal
        open={Boolean(activeArticle)}
        onClose={() => setActiveArticle(null)}
        title={activeArticle?.title ?? 'Article'}
        size="lg"
      >
        {activeArticle ? (
          <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="violet">{activeArticle.category}</Badge>
              <span className="text-[0.7rem] text-slate-500">{activeArticle.readMinutes} min read</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-300">{activeArticle.summary}</p>
            {activeArticle.sections.map((section) => (
              <div key={section.heading}>
                <h4 className="text-sm font-semibold text-white">{section.heading}</h4>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{section.body}</p>
              </div>
            ))}
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3.5">
              <p className="flex items-center gap-2 text-xs font-semibold text-emerald-200">
                <Lightbulb className="h-4 w-4" /> Key takeaways
              </p>
              <ul className="mt-2 space-y-1.5">
                {activeArticle.takeaways.map((t, i) => (
                  <li key={i} className="flex gap-2 text-xs leading-relaxed text-emerald-100/85">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );

  if (!standalone) return content;

  return (
    <div className="app-bg min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/5 bg-navy-950/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600">
              <Shield className="h-5 w-5 text-white" />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-bold text-white">ScamGuard AI</p>
              <p className="text-[0.62rem] font-medium uppercase tracking-[0.16em] text-blue-300/80">Awareness hub</p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn btn-ghost px-3 py-1.5 text-xs">
              Sign in
            </Link>
            <Link to="/app/scan/message" className="btn btn-primary px-3 py-1.5 text-xs">
              Scan a message <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>
      <main className="px-4 py-8 sm:px-6">{content}</main>
    </div>
  );
}

function LearnTab({ data, onOpen, loadingArticle }: { data: EducationPayload; onOpen: (id: string) => void; loadingArticle: boolean }) {
  const [category, setCategory] = useState<string>('');
  const articles = useMemo(
    () => (category ? data.articles.filter((a) => a.category === category) : data.articles),
    [data.articles, category],
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {data.stats.map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-2xl font-bold text-white">{stat.figure}</p>
            <p className="mt-0.5 text-xs font-medium text-slate-300">{stat.label}</p>
            <a href={stat.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-[0.65rem] text-slate-500 hover:text-blue-300">
              {stat.source} · {stat.year} <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <SectionHeading eyebrow="Scam categories" title="What to recognise" description="Each category lists the red flags the scanner looks for." />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.categories.map((cat) => {
            const Icon = ICON_MAP[cat.icon] ?? Shield;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(active ? '' : cat.id)}
                className={cn(
                  'rounded-xl border p-4 text-left transition',
                  active ? 'border-violet-400/45 bg-violet-500/10' : 'border-white/8 bg-navy-900/40 hover:border-white/15',
                )}
              >
                <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg border', active ? 'border-violet-400/30 bg-violet-500/15 text-violet-200' : 'border-white/10 bg-white/5 text-blue-300')}>
                  <Icon className="h-4.5 w-4.5" style={{ height: 18, width: 18 }} />
                </span>
                <p className="mt-2.5 text-sm font-semibold text-white">{cat.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{cat.description}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {cat.redFlags.slice(0, 2).map((flag) => (
                    <span key={flag} className="rounded bg-white/5 px-1.5 py-0.5 text-[0.6rem] text-slate-400">
                      {flag}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
        {category ? (
          <button type="button" onClick={() => setCategory('')} className="mt-3 inline-flex items-center gap-1 text-xs text-blue-300 hover:text-blue-200">
            <X className="h-3 w-3" /> Clear category filter
          </button>
        ) : null}
      </Card>

      <Card className="p-5">
        <SectionHeading
          title={category ? `Guides in ${data.categories.find((c) => c.id === category)?.name ?? category}` : 'Guides'}
          description="Short reads with concrete warnings."
          action={<Badge tone="blue">{articles.length} articles</Badge>}
        />
        {articles.length === 0 ? (
          <EmptyState icon={<BookOpen className="h-5 w-5" />} title="No guides in this category" description="Choose another category or clear the filter." />
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {articles.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onOpen(a.id)}
                disabled={loadingArticle}
                className="group rounded-xl border border-white/8 bg-navy-900/40 p-4 text-left transition hover:border-blue-400/35 disabled:opacity-60"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{a.category}</Badge>
                  <span className="text-[0.65rem] text-slate-500">{a.readMinutes} min</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-white group-hover:text-blue-200">{a.title}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{a.summary}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-[0.7rem] font-medium text-blue-300">
                  Read guide <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function QuizTab({ data }: { data: EducationPayload }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const question = data.quiz[index];
  const total = data.quiz.length;

  const choose = (option: number) => {
    if (answered) return;
    setSelected(option);
    setAnswered(true);
    if (option === question?.correctIndex) setScore((s) => s + 1);
  };

  const next = () => {
    if (index + 1 >= total) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setAnswered(false);
  };

  const restart = () => {
    setIndex(0);
    setSelected(null);
    setAnswered(false);
    setScore(0);
    setDone(false);
  };

  if (total === 0) {
    return <EmptyState icon={<CircleHelp className="h-5 w-5" />} title="No quiz available" description="The knowledge check is not configured." />;
  }

  if (done) {
    const percent = Math.round((score / total) * 100);
    return (
      <Card className="p-6">
        <div className="mx-auto max-w-lg text-center">
          <ProgressRing value={percent} size={140} color={percent >= 80 ? '#34d399' : percent >= 50 ? '#fbbf24' : '#f87171'}>
            <span className="text-3xl font-bold text-white">{score}</span>
            <span className="text-[0.65rem] uppercase tracking-wider text-slate-400">of {total}</span>
          </ProgressRing>
          <h2 className="mt-4 text-xl font-bold text-white">{percent >= 80 ? 'Sharp eye.' : percent >= 50 ? 'Good start.' : 'Worth another look.'}</h2>
          <p className="mt-1.5 text-sm text-slate-400">
            {percent >= 80
              ? 'You recognised most of the manipulation patterns. Keep verifying through official channels.'
              : 'Scams rely on speed and emotion. Re-read the guides and try again — the patterns become obvious with practice.'}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button onClick={restart}>
              <RotateCcw className="h-4 w-4" /> Try again
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone="violet">{data.categories.find((c) => c.id === question?.category)?.name ?? question?.category}</Badge>
        <span className="text-xs text-slate-500">
          Question {index + 1} of {total} · score {score}
        </span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-[width]" style={{ width: `${((index + (answered ? 1 : 0)) / total) * 100}%` }} />
      </div>
      <h2 className="mt-4 text-base font-semibold text-white sm:text-lg">{question?.question}</h2>
      <div className="mt-4 space-y-2">
        {question?.options.map((option, i) => {
          const isCorrect = i === question.correctIndex;
          const isSelected = i === selected;
          return (
            <button
              key={option}
              type="button"
              onClick={() => choose(i)}
              disabled={answered}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition',
                !answered && 'border-white/10 bg-navy-900/40 hover:border-blue-400/40 hover:bg-blue-500/5',
                answered && isCorrect && 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100',
                answered && isSelected && !isCorrect && 'border-red-400/40 bg-red-500/10 text-red-100',
                answered && !isSelected && !isCorrect && 'border-white/8 bg-navy-900/20 text-slate-500',
              )}
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[0.7rem] font-bold',
                  answered && isCorrect ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200' : 'border-white/15 text-slate-400',
                )}
              >
                {answered && isCorrect ? <Check className="h-3.5 w-3.5" /> : answered && isSelected ? <X className="h-3.5 w-3.5" /> : String.fromCharCode(65 + i)}
              </span>
              {option}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className="mt-4 rounded-xl border border-blue-400/20 bg-blue-500/10 p-3.5">
          <p className="flex items-center gap-2 text-xs font-semibold text-blue-200">
            <Lightbulb className="h-4 w-4" /> Why
          </p>
          <p className="mt-1 text-xs leading-relaxed text-blue-100/80">{question?.explanation}</p>
        </div>
      ) : null}

      <div className="mt-5 flex items-center justify-between">
        <span className="text-[0.7rem] text-slate-500">Choose one answer.</span>
        <Button onClick={next} disabled={!answered}>
          {index + 1 >= total ? 'See results' : 'Next question'} <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}

function ChecklistTab({ data }: { data: EducationPayload }) {
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const total = data.checklist.length;
  const progress = total === 0 ? 0 : Math.round((checked.size / total) * 100);

  const toggle = (i: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionHeading eyebrow="Habits" title="Personal safety checklist" description="Tick what you already do. The list is stored only in this browser tab." />
        <div className="flex items-center gap-3">
          <ProgressRing value={progress} size={64} stroke={6} color="#34d399">
            <span className="text-sm font-bold text-white">{progress}%</span>
          </ProgressRing>
        </div>
      </div>
      <ul className="mt-5 space-y-2">
        {data.checklist.map((item, i) => {
          const isChecked = checked.has(i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-pressed={isChecked}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition',
                  isChecked ? 'border-emerald-400/25 bg-emerald-500/5 text-emerald-100' : 'border-white/8 bg-navy-900/40 text-slate-300 hover:border-white/15',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                    isChecked ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200' : 'border-white/20',
                  )}
                >
                  {isChecked ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
                <span className={cn('leading-relaxed', isChecked && 'line-through decoration-emerald-400/40')}>{item}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {progress === 100 ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3.5 text-sm text-emerald-100">
          <Trophy className="h-5 w-5 shrink-0 text-emerald-300" /> Every habit ticked. Revisit this list after any suspicious contact.
        </div>
      ) : null}
      <div className="mt-4">
        <Button variant="ghost" size="sm" onClick={() => setChecked(new Set())} disabled={checked.size === 0}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </Button>
      </div>
    </Card>
  );
}

function ResourcesTab({ data }: { data: EducationPayload }) {
  return (
    <div className="space-y-5">
      <Card className="border-red-400/20 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-400/25 bg-red-500/10 text-red-300">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">If you lost money in India</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">
              Call your bank first to freeze the account or card, then report at <span className="font-semibold text-white">cybercrime.gov.in</span> or dial{' '}
              <span className="font-semibold text-white">1930</span>. Report within the golden hour to improve the chance of a transaction freeze. Keep transaction IDs,
              screenshots and the sender&apos;s details.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="btn btn-danger text-xs">
                cybercrime.gov.in <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a href="tel:1930" className="btn btn-ghost text-xs">
                Call 1930
              </a>
              <a href="tel:112" className="btn btn-ghost text-xs">
                Emergency 112
              </a>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionHeading
          eyebrow="Directory"
          title="Official resources"
          description="Only first-party government and regulator links."
          action={
            <Link to="/emergency" className="btn btn-ghost text-xs">
              Emergency directory <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {data.links.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-3 rounded-xl border border-white/8 bg-navy-900/40 p-3.5 transition hover:border-blue-400/35"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-blue-300">
                <ExternalLink className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white group-hover:text-blue-200">{link.label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{link.note}</p>
                <p className="mt-1 truncate font-mono text-[0.65rem] text-slate-600">{link.url}</p>
              </div>
            </a>
          ))}
        </div>
        <p className="mt-4 flex items-start gap-1.5 text-[0.7rem] leading-relaxed text-slate-500">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
          ScamGuard never asks for payment or credentials. If a message claims to be from us and does, it is a scam.
        </p>
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionHeading eyebrow="Report" title="Where to report by type" />
        <div className="mt-4 space-y-2.5">
          {[
            { issue: 'Financial fraud / UPI / card', where: 'cybercrime.gov.in · helpline 1930' },
            { issue: 'Suspicious calls & SMS', where: 'Chakshu portal (Sanchar Saathi) · your telecom operator' },
            { issue: 'Investment / trading scam', where: 'SEBI SCORES · cybercrime.gov.in' },
            { issue: 'Bank mis-selling / unauthorised charge', where: 'Your bank grievance cell · RBI Ombudsman' },
            { issue: 'Lost or stolen phone', where: 'Sanchar Saathi CEIR · local police' },
          ].map((row) => (
            <div key={row.issue} className="flex flex-col gap-1 rounded-xl border border-white/8 bg-navy-900/40 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-medium text-slate-300">{row.issue}</p>
              <p className="text-xs text-slate-500">{row.where}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200">
            Open the national cybercrime portal <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, title: 'Verify, don\u2019t trust', body: 'Use an app or a number you already have, never one supplied by the message.' },
          { icon: Play, title: 'Slow down', body: 'Urgency is a tactic. Legitimate organisations give you time and official channels.' },
          { icon: CheckCircle2, title: 'Keep records', body: 'Screenshots, transaction IDs and timestamps make reporting far more effective.' },
        ].map((item) => (
          <Card key={item.title} className="p-4">
            <item.icon className="h-5 w-5 text-violet-300" />
            <p className="mt-2 text-sm font-semibold text-white">{item.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
