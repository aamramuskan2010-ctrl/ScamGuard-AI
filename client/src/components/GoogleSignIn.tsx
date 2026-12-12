import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { useLocale } from '../context/LocaleContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityServices {
  initialize(options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      width?: number;
      logo_alignment?: 'left' | 'center';
    },
  ): void;
  disableAutoSelect(): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleIdentityServices } };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-scamguard-gsi]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Google script failed to load.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.scamguardGsi = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Google script failed to load.'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Real Google sign-in through Google Identity Services. The browser receives a
 * signed ID token and the server verifies it. When the deployment has no
 * GOOGLE_CLIENT_ID the option is shown disabled instead of pretending to work.
 */
export function GoogleSignIn({ next }: { next: string }) {
  const { config } = useConfig();
  const { googleLogin } = useAuth();
  const { locale } = useLocale();
  const toast = useToast();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clientId = config?.googleClientId ?? null;

  const onCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        setError('Google did not return a credential. Please try again.');
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const user = await googleLogin(response.credential, locale);
        toast.success(`Welcome, ${user.name.split(' ')[0]}`, 'Signed in with Google.');
        navigate(next, { replace: true });
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not sign in with Google. Please try again.');
      } finally {
        setBusy(false);
      }
    },
    [googleLogin, locale, navigate, next, toast],
  );

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        const api = window.google?.accounts?.id;
        const container = containerRef.current;
        if (cancelled || !api || !container) return;
        api.initialize({
          client_id: clientId,
          callback: onCredential,
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        container.replaceChildren();
        api.renderButton(container, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: Math.max(220, Math.min(320, container.clientWidth || 320)),
        });
        setRendered(true);
      })
      .catch(() => {
        if (!cancelled) setError('Google sign-in could not load. Use email and password below.');
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, onCredential]);

  if (!config) {
    return <div className="h-11 w-full animate-pulse rounded-lg border border-white/10 bg-white/5" aria-hidden="true" />;
  }

  if (!clientId) {
    return (
      <div>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="flex w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-400"
        >
          <GoogleMark />
          Continue with Google
          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-slate-500">
            Not configured
          </span>
        </button>
        <p className="mt-2 text-center text-[0.68rem] leading-relaxed text-slate-500">
          Google sign-in is not enabled on this deployment yet. Continue with email below.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="relative flex min-h-11 w-full items-center justify-center">
        <div ref={containerRef} className="flex w-full justify-center [color-scheme:dark]" />
        {!rendered && !error ? (
          <div className="flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-white/10 bg-white/5 text-sm font-semibold text-slate-300">
            <GoogleMark /> Continue with Google
          </div>
        ) : null}
        {busy ? (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-navy-950/70 text-xs font-semibold text-slate-200">
            Signing you in...
          </div>
        ) : null}
      </div>
      {error ? (
        <p className="mt-2 text-center text-[0.7rem] leading-relaxed text-red-200" role="alert">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-center text-[0.66rem] leading-relaxed text-slate-500">
          Google verifies your email. ScamGuard never receives your Google password.
        </p>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <span aria-hidden="true" className="text-base font-black tracking-tight">
      <span className="text-[#4285F4]">G</span>
      <span className="text-[#EA4335]">o</span>
      <span className="text-[#FBBC05]">o</span>
      <span className="text-[#4285F4]">g</span>
      <span className="text-[#34A853]">l</span>
      <span className="text-[#EA4335]">e</span>
    </span>
  );
}
