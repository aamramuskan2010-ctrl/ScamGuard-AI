import { useCallback, useState } from 'react';
import { ApiError } from '../lib/api';
import type { AnalysisReport } from '../lib/types';
import { useAuth } from '../context/AuthContext';

export function useScanner() {
  const { user } = useAuth();
  const [result, setResult] = useState<AnalysisReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (fn: () => Promise<{ report: AnalysisReport }>) => {
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const res = await fn();
      setResult(res.report);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message + (Array.isArray(err.details) && err.details.length ? '' : ''));
      } else {
        setError('Something went wrong while analysing this content. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setLoading(false);
  }, []);

  return {
    result,
    loading,
    error,
    run,
    reset,
    saved: Boolean(user) && Boolean(result),
  };
}
