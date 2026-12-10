import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ArrowUpRight,
  Gift,
  Globe,
  History,
  ImageIcon,
  LayoutDashboard,
  MailWarning,
  MessageSquare,
  Plus,
  ScanLine,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from '../components/icons';
import { Badge, Button, Card, EmptyState, SectionHeading, Skeleton } from '../components/ui';
import { historyApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { useToast } from '../context/ToastContext';
import { cn, KIND_META, RISK_META, relativeTime } from '../lib/format';
import type { ScanListItem, StatsResponse } from '../lib/types';

const QUICK_SCANS = [
  { to: '/app/scan/message', label: 'Message', icon: MessageSquare, tone: 'from-blue-500/20 to-blue-600/5 text-blue-300' },
  { to: '/app/scan/url', label: 'URL', icon: Globe, tone: 'from-violet-500/20 to-violet-600/5 text-violet-300' },
  { to: '/app/scan/email', label: 'Email', icon: MailWarning, tone: 'from-sky-500/20 to-sky-600/5 text-sky-300' },
  { to: '/app/scan/screenshot', label: 'Screenshot', icon: ImageIcon, tone: 'from-fuchsia-500/20 to-fuchsia-600/5 text-fuchsia-300' },
  { to: '/app/scan/offer', label: 'Offer', icon: Gift, tone: 'from-amber-500/20 to-amber-600/5 text-amber-300' },
];

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value?: number; name?: string; color?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong rounded-lg border border-white/10 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-white">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="mt-0.5 text-slate-300">
          {p.name}: <span className="font-semibold text-white">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { config } = useConfig();
  const toast = useToast();
  const navigate = useNavigate();
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [recent, setRecent] = useState<ScanListItem[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([historyApi.stats(), historyApi.list({ pageSize: 6 })])
      .then(([s, list]) => {
        if (!mounted) return;
        setStats(s.stats);
        setRecent(list.items);
      })
      .catch(() => {
        if (mounted) toast.error('Could not load dashboard data', 'The API may be unreachable. Try refreshing.');
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [toast]);

  const distribution = useMemo(() => {
    if (!stats) return [];
    return [
      { level: 'Low', value: stats.low, color: RISK_META.low.hex },
      { level: 'Medium', value: stats.medium, color: RISK_META.medium.hex },
      { level: 'High', value: stats.high, color: RISK_META.high.hex },
      { level: 'Critical', value: stats.critical, color: RISK_META.critical.hex },
    ];
  }, [stats]);

  const isEmpty = !loading && stats?.isEmpty;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-blue-300">Dashboard</p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            {greeting()}, {user?.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-400">Your scans, risk trends and saved reports in one place.</p>
        </div>
        <Button onClick={() => navigate('/app/scan/message')} icon={<Plus className="h-4 w-4" />}>
          New scan
        </Button>
      </div>

      {!config?.aiConfigured ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-sky-400/20 bg-sky-500/10 p-4 sm:flex-row sm:items-center">
          <Sparkles className="h-5 w-5 shrink-0 text-sky-300" />
          <div className="flex-1 text-xs leading-relaxed text-sky-100/85">
            <span className="font-semibold text-sky-200">AI layer not configured.</span> Reports use the deterministic rule engine, documented URL checks and any configured threat-intelligence sources. AI status is shown honestly on every report.
          </div>
          <Link to="/app/settings" className="text-xs font-semibold text-sky-200 hover:text-white">
            View configuration <ArrowRight className="inline h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<ScanLine className="h-4 w-4" />}
          label="Total scans"
          value={loading ? null : String(stats?.totalScans ?? 0)}
          hint="All saved analyses"
          tone="blue"
        />
        <StatCard
          icon={<ShieldAlert className="h-4 w-4" />}
          label="Threats flagged"
          value={loading ? null : String(stats?.threats ?? 0)}
          hint="High or critical risk"
          tone="red"
        />
        <StatCard
          icon={<TrendingUp className="h-4 w-4" />}
          label="Average risk"
          value={loading ? null : `${stats?.averageScore ?? 0}`}
          hint="Across saved scans"
          tone="violet"
        />
        <StatCard
          icon={<ShieldCheck className="h-4 w-4" />}
          label="Low-risk scans"
          value={loading ? null : String(stats?.low ?? 0)}
          hint="No strong indicators"
          tone="emerald"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5 sm:p-6">
          <SectionHeading title="Activity — last 7 days" description="Scans and high-risk findings per day." />
          <div className="mt-5 h-56">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : stats && stats.last7Days.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.last7Days} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scansGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="threatsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f87171" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#f87171" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} stroke="#64748b" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="scans" name="Scans" stroke="#60a5fa" strokeWidth={2} fill="url(#scansGrad)" />
                  <Area type="monotone" dataKey="threats" name="High risk" stroke="#f87171" strokeWidth={2} fill="url(#threatsGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<ScanLine className="h-5 w-5" />} title="No activity yet" description="Run your first scan to start building a trend." className="h-full py-6" />
            )}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionHeading title="Risk distribution" description="Saved scans by final level." />
          <div className="mt-4 h-40">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : stats && !stats.isEmpty ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distribution} margin={{ top: 4, right: 8, left: -26, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                  <XAxis dataKey="level" stroke="#64748b" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
                  <Bar dataKey="value" name="Scans" radius={[5, 5, 0, 0]}>
                    {distribution.map((entry) => (
                      <Cell key={entry.level} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={<Shield className="h-5 w-5" />} title="Nothing to chart yet" description="Risk distribution appears after your first saved scan." className="h-full py-6" />
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {distribution.map((d) => (
              <div key={d.level} className="flex items-center justify-between rounded-lg border border-white/6 bg-navy-900/40 px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-[0.7rem] text-slate-400">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: d.color }} />
                  {d.level}
                </span>
                <span className="text-xs font-semibold text-white">{d.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick scan */}
      <Card className="p-5 sm:p-6">
        <SectionHeading title="Start a scan" description="Pick the channel you need to check." />
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {QUICK_SCANS.map((scan) => (
            <Link
              key={scan.to}
              to={scan.to}
              className={cn('group flex flex-col items-start gap-2 rounded-xl border border-white/8 bg-gradient-to-br p-3.5 transition hover:border-blue-400/35 hover:shadow-lg', scan.tone)}
            >
              <scan.icon className="h-5 w-5" />
              <span className="text-xs font-semibold text-white">{scan.label}</span>
              <ArrowUpRight className="h-3.5 w-3.5 self-end text-slate-500 transition group-hover:text-white" />
            </Link>
          ))}
        </div>
      </Card>

      {/* Recent scans */}
      <Card className="p-5 sm:p-6">
        <SectionHeading
          title="Recent reports"
          description="Your latest saved analyses."
          action={
            <Link to="/app/reports" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-blue-200">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-4">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : recent && recent.length > 0 ? (
            <div className="divide-y divide-white/5">
              {recent.map((scan) => {
                const risk = RISK_META[scan.riskLevel];
                const kind = KIND_META[scan.kind];
                return (
                  <Link key={scan.id} to={`/app/reports/${scan.id}`} className="flex items-center gap-3 py-3 transition hover:bg-white/[0.02]">
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border', risk.bg, risk.border, risk.text)}>
                      <KindIcon kind={scan.kind} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-200">{scan.preview || scan.verdict}</p>
                      <p className="mt-0.5 text-[0.68rem] text-slate-500">
                        {kind.label} · {relativeTime(scan.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={cn('badge border', risk.bg, risk.border, risk.text)}>{scan.riskLevel}</span>
                      <span className="hidden text-sm font-bold text-white sm:block">{scan.riskScore}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-600" />
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<History className="h-5 w-5" />}
              title="No saved reports yet"
              description="Scans are saved automatically when you are signed in. Run your first scan to see it here."
              action={
                <Button onClick={() => navigate('/app/scan/message')} size="sm">
                  <ScanLine className="h-4 w-4" /> Scan a message
                </Button>
              }
            />
          )}
        </div>
      </Card>

      {isEmpty ? (
        <Card className="border-violet-400/20 p-5 sm:p-6">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
              <Zap className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-white">Make ScamGuard yours</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Set your report language, decide whether content is stored, and review the detection methodology.
              </p>
            </div>
            <Link to="/app/settings" className="btn btn-ghost text-xs">
              Open settings <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string | null;
  hint: string;
  tone: 'blue' | 'red' | 'violet' | 'emerald';
}) {
  const tones = {
    blue: 'text-blue-300 bg-blue-500/10 border-blue-400/20',
    red: 'text-red-300 bg-red-500/10 border-red-400/20',
    violet: 'text-violet-300 bg-violet-500/10 border-violet-400/20',
    emerald: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20',
  };
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg border', tones[tone])}>{icon}</span>
        <Badge tone="neutral">{hint}</Badge>
      </div>
      <div className="mt-3">
        {value === null ? <Skeleton className="h-8 w-16" /> : <p className="text-2xl font-bold text-white">{value}</p>}
        <p className="mt-0.5 text-xs text-slate-400">{label}</p>
      </div>
    </Card>
  );
}

function KindIcon({ kind }: { kind: ScanListItem['kind'] }) {
  const map = {
    message: MessageSquare,
    url: Globe,
    email: MailWarning,
    screenshot: ImageIcon,
    offer: Gift,
  } as const;
  const Icon = map[kind] ?? MessageSquare;
  return <Icon className="h-4 w-4" />;
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
