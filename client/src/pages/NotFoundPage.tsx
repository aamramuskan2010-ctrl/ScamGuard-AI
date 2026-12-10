import { Link } from 'react-router-dom';
import { ArrowLeft, Home, ShieldQuestion } from '../components/icons';

export function NotFoundPage() {
  return (
    <div className="app-bg flex min-h-screen items-center justify-center px-4">
      <div className="glass w-full max-w-lg rounded-3xl p-8 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-blue-300">
          <ShieldQuestion className="h-8 w-8" />
        </span>
        <p className="mt-5 text-[0.7rem] font-bold uppercase tracking-[0.2em] text-blue-300">404</p>
        <h1 className="mt-1 text-2xl font-bold text-white">That page does not exist</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          The link may be broken or the page may have moved. Your saved reports are safe.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to="/" className="btn btn-primary text-sm">
            <Home className="h-4 w-4" /> Home
          </Link>
          <Link to="/app" className="btn btn-ghost text-sm">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
