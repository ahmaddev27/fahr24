import { I18n } from 'i18n-js';
import { DEFAULT_LOCALE, LOCALES, messages, type Locale } from './messages';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export function createI18n(locale: Locale = DEFAULT_LOCALE): I18n {
  const i18n = new I18n(messages);
  i18n.defaultLocale = DEFAULT_LOCALE;
  i18n.enableFallback = true;
  i18n.locale = locale;
  return i18n;
}

export function switchLocale(i18n: I18n, locale: Locale): void {
  i18n.locale = locale;
}
