import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Language } from '../lib/types';
import { useAuth } from './AuthContext';

interface LocaleContextValue {
  locale: Language;
  setLocale: (locale: Language) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

const STORAGE_KEY = 'scamguard.locale';
const SUPPORTED: Language[] = ['en', 'hi', 'te'];

function initialLocale(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED.includes(stored as Language)) return stored as Language;
  } catch {
    /* ignore */
  }
  return 'en';
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [locale, setLocaleState] = useState<Language>(initialLocale);

  // Adopt the account preference once when signed in, unless the visitor has
  // already picked a language in this browser.
  useEffect(() => {
    if (!user) return;
    let explicit = false;
    try {
      explicit = Boolean(localStorage.getItem(STORAGE_KEY));
    } catch {
      /* ignore */
    }
    if (!explicit && SUPPORTED.includes(user.locale as Language)) {
      setLocaleState(user.locale as Language);
    }
  }, [user]);

  const setLocale = useCallback((next: Language) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used inside LocaleProvider');
  return ctx;
}

export const LANGUAGE_LABELS: Record<Language, { native: string; english: string; code: string }> = {
  en: { native: 'English', english: 'English', code: 'EN' },
  hi: { native: 'हिन्दी', english: 'Hindi', code: 'HI' },
  te: { native: 'తెలుగు', english: 'Telugu', code: 'TE' },
};
