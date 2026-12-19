import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { I18n } from 'i18n-js';
import { createI18n } from './i18n';
import { DEFAULT_LOCALE, type Locale } from './messages';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, options?: Record<string, unknown>) => string;
  i18n: I18n;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const value = useMemo<LocaleContextValue>(() => {
    const i18n = createI18n(locale);
    return { locale, setLocale, t: (key, options) => i18n.t(key, options), i18n };
  }, [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used inside LocaleProvider');
  return ctx;
}
