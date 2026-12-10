import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  Cpu,
  Database,
  Globe,
  KeyRound,
  Languages,
  Lock,
  LogOut,
  Save,
  ShieldCheck,
  Trash2,
  User,
  Zap,
} from '../components/icons';
import { Badge, Button, Card, Field, InlineNote, Input, Modal, SectionHeading, Select, Toggle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useLocale, LANGUAGE_LABELS } from '../context/LocaleContext';
import { useConfig } from '../context/ConfigContext';
import { useToast } from '../context/ToastContext';
import { authApi, ApiError } from '../lib/api';
import { cn } from '../lib/format';
import type { Language } from '../lib/types';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'privacy', label: 'Privacy', icon: Lock },
  { id: 'language', label: 'Language', icon: Languages },
  { id: 'system', label: 'System', icon: Cpu },
  { id: 'danger', label: 'Danger zone', icon: AlertTriangle },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { locale, setLocale } = useLocale();
  const { config, offline } = useConfig();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<TabId>('profile');
  const [name, setName] = useState(user?.name ?? '');
  const [language, setLanguage] = useState<Language>((user?.locale as Language) ?? locale);
  const [storeContent, setStoreContent] = useState(user?.storeContent ?? true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [savingLang, setSavingLang] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setStoreContent(user.storeContent);
    setLanguage((user.locale as Language) ?? locale);
  }, [user, locale]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300">
            <Lock className="h-6 w-6" />
          </span>
          <h1 className="mt-3 text-lg font-semibold text-white">Settings require an account</h1>
          <p className="mt-1 text-sm text-slate-400">Sign in to manage your profile, privacy and language preferences.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link to="/login?next=%2Fapp%2Fsettings" className="btn btn-primary px-4 py-2 text-sm">
              Sign in
            </Link>
            <Link to="/register?next=%2Fapp%2Fsettings" className="btn btn-ghost px-4 py-2 text-sm">
              Create account
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authApi.update({ name: name.trim() });
      setUser(res.user);
      toast.success('Profile updated', 'Your display name has been saved.');
    } catch (err) {
      toast.error('Could not save profile', err instanceof ApiError ? err.message : 'Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePrivacy = async (next: boolean) => {
    const previous = storeContent;
    setStoreContent(next);
    setSavingPrivacy(true);
    try {
      const res = await authApi.update({ storeContent: next });
      setUser(res.user);
      toast.success(next ? 'Content storage enabled' : 'Content storage disabled', next ? 'Future scans will keep a report in your history.' : 'Only risk summaries are kept; raw previews are not stored.');
    } catch (err) {
      setStoreContent(previous);
      toast.error('Could not update privacy setting', err instanceof ApiError ? err.message : 'Please try again.');
    } finally {
      setSavingPrivacy(false);
    }
  };

  const saveLanguage = async () => {
    setSavingLang(true);
    try {
      const res = await authApi.update({ locale: language });
      setUser(res.user);
      setLocale(language);
      toast.success('Language preference saved', `Reports will be explained in ${LANGUAGE_LABELS[language].english}.`);
    } catch (err) {
      toast.error('Could not save language', err instanceof ApiError ? err.message : 'Please try again.');
    } finally {
      setSavingLang(false);
    }
  };

  const deleteAccount = async () => {
    if (deletePhrase.trim().toUpperCase() !== 'DELETE') return;
    setDeleting(true);
    try {
      await authApi.deleteAccount();
      toast.success('Account deleted', 'Your profile and stored scans have been removed.');
      await logout();
      navigate('/', { replace: true });
    } catch (err) {
      toast.error('Could not delete account', err instanceof ApiError ? err.message : 'Please try again.');
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.18em] text-blue-300">Settings</p>
        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Account &amp; preferences</h1>
        <p className="mt-1 text-sm text-slate-400">Control what is stored, how reports are written, and which integrations are active.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-1.5 overflow-x-auto lg:flex-col" aria-label="Settings sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition',
                tab === t.id
                  ? 'border-blue-400/30 bg-gradient-to-r from-blue-600/25 to-violet-600/20 text-white'
                  : 'border-transparent text-slate-400 hover:bg-white/5 hover:text-white',
                t.id === 'danger' && tab !== 'danger' && 'text-red-300/80 hover:text-red-200',
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </nav>

        <div className="min-w-0 space-y-5">
          {tab === 'profile' ? (
            <Card className="p-5 sm:p-6">
              <SectionHeading eyebrow="Profile" title="Your details" description="Used only to identify your saved reports." />
              <div className="mt-5 flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-xl font-bold text-white">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                  <p className="truncate text-xs text-slate-400">{user.email}</p>
                  <p className="mt-1 text-[0.65rem] text-slate-500">
                    <BadgeCheck className="mr-1 inline h-3 w-3" /> Member since {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <form onSubmit={saveProfile} className="mt-5 space-y-4">
                <Field label="Display name" htmlFor="name">
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
                </Field>
                <Field label="Email address" htmlFor="email" hint="Email changes are not supported in this build.">
                  <Input id="email" value={user.email} disabled readOnly />
                </Field>
                <Button type="submit" loading={savingProfile} disabled={!name.trim() || name.trim() === user.name}>
                  <Save className="h-4 w-4" /> Save changes
                </Button>
              </form>

              <div className="divider my-5" />
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  toast.success('Signed out', 'Your session has ended.');
                  navigate('/');
                }}
                className="btn btn-ghost text-sm"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </Card>
          ) : null}

          {tab === 'privacy' ? (
            <Card className="p-5 sm:p-6">
              <SectionHeading eyebrow="Privacy" title="What ScamGuard stores" description="You remain in control of your scan content." />
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-white/8 bg-navy-900/40 p-4">
                  <Toggle
                    checked={storeContent}
                    onChange={(next) => void savePrivacy(next)}
                    label="Store full reports in my history"
                    description="When on, saved reports include evidence, previews and extracted text. When off, only the risk score, level, verdict and technique names are kept — never raw content."
                  />
                </div>
                {savingPrivacy ? <p className="text-xs text-slate-500">Saving preference…</p> : null}
                <InlineNote>
                  Sensitive values (OTP, PIN, card and account numbers) are masked before any preview is stored. This happens regardless of the setting above.
                </InlineNote>
                <div className="rounded-xl border border-white/8 bg-navy-900/40 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-300" /> Current mode
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {storeContent
                      ? 'Full-report storage is enabled. Exports (PDF/JSON) include the complete explainable report.'
                      : 'Privacy mode is active. Reports can still be opened, but raw previews and full evidence text are not stored.'}
                  </p>
                </div>
              </div>
            </Card>
          ) : null}

          {tab === 'language' ? (
            <Card className="p-5 sm:p-6">
              <SectionHeading eyebrow="Language" title="Report language" description="Explanations, actions and limitations follow this choice." />
              <div className="mt-5 space-y-3">
                {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition',
                      language === code
                        ? 'border-blue-400/40 bg-blue-500/10'
                        : 'border-white/8 bg-navy-900/40 hover:border-white/15',
                    )}
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{LANGUAGE_LABELS[code].native}</p>
                      <p className="text-xs text-slate-500">{LANGUAGE_LABELS[code].english} · includes romanized input detection</p>
                    </div>
                    {language === code ? <Check className="h-4 w-4 text-blue-300" /> : null}
                  </button>
                ))}
              </div>
              <InlineNote>
                Interface labels stay in English so evaluation is consistent. Analysis text is generated in the language you choose.
              </InlineNote>
              <div className="mt-4">
                <Button onClick={() => void saveLanguage()} loading={savingLang} disabled={language === (user.locale as Language)}>
                  <Save className="h-4 w-4" /> Save language
                </Button>
              </div>
            </Card>
          ) : null}

          {tab === 'system' ? (
            <Card className="p-5 sm:p-6">
              <SectionHeading eyebrow="System" title="Detection services" description="Configuration is reported honestly. Missing keys show as unavailable, never simulated." />
              <div className="mt-5 space-y-2.5">
                <SystemRow
                  icon={<Zap className="h-4 w-4" />}
                  label="Rule engine"
                  detail="Deterministic, 26 documented rules, always available"
                  state="online"
                />
                <SystemRow
                  icon={<Globe className="h-4 w-4" />}
                  label="AI interpretation"
                  detail={config ? (config.aiConfigured ? `${config.aiModel} configured` : 'No model configured — rules only') : 'Unknown'}
                  state={config?.aiConfigured ? 'online' : offline ? 'offline' : 'unavailable'}
                />
                <SystemRow
                  icon={<Database className="h-4 w-4" />}
                  label="Policy database"
                  detail={config ? (config.dbDriver === 'supabase' ? 'Supabase Postgres' : 'Local SQLite (node:sqlite)') : 'Unknown'}
                  state={offline ? 'offline' : 'online'}
                />
                <SystemRow
                  icon={<KeyRound className="h-4 w-4" />}
                  label="Threat intelligence"
                  detail={
                    config
                      ? [config.threatIntel.safeBrowsing ? 'Safe Browsing' : null, config.threatIntel.urlhaus ? 'URLhaus' : null].filter(Boolean).join(' + ') || 'No providers configured'
                      : 'Unknown'
                  }
                  state={config?.threatIntel.safeBrowsing || config?.threatIntel.urlhaus ? 'online' : 'unavailable'}
                />
                <SystemRow
                  icon={<Cpu className="h-4 w-4" />}
                  label="Screenshot OCR"
                  detail={config ? (config.ocrEnabled ? 'Enabled (Tesseract)' : 'Disabled on this server') : 'Unknown'}
                  state={config?.ocrEnabled ? 'online' : 'unavailable'}
                />
                <SystemRow
                  icon={<ShieldCheck className="h-4 w-4" />}
                  label="DNS / TLS inspection"
                  detail={config ? `${config.dnsLookup ? 'DNS on' : 'DNS off'} · ${config.tlsInspection ? 'TLS on' : 'TLS off'}` : 'Unknown'}
                  state={config?.dnsLookup ? 'online' : 'unavailable'}
                />
              </div>
              {offline ? (
                <InlineNote tone="warn">The API could not be reached, so live configuration could not be confirmed.</InlineNote>
              ) : null}
            </Card>
          ) : null}

          {tab === 'danger' ? (
            <Card className="border-red-400/25 p-5 sm:p-6">
              <SectionHeading eyebrow="Danger zone" title="Delete account" description="Permanently remove your profile, sessions and stored scans." />
              <div className="mt-5 rounded-xl border border-red-400/20 bg-red-500/5 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-red-200">
                  <AlertTriangle className="h-4 w-4" /> This cannot be undone
                </p>
                <p className="mt-1 text-xs leading-relaxed text-red-100/75">
                  Your login, language preference and every saved report will be deleted. Exported PDF/JSON files you already downloaded remain on your device.
                </p>
              </div>
              <Button variant="danger" className="mt-4" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-4 w-4" /> Delete my account
              </Button>
            </Card>
          ) : null}
        </div>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => (deleting ? undefined : setConfirmDelete(false))}
        title="Delete your account permanently?"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={deleting} disabled={deletePhrase.trim().toUpperCase() !== 'DELETE'} onClick={() => void deleteAccount()}>
              Delete forever
            </Button>
          </>
        }
      >
        <p>
          Type <span className="font-mono font-semibold text-white">DELETE</span> to confirm. All stored reports and your account will be removed immediately.
        </p>
        <Input value={deletePhrase} onChange={(e) => setDeletePhrase(e.target.value)} placeholder="DELETE" className="mt-3" autoFocus />
      </Modal>
    </div>
  );
}

function SystemRow({
  icon,
  label,
  detail,
  state,
}: {
  icon: ReactNode;
  label: string;
  detail: string;
  state: 'online' | 'offline' | 'unavailable';
}) {
  const styles = {
    online: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
    offline: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
    unavailable: 'border-slate-400/20 bg-white/5 text-slate-400',
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-navy-900/40 px-3.5 py-3">
      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', styles[state])}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-200">{label}</p>
        <p className="truncate text-xs text-slate-500">{detail}</p>
      </div>
      <Badge tone={state === 'online' ? 'green' : state === 'offline' ? 'amber' : 'neutral'}>{state}</Badge>
    </div>
  );
}
