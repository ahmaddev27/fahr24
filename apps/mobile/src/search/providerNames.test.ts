import { PROVIDER_IDS } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import { PROVIDER_DISPLAY_NAMES, providerDisplayName } from './providerNames';

describe('provider display names', () => {
  it('has a display name for every contracts provider id', () => {
    for (const id of PROVIDER_IDS) {
      expect(PROVIDER_DISPLAY_NAMES[id]).toBeTruthy();
    }
  });

  it('uses the brand spelling', () => {
    expect(providerDisplayName('taxi')).toBe('Taxi');
    expect(providerDisplayName('uber')).toBe('Uber');
    expect(providerDisplayName('bolt')).toBe('Bolt');
    expect(providerDisplayName('freenow')).toBe('FREENOW');
  });

  it('falls back to the raw id for an id this app does not know', () => {
    expect(providerDisplayName('demo-taxi')).toBe('demo-taxi');
  });
});
