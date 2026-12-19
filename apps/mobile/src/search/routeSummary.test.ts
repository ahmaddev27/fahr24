import { describe, expect, it } from 'vitest';
import { createI18n } from '../i18n/i18n';
import { describeRoute, formatDistance, formatDuration, tripClipboardText } from './routeSummary';

describe('formatDistance', () => {
  it('uses meters below one km and localized km above', () => {
    expect(formatDistance(850, 'en')).toBe('850 m');
    expect(formatDistance(8240, 'en')).toBe('8.2 km');
    expect(formatDistance(8240, 'de')).toBe('8,2 km');
    expect(formatDistance(0, 'de')).toBe('0 m');
  });
});

describe('formatDuration', () => {
  it('shows minutes, at least one, and hours past 60', () => {
    expect(formatDuration(20, 'en')).toBe('1 min');
    expect(formatDuration(1260, 'en')).toBe('21 min');
    expect(formatDuration(3900, 'en')).toBe('1 h 5 min');
    expect(formatDuration(3900, 'de')).toBe('1 Std. 5 Min.');
    expect(formatDuration(7200, 'en')).toBe('2 h');
  });
});

describe('describeRoute', () => {
  const i18n = createI18n('en');
  it('is null without a route, so no card is shown', () => {
    expect(describeRoute(null, 'en', i18n)).toBeNull();
    expect(describeRoute(undefined, 'en', i18n)).toBeNull();
  });
  it('carries distance and duration with an accessibility label', () => {
    const view = describeRoute({ distanceMeters: 8240, durationSeconds: 1260 }, 'en', i18n);
    expect(view).toMatchObject({ distance: '8.2 km', duration: '21 min' });
    expect(view?.accessibilityLabel).toContain('8.2 km');
    expect(view?.accessibilityLabel).toContain('21 min');
  });
});

describe('tripClipboardText', () => {
  const coords = { pickupLat: '52.52', pickupLng: '13.405', destLat: '52.5', destLng: '13.3' };
  const i18n = createI18n('en');

  it('copies the address text the user picked', () => {
    const text = tripClipboardText(
      { ...coords, pickupText: 'Alexanderplatz, Berlin', destText: 'Flughafen BER' },
      i18n,
    );
    expect(text).toBe('Pickup: Alexanderplatz, Berlin\nDestination: Flughafen BER');
  });

  it('falls back to coordinates per end and says so', () => {
    const text = tripClipboardText({ ...coords, destText: 'Flughafen BER' }, i18n);
    expect(text).toBe(
      'Pickup: 52.52, 13.405 (coordinates, no address)\nDestination: Flughafen BER',
    );
  });

  it('treats blank text as missing', () => {
    const text = tripClipboardText({ ...coords, pickupText: '  ', destText: '' }, i18n);
    expect(text).toContain('Pickup: 52.52, 13.405 (coordinates, no address)');
    expect(text).toContain('Destination: 52.5, 13.3 (coordinates, no address)');
  });
});
