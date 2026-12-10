import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Gift,
  Globe,
  History,
  ImageIcon,
  MailWarning,
  MessageSquare,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from '../components/icons';
import { Button, Card, EmptyState, Input, Modal, Select, Skeleton } from '../components/ui';
import { historyApi, ApiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { cn, KIND_META, RISK_META, relativeTime } from '../lib/format';
import type { Paginated, RiskLevel, ScanKind, ScanListItem } from '../lib/types';

const KIND_OPTIONS: { value: ScanKind | ''; label: string }[] = [
  { value: '', label: 'All types' },
  { value: 'message', label: 'Message' },
  { value: 'url', label: 'URL' },
  { value: 'email', label: 'Email' },
  { value: 'screenshot', label: 'Screenshot' },
  { value: 'offer', label: 'Offer' },
];

const RISK_OPTIONS: { value: RiskLevel | ''; label: string }[] = [
  { value: '', label: 'All risk levels' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const PAGE_SIZE = 10;

const KIND_ICON = {
  message: MessageSquare,
  url: Globe,
  email: MailWarning,
  screenshot: ImageIcon,
  offer: Gift,
} as const;

export function ReportsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState<Paginated<ScanListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [kind, setKind] = useState<ScanKind | ''>('');
  const [risk, setRisk] = useState<RiskLevel | ''>('');
  const [page, setPage] = useState(1);
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ScanListItem | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 320);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debounced, kind, risk]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await historyApi.list({
        q: debounced || undefined,
        kind: kind || undefined,
        risk: risk || undefined,
        page,
        pageSize: PAGE_SIZE,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your saved reports.');
    } finally {
      setLoading(false);
    }
  }, [debounced, kind, risk, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const removeOne = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await historyApi.remove(pendingDelete.id);
      toast.success('Report deleted', 'That saved report has been removed.');
      setPendingDelete(null);
      await load();
    } catch (err) {
      toast.error('Delete failed', err instanceof ApiError ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const clearAll = async () => {
    setBusy(true);
    try {
      const res = await historyApi.clear();
      toast.success('History cleared', `${res.removed} report${res.removed === 1 ? '' : 's'} removed.`);
      setConfirmClear(false);
      setPage(1);
      await load();
    } catch (err) {
      toast.error('Could not clear history', err instanceof ApiError ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const filtersActive = Boolean(debounced || kind || risk);
  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;
  const items = data?.items ?? [];

  const range = useMemo(() => {
    if (!data || data.total === 0) return 'No reports';
    const start = (data.page - 1) * data.pageSize + 1;
    const end = Math.min(data.page * data.pageSize, data.total);
    return `${start}–${end} of ${data.total}`;
  }, [data]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-blue-300">Reports</p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Scan history</h1>
          <p className="mt-1 text-sm text-slate-400">Every saved analysis, with export and deletion controls.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate('/app/scan/message')}>
            <History className="h-4 w-4" /> New scan
          </Button>
          {total > 0 ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmClear(true)}>
              <Trash2 className="h-4 w-4" /> Clear all
            </Button>
          ) : null}
        </div>
      </div>

      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search previews and verdicts…"
              className="pl-9"
              aria-label="Search reports"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
            </span>
            <Select value={kind} onChange={(e) => setKind(e.target.value as ScanKind | '')} aria-label="Filter by type" className="min-w-[9rem]">
              {KIND_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
            <Select value={risk} onChange={(e) => setRisk(e.target.value as RiskLevel | '')} aria-label="Filter by risk" className="min-w-[9rem]">
              {RISK_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {filtersActive ? (
          <div className="mt-2 flex items-center justify-between text-[0.7rem] text-slate-500">
            <span>{loading ? 'Searching…' : range}</span>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setKind('');
                setRisk('');
              }}
              className="font-medium text-blue-300 hover:text-blue-200"
            >
              Reset filters
            </button>
          </div>
        ) : null}
      </Card>

      {error ? (
        <div className="rounded-2xl border border-red-400/25 bg-red-500/10 p-4">
          <p className="text-sm font-semibold text-red-200">Could not load reports</p>
          <p className="mt-0.5 text-xs text-red-100/80">{error}</p>
          <Button size="sm" variant="ghost" className="mt-3" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-[4.75rem] w-full" />
          ))}
        </div>
      ) : !error && items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title={filtersActive ? 'No reports match these filters' : 'No saved reports yet'}
            description={
              filtersActive
                ? 'Try a different search term or clear the filters.'
                : 'Reports are saved automatically when you are signed in. Run a scan to build your history.'
            }
            action={
              filtersActive ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSearch('');
                    setKind('');
                    setRisk('');
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button size="sm" onClick={() => navigate('/app/scan/message')}>
                  <MessageSquare className="h-4 w-4" /> Scan a message
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const r = RISK_META[item.riskLevel];
            const k = KIND_META[item.kind];
            const Icon = KIND_ICON[item.kind] ?? MessageSquare;
            return (
              <Card key={item.id} className="group p-0">
                <div className="flex items-stretch">
                  <Link to={`/app/reports/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', r.bg, r.border, r.text)}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-100">{item.verdict}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{item.preview || 'No preview stored'}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.65rem] text-slate-500">
                        <span className="font-medium text-slate-400">{k.short}</span>
                        <span className="text-slate-700">·</span>
                        <span>{relativeTime(item.createdAt)}</span>
                        <span className="text-slate-700">·</span>
                        <span>{item.language.toUpperCase()}</span>
                        <span className="text-slate-700">·</span>
                        <span>AI {item.aiStatus}</span>
                      </div>
                    </div>
                  </Link>
                  <div className="flex shrink-0 items-center gap-1.5 pr-3">
                    <div className="text-right">
                      <span className={cn('badge border', r.bg, r.border, r.text)}>{r.label.replace(' risk', '')}</span>
                      <p className="mt-1 text-sm font-bold text-white">{item.riskScore}</p>
                    </div>
                    <div className="ml-1 flex items-center gap-1">
                      <Link
                        to={`/app/reports/${item.id}`}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-white/5 hover:text-white"
                        aria-label="Open report"
                        title="Open report"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <a
                        href={historyApi.exportUrl(item.id, 'pdf')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-white/5 hover:text-white"
                        aria-label="Download PDF"
                        title="Download PDF"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-300"
                        aria-label="Delete report"
                        title="Delete report"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}

          {pages > 1 ? (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500">{range}</p>
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>
                <span className="px-2 text-xs text-slate-400">
                  Page {data?.page ?? 1} of {pages}
                </span>
                <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage((p) => Math.min(pages, p + 1))}>
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => (busy ? undefined : setPendingDelete(null))}
        title="Delete this report?"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setPendingDelete(null)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={busy} onClick={() => void removeOne()}>
              Delete report
            </Button>
          </>
        }
      >
        <p>
          This permanently removes <span className="font-semibold text-white">{pendingDelete?.verdict}</span> from your history. The exported files you already
          downloaded are not affected.
        </p>
      </Modal>

      <Modal
        open={confirmClear}
        onClose={() => (busy ? undefined : setConfirmClear(false))}
        title="Clear your entire history?"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={busy} onClick={() => void clearAll()}>
              Delete {total} report{total === 1 ? '' : 's'}
            </Button>
          </>
        }
      >
        <p>
          All {total} saved report{total === 1 ? '' : 's'} will be permanently deleted. Your account, settings and language preference will stay intact.
        </p>
      </Modal>
    </div>
  );
}
