import { describe, expect, it } from 'vitest';
import { messages } from '../i18n/messages';
import { TABS } from './tabs';

const get = (obj: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);

describe('tab config', () => {
  it('lists Suche, Favoriten and Konto in order, with search as the index route', () => {
    expect(TABS.map((tab) => tab.name)).toEqual(['index', 'favorites', 'account']);
  });

  it('has a title in every locale for each tab', () => {
    for (const tab of TABS) {
      expect(typeof get(messages.de, tab.titleKey)).toBe('string');
      expect(typeof get(messages.en, tab.titleKey)).toBe('string');
    }
  });

  it('has a distinct icon per tab', () => {
    expect(new Set(TABS.map((tab) => tab.icon)).size).toBe(TABS.length);
  });
});
