import { describe, it, expect } from 'vitest';
import { createI18n } from '../i18n/i18n';
import { describeErrorState, retryAction } from './errorState';

describe('describeErrorState', () => {
  it('derives offline from the network kind', () => {
    expect(describeErrorState('network')).toEqual({ variant: 'offline', retryable: true });
  });

  it.each([
    ['timeout', 'timeout', true],
    ['server', 'server', true],
    ['invalidResponse', 'invalidResponse', true],
    ['validation', 'validation', false],
    ['unauthorized', 'unauthorized', false],
    ['labelTaken', 'labelTaken', false],
    ['limitReached', 'limitReached', false],
    ['rateLimited', 'rateLimited', false],
    ['disabled', 'disabled', false],
    ['notFound', 'notFound', false],
    ['providerUnavailable', 'providerUnavailable', false],
    ['cancelled', 'cancelled', false],
    ['providerFailed', 'providerFailed', true],
    ['browserFailed', 'browserFailed', true],
    ['somethingElse', 'generic', true],
  ])('maps %s to %s (retryable=%s)', (kind, variant, retryable) => {
    expect(describeErrorState(kind)).toEqual({ variant, retryable });
  });

  it('falls back to a generic state for unknown kinds, never raw text', () => {
    expect(describeErrorState('HTTP 500: stack trace')).toEqual({
      variant: 'generic',
      retryable: true,
    });
  });

  it('has de and en copy for every variant', () => {
    for (const locale of ['de', 'en'] as const) {
      const i18n = createI18n(locale);
      for (const variant of [
        'offline',
        'timeout',
        'server',
        'validation',
        'invalidResponse',
        'unauthorized',
        'labelTaken',
        'limitReached',
        'rateLimited',
        'disabled',
        'notFound',
        'providerUnavailable',
        'providerFailed',
        'browserFailed',
        'cancelled',
        'generic',
      ]) {
        expect(i18n.t(`states.${variant}.title`)).not.toMatch(/missing/i);
        expect(i18n.t(`states.${variant}.message`)).not.toMatch(/missing/i);
      }
      expect(i18n.t('states.retry')).not.toMatch(/missing/i);
    }
  });
});

describe('retryAction', () => {
  const onRetry = () => undefined;
  it('offers retry only when the kind is retryable and a handler exists', () => {
    expect(retryAction('network', onRetry)).toBe(onRetry);
    expect(retryAction('validation', onRetry)).toBeNull();
    expect(retryAction('server', undefined)).toBeNull();
  });
});

describe('favorite-save error copy (F-14)', () => {
  it('has de and en copy for the cap and rate-limit errors, never raw text', () => {
    for (const locale of ['de', 'en'] as const) {
      const i18n = createI18n(locale);
      for (const kind of ['limitReached', 'rateLimited', 'labelTaken']) {
        expect(i18n.t(`favorites.errors.${kind}`)).not.toMatch(/missing|favorites\.errors/i);
      }
    }
  });
});
