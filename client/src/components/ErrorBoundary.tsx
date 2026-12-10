import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from './icons';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Surface the failure in the console for debugging, without sending data anywhere.
    console.error('ScamGuard UI error:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="app-bg flex min-h-screen items-center justify-center px-4">
          <div className="glass w-full max-w-lg rounded-3xl p-8 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-400/25 bg-red-500/10 text-red-300">
              <AlertTriangle className="h-7 w-7" />
            </span>
            <h1 className="mt-4 text-xl font-bold text-white">Something went wrong</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
              The interface hit an unexpected error. Your data was not sent anywhere. Reloading usually fixes it.
            </p>
            <p className="mt-2 break-words font-mono text-[0.7rem] text-slate-600">{this.state.error.message}</p>
            <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mx-auto mt-5 text-sm">
              <RefreshCw className="h-4 w-4" /> Reload the app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
