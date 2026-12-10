import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Loader2, ShieldAlert, Trash2 } from '../components/icons';
import { Button, Card, Modal, Skeleton } from '../components/ui';
import { ReportView } from '../components/report/ReportView';
import { historyApi, ApiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import type { AnalysisReport } from '../lib/types';

export function ReportDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await historyApi.get(id);
      setReport(res.report);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this report.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async () => {
    setBusy(true);
    try {
      await historyApi.remove(id);
      toast.success('Report deleted', 'That saved report has been removed.');
      navigate('/app/reports', { replace: true });
    } catch (err) {
      toast.error('Delete failed', err instanceof ApiError ? err.message : 'Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/app/reports" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to reports
        </Link>
        {report ? (
          <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-3.5 w-3.5" /> Delete report
          </Button>
        ) : null}
      </div>

      {loading ? (
        <div className="space-y-4">
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-28 w-28 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </div>
          </Card>
          <Skeleton className="h-24 w-full" />
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-64 lg:col-span-2" />
            <Skeleton className="h-64" />
          </div>
          <div className="flex items-center justify-center gap-2 py-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading report…
          </div>
        </div>
      ) : error ? (
        <Card className="p-6">
          <div className="mx-auto max-w-md text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-400/25 bg-red-500/10 text-red-300">
              <ShieldAlert className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-base font-semibold text-white">Report unavailable</h2>
            <p className="mt-1 text-sm text-slate-400">{error}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => void load()}>
                Try again
              </Button>
              <Link to="/app/reports" className="btn btn-primary px-3 py-1.5 text-xs">
                <FileText className="h-3.5 w-3.5" /> All reports
              </Link>
            </div>
          </div>
        </Card>
      ) : report ? (
        <div className="animate-rise">
          <ReportView report={report} saved />
        </div>
      ) : null}

      <Modal
        open={confirmDelete}
        onClose={() => (busy ? undefined : setConfirmDelete(false))}
        title="Delete this report?"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={busy} onClick={() => void remove()}>
              Delete permanently
            </Button>
          </>
        }
      >
        <p>This report will be removed from your history. This cannot be undone.</p>
      </Modal>
    </div>
  );
}
