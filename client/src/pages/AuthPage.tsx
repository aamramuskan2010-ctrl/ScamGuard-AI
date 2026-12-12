import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
} from '../components/icons';
import { Button, Card, Field, Input, Select } from '../components/ui';
import { GoogleSignIn } from '../components/GoogleSignIn';
import { useAuth } from '../context/AuthContext';
import { useLocale, LANGUAGE_LABELS } from '../context/LocaleContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import { cn } from '../lib/format';
import type { Language } from '../lib/types';

function AuthShell({ children, mode }: { children: ReactNode; mode: 'login' | 'register' }) {
  return (
    <div className="app-bg flex min-h-screen">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:py-12">
        <div className="hidden lg:block">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-blue-900/40">
              <Shield className="h-5 w-5 text-white" />
            </span>
            <div className="leading-tight">
              <p className="text-base font-bold text-white">ScamGuard AI</p>
              <p className="text-[0.65rem] font-medium uppercase tracking-[0.16em] text-blue-300/80">Detect. Explain. Protect.</p>
            </div>
          </Link>

          <h1 className="mt-10 text-3xl font-bold leading-tight text-white">
            {mode === 'login' ? (
              <>
                Welcome back.
                <br />
                <span className="text-gradient">Your reports are waiting.</span>
              </>
            ) : (
              <>
                Start seeing scams clearly.
                <br />
                <span className="text-gradient">Evidence, not guesswork.</span>
              </>
            )}
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            Save explainable reports, compare past scans, and keep a record of what you checked — across messages, links, emails, screenshots and offers.
          </p>

          <div className="mt-8 space-y-3">
            {[
              { icon: Fingerprint, title: 'Evidence with provenance', body: 'Observed, heuristic, external and AI findings are kept separate.' },
              { icon: ShieldCheck, title: 'Privacy controls', body: 'Turn off content storage and mask sensitive values at any time.' },
              { icon: Globe, title: 'English · हिन्दी · తెలుగు', body: 'Explanations and next steps in your preferred language.' },
            ].map((item) => (
              <div key={item.title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-blue-300">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs leading-relaxed text-slate-500">{item.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-2 text-[0.68rem] text-slate-500">
            <span className="chip"><Lock className="h-3 w-3" /> httpOnly sessions</span>
            <span className="chip"><CheckCircle2 className="h-3 w-3" /> scrypt password hashing</span>
            <span className="chip"><Sparkles className="h-3 w-3" /> no secrets in the browser</span>
          </div>
        </div>

        <Card className="w-full p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600">
              <Shield className="h-5 w-5 text-white" />
            </span>
            <p className="text-sm font-bold text-white">ScamGuard AI</p>
          </div>
          {children}
        </Card>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/app';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`, 'Your saved reports are available.');
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="login">
      <h2 className="text-xl font-bold text-white">Sign in</h2>
      <p className="mt-1 text-sm text-slate-400">Access your saved reports and dashboard.</p>

      <div className="mt-6 space-y-3">
        <GoogleSignIn next={next} />
        <div className="flex items-center gap-3 text-[0.68rem] font-semibold uppercase tracking-wide text-slate-600">
          <span className="h-px flex-1 bg-white/10" />
          or continue with email
          <span className="h-px flex-1 bg-white/10" />
        </div>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <Field label="Email address" htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        {error ? (
          <div className="rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-2 text-xs text-red-200" role="alert">
            {error}
          </div>
        ) : null}

        <Button type="submit" loading={loading} className="w-full">
          Sign in <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-slate-500">
        New to ScamGuard?{' '}
        <Link to={`/register${next !== '/app' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-blue-300 hover:text-blue-200">
          Create an account
        </Link>
      </p>
      <p className="mt-3 text-center text-[0.68rem] text-slate-600">
        You can scan without an account. Signing in only adds saved history.
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { locale } = useLocale();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/app';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [language, setLanguage] = useState<Language>(locale);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = passwordStrength(password);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Use at least 8 characters, including one letter and one number.');
      return;
    }
    setLoading(true);
    try {
      const user = await register({ name: name.trim(), email: email.trim(), password, locale: language });
      toast.success(`Welcome, ${user.name.split(' ')[0]}`, 'Your account is ready. Start with a scan.');
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'EMAIL_IN_USE') setError('An account with this email already exists. Try signing in.');
        else setError(err.message);
      } else {
        setError('Could not create your account. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="register">
      <h2 className="text-xl font-bold text-white">Create your account</h2>
      <p className="mt-1 text-sm text-slate-400">Free, private, and built around explainable evidence.</p>

      <div className="mt-6 space-y-3">
        <GoogleSignIn next={next} />
        <div className="flex items-center gap-3 text-[0.68rem] font-semibold uppercase tracking-wide text-slate-600">
          <span className="h-px flex-1 bg-white/10" />
          or sign up with email
          <span className="h-px flex-1 bg-white/10" />
        </div>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <Field label="Your name" htmlFor="name">
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="pl-9" autoComplete="name" />
          </div>
        </Field>
        <Field label="Email address" htmlFor="email">
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters with a letter and a number.">
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              autoComplete="new-password"
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        {password ? (
          <div className="flex items-center gap-2">
            <div className="flex flex-1 gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < strength.score ? strength.color : 'bg-white/10')} />
              ))}
            </div>
            <span className="text-[0.68rem] font-medium text-slate-400">{strength.label}</span>
          </div>
        ) : null}
        <Field label="Confirm password" htmlFor="confirm">
          <Input id="confirm" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" autoComplete="new-password" />
        </Field>
        <Field label="Report language" htmlFor="language" hint="Analysis explanations and actions will use this language.">
          <Select id="language" value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
            {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_LABELS[code].native} — {LANGUAGE_LABELS[code].english}
              </option>
            ))}
          </Select>
        </Field>

        {error ? (
          <div className="rounded-lg border border-red-400/25 bg-red-500/10 px-3 py-2 text-xs text-red-200" role="alert">
            {error}
          </div>
        ) : null}

        <Button type="submit" loading={loading} className="w-full">
          Create account <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <p className="mt-4 text-[0.68rem] leading-relaxed text-slate-600">
        By creating an account you agree that ScamGuard provides automated risk assessments, not legal or financial advice. Sensitive values are masked before storage.
      </p>

      <p className="mt-4 text-center text-xs text-slate-500">
        Already have an account?{' '}
        <Link to={`/login${next !== '/app' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-blue-300 hover:text-blue-200">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

function passwordStrength(value: string): { score: number; label: string; color: string } {
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value) && /[^A-Za-z0-9]/.test(value)) score++;
  const labels = ['Too weak', 'Weak', 'Okay', 'Strong', 'Very strong'];
  const colors = ['bg-red-400', 'bg-orange-400', 'bg-amber-400', 'bg-emerald-400', 'bg-emerald-400'];
  return { score, label: labels[score] ?? 'Weak', color: colors[score] ?? 'bg-red-400' };
}
