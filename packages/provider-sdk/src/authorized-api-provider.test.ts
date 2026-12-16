import { describe, it, expect } from 'vitest';
import {
  AuthorizedApiDisabledError,
  DisabledAuthorizedApiProvider,
  type AuthorizedApiProvider,
} from './authorized-api-provider';

const input = {
  pickup: { lat: 52.52, lng: 13.405 },
  destination: { lat: 52.5, lng: 13.45 },
};

describe('DisabledAuthorizedApiProvider', () => {
  it('throws AuthorizedApiDisabledError from quote', async () => {
    const provider = new DisabledAuthorizedApiProvider('uber');
    await expect(provider.quote(input)).rejects.toBeInstanceOf(AuthorizedApiDisabledError);
  });

  it('names the provider in the error without leaking trip input', async () => {
    const provider = new DisabledAuthorizedApiProvider('bolt');
    const error = await provider.quote(input).catch((e: Error) => e);
    expect((error as Error).message).toContain('bolt');
    expect((error as Error).message).not.toContain('52.52');
  });

  it('has every authorized capability flag set to false', () => {
    const provider = new DisabledAuthorizedApiProvider('freenow');
    expect(provider.authorizedCapabilities).toEqual({
      liveQuotes: false,
      deepLinkBooking: false,
      cancellation: false,
    });
  });

  it('reports no QuoteProvider capabilities', () => {
    const caps = new DisabledAuthorizedApiProvider('uber').capabilities();
    expect(Object.values(caps).every((flag) => flag === false)).toBe(true);
  });

  it('satisfies the AuthorizedApiProvider interface', () => {
    const provider: AuthorizedApiProvider = new DisabledAuthorizedApiProvider('uber');
    expect(provider.id).toBe('uber');
  });
});
