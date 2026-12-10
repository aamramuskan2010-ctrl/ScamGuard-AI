import type { ReactNode } from 'react';
import { AlertTriangle, Info, Loader2, ShieldCheck, Sparkles } from '../icons';
import { Card, EmptyState, Skeleton } from '../ui';
import { ReportView } from '../report/ReportView';
import type { AnalysisReport } from '../../lib/types';
import { cn } from '../../lib/format';

export function ScanLayout({
  title,
  description,
  icon,
  tips,
  children,
  result,
  saved,
  loading,
  error,
  onReset,
  sideTop,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  tips: { title: string; body: string }[];
  children: ReactNode;
  result: AnalysisReport | null;
  saved?: boolean;
  loading: boolean;
  error: string | null;
  onReset: () => void;
  sideTop?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-400/25 bg-gradient-to-br from-blue-500/20 to-violet-600/20 text-blue-300">
          {icon}
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-white sm:text-2xl">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>
        </div>
      </div>

      {!result ? (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Card className="p-5 sm:p-6">{children}</Card>
          <div className="space-y-4">
            {sideTop}
            <Card className="p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4 text-violet-300" /> How this scan works
              </h3>
              <ul className="mt-3 space-y-3">
                {tips.map((tip) => (
                  <li key={tip.title} className="flex gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                    <div>
                      <p className="text-xs font-semibold text-slate-200">{tip.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{tip.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
            <div className="rounded-xl border border-emerald-400/15 bg-emerald-500/5 p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-emerald-200">
                <ShieldCheck className="h-4 w-4" /> Privacy by design
              </p>
              <p className="mt-1.5 text-[0.7rem] leading-relaxed text-emerald-100/70">
                Sensitive numbers are masked before storage. Raw content is only saved when you are signed in and storage is enabled. Links are never opened automatically.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {loading ? (
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-blue-300" />
            <div>
              <p className="text-sm font-semibold text-white">Analysing with the explainable engine…</p>
              <p className="text-xs text-slate-400">Running rule checks, link inspection and composing evidence.</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            <Skeleton className="h-24 w-full" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
            <Skeleton className="h-40 w-full" />
          </div>
        </Card>
      ) : null}

      {error && !loading ? (
        <div className="flex items-start gap-3 rounded-2xl border border-red-400/25 bg-red-500/10 p-4">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-300" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-red-200">The scan could not be completed</p>
            <p className="mt-0.5 text-xs leading-relaxed text-red-100/80">{error}</p>
          </div>
        </div>
      ) : null}

      {result && !loading ? (
        <div className="animate-rise">
          <ReportView report={result} saved={saved} onReset={onReset} />
        </div>
      ) : null}

      {!result && !loading ? (
        <div className={cn('hidden', 'lg:block')}>
          <EmptyState
            icon={<Info className="h-5 w-5" />}
            title="Submit content to see an explainable report"
            description="You will get a 0–100 risk score, evidence with source labels, the techniques used, and concrete next steps."
          />
        </div>
      ) : null}
    </div>
  );
}
