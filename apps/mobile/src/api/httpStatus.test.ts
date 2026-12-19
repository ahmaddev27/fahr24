import { describe, expect, it } from 'vitest';
import { UNAUTHORIZED_KINDS, kindForStatus } from './httpStatus';

describe('kindForStatus', () => {
  it.each([
    [400, 'validation'],
    [429, 'rateLimited'],
    [500, 'server'],
    [404, 'server'],
  ])('maps %i to %s by default', (status, kind) => {
    expect(kindForStatus(status)).toBe(kind);
  });

  it('lets client-specific codes extend and override the base map', () => {
    expect(kindForStatus(409, { 409: 'labelTaken' })).toBe('labelTaken');
    expect(kindForStatus(401, UNAUTHORIZED_KINDS)).toBe('unauthorized');
    expect(kindForStatus(429, { 429: 'limitReached' })).toBe('limitReached');
  });
});
