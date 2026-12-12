import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { RouteFallback } from '../RouteFallback';
import {
  BookOpen,
  ChevronDown,
  Gift,
  GraduationCap,
  History,
  ImageIcon,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  Link2,
  LogOut,
  MailWarning,
  Menu,
  MessageSquare,
  MessagesSquare,
  Settings,
  Shield,
  Sparkles,
  User,
  X,
  Zap,
} from '../icons';
import { useAuth } from '../../context/AuthContext';
import { useLocale, LANGUAGE_LABELS } from '../../context/LocaleContext';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../lib/format';
import type { Language } from '../../lib/types';

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/scan/message', label: 'Message scanner', icon: MessageSquare },
  { to: '/app/scan/url', label: 'URL scanner', icon: Link2 },
  { to: '/app/scan/email', label: 'Email scanner', icon: MailWarning },
  { to: '/app/scan/screenshot', label: 'Screenshot scanner', icon: ImageIcon },
  { to: '/app/scan/offer', label: 'Offer scanner', icon: Gift },
  { to: '/app/assistant', label: 'Safety assistant', icon: MessagesSquare },
  { to: '/app/emergency', label: 'Emergency directory', icon: LifeBuoy },
  { to: '/app/reports', label: 'Reports & history', icon: History, requiresAuth: true },
  { to: '/app/awareness', label: 'Awareness hub', icon: GraduationCap },
  { to: '/app/settings', label: 'Settings', icon: Settings, requiresAuth: true },
];

function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useLocale();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-blue-400/40 hover:text-white"
      >
        <Languages className="h-3.5 w-3.5" aria-hidden="true" />
        {compact ? LANGUAGE_LABELS[locale].code : LANGUAGE_LABELS[locale].native}
        <ChevronDown className={cn('h-3 w-3 transition', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open ? (
        <div
          role="listbox"
          className="glass-strong absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-xl p-1 shadow-2xl"
        >
          {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
            <button
              key={code}
              role="option"
              aria-selected={locale === code}
              onClick={() => {
                setLocale(code);
                setOpen(false);
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition',
                locale === code ? 'bg-blue-500/20 text-white' : 'text-slate-300 hover:bg-white/5',
              )}
            >
              <span>{LANGUAGE_LABELS[code].native}</span>
              <span className="text-[0.65rem] font-bold tracking-wider text-slate-500">{LANGUAGE_LABELS[code].code}</span>
            </button>
          ))}
          <p className="px-3 pb-2 pt-1.5 text-[0.65rem] leading-relaxed text-slate-500">
            Explanations and actions are translated. Interface labels stay in English.
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const { config, offline } = useConfig();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserMenu(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out', 'Your session has ended on this device.');
    navigate('/');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-2 pb-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-blue-900/40">
          <Shield className="h-5 w-5 text-white" aria-hidden="true" />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold tracking-tight text-white">ScamGuard AI</p>
          <p className="text-[0.65rem] font-medium uppercase tracking-[0.16em] text-blue-300/80">Detect. Explain. Protect.</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto pr-1 scrollbar-none" aria-label="Main">
        {NAV.map((item) => {
          const locked = item.requiresAuth && !user;
          if (locked) {
            return (
              <Link
                key={item.to}
                to={`/login?next=${encodeURIComponent(item.to)}`}
                className="nav-link opacity-70"
                title="Sign in to use this page"
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
                <span className="ml-auto text-[0.6rem] font-bold uppercase tracking-wide text-slate-500">Sign in</span>
              </Link>
            );
          }
          return (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn('nav-link', isActive && 'active')}>
              <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-4 space-y-2 border-t border-white/5 pt-4">
        <div className="rounded-xl border border-white/8 bg-navy-900/60 p-3">
          <div className="flex items-center gap-2 text-[0.7rem] font-semibold text-slate-300">
            <span className={cn('h-1.5 w-1.5 rounded-full', offline ? 'bg-amber-400' : 'bg-emerald-400')} />
            {offline ? 'API unreachable' : 'Rule engine online'}
          </div>
          <p className="mt-1 text-[0.65rem] leading-relaxed text-slate-500">
            {config?.aiConfigured ? 'Gemini AI layer active' : 'AI layer not configured — rules only'} ·{' '}
            {config?.ocrEnabled ? 'OCR ready' : 'OCR off'}
          </p>
        </div>
        <Link
          to="/app/awareness"
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[0.7rem] text-slate-500 transition hover:text-slate-300"
        >
          <BookOpen className="h-3.5 w-3.5" /> Learn how detection works
        </Link>
      </div>
    </div>
  );

  return (
    <div className="app-bg min-h-screen">
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/5 bg-navy-950/40 px-4 py-5 backdrop-blur-xl lg:flex">
          {sidebar}
        </aside>

        {/* Mobile drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-[80] lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <div className="glass-strong absolute left-0 top-0 h-full w-72 max-w-[85vw] animate-[rise_0.25s_ease] p-4">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
              {sidebar}
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 border-b border-white/5 bg-navy-950/70 backdrop-blur-xl">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>

              <Link to="/" className="flex items-center gap-2 lg:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600">
                  <Shield className="h-4 w-4 text-white" />
                </span>
                <span className="text-sm font-bold text-white">ScamGuard</span>
              </Link>

              <div className="ml-auto flex items-center gap-2">
                <div className="hidden items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-1 text-[0.68rem] font-semibold text-emerald-300 sm:flex">
                  <Zap className="h-3 w-3" />
                  {config?.aiConfigured ? 'AI-assisted' : 'Explainable rules'}
                </div>
                <LocaleSwitcher compact />

                {user ? (
                  <div className="relative" ref={userRef}>
                    <button
                      type="button"
                      onClick={() => setUserMenu((v) => !v)}
                      className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 py-1 pl-1 pr-2.5 transition hover:border-blue-400/40"
                      aria-haspopup="menu"
                      aria-expanded={userMenu}
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-blue-500/80 to-violet-600/80 text-xs font-bold text-white">
                        {user.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="hidden max-w-[8rem] truncate text-xs font-semibold text-slate-200 sm:block">{user.name}</span>
                      <ChevronDown className="h-3 w-3 text-slate-400" />
                    </button>
                    {userMenu ? (
                      <div className="glass-strong absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl p-1.5 shadow-2xl" role="menu">
                        <div className="border-b border-white/5 px-3 py-2">
                          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                          <p className="truncate text-xs text-slate-400">{user.email}</p>
                        </div>
                        <Link
                          to="/app/settings"
                          className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
                          role="menuitem"
                        >
                          <User className="h-4 w-4" /> Account settings
                        </Link>
                        <Link
                          to="/app/reports"
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
                          role="menuitem"
                        >
                          <History className="h-4 w-4" /> My reports
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-300 transition hover:bg-red-500/10"
                          role="menuitem"
                        >
                          <LogOut className="h-4 w-4" /> Sign out
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link to="/login" className="btn btn-ghost hidden px-3 py-1.5 text-xs sm:inline-flex">
                      Sign in
                    </Link>
                    <Link to="/register" className="btn btn-primary px-3 py-1.5 text-xs">
                      <Sparkles className="h-3.5 w-3.5" /> Get started
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <Suspense fallback={<RouteFallback />}>
              <Outlet />
            </Suspense>
          </main>

          <footer className="border-t border-white/5 px-6 py-5 text-center text-[0.7rem] text-slate-500">
            ScamGuard AI gives automated risk assessments, not guarantees. In India, report financial cyber-fraud at{' '}
            <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline">
              cybercrime.gov.in
            </a>{' '}
            or call <span className="font-semibold text-slate-300">1930</span>. See the{' '}
            <Link to="/app/emergency" className="text-blue-300 hover:underline">
              emergency directory
            </Link>
            .
          </footer>
        </div>
      </div>
    </div>
  );
}
