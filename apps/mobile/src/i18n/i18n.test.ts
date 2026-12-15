import { describe, it, expect } from 'vitest';
import { createI18n, isLocale, switchLocale } from './i18n';
import { messages } from './messages';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('i18n', () => {
  it('defaults to German', () => {
    expect(createI18n().t('home.title')).toBe('Willkommen bei Fahr24');
  });

  it('switches between de and en', () => {
    const i18n = createI18n('de');
    switchLocale(i18n, 'en');
    expect(i18n.t('settings.title')).toBe('Settings');
    switchLocale(i18n, 'de');
    expect(i18n.t('settings.title')).toBe('Einstellungen');
  });

  it('has identical key sets in de and en', () => {
    expect(keys(messages.en).sort()).toEqual(keys(messages.de).sort());
  });

  it('guards locale values', () => {
    expect(isLocale('en')).toBe(true);
    expect(isLocale('xx')).toBe(false);
  });
});
