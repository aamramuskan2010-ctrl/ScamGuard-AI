export function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-slate-300">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-slate-100" aria-hidden="true" />
        <span className="text-sm">Loading page...</span>
      </div>
    </div>
  );
}
