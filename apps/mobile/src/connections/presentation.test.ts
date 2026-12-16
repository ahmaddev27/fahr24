import { describe, expect, it } from 'vitest';
import { buildProviderRows } from './presentation';

const mockConnection = {
  id: 'c1',
  provider: 'mock' as const,
  status: 'CONNECTED' as const,
  createdAt: '2026-12-16T10:00:00.000Z',
};

describe('buildProviderRows', () => {
  it('offers mock and disables the real providers', () => {
    expect(buildProviderRows([], [])).toEqual([
      { provider: 'mock', status: 'available' },
      { provider: 'uber', status: 'disabled' },
      { provider: 'bolt', status: 'disabled' },
      { provider: 'freenow', status: 'disabled' },
    ]);
  });

  it('marks mock connected', () => {
    expect(buildProviderRows([mockConnection], [])[0]).toEqual({
      provider: 'mock',
      status: 'connected',
    });
  });

  it('disables mock when the server refused it', () => {
    expect(buildProviderRows([], ['mock'])[0]).toEqual({ provider: 'mock', status: 'disabled' });
  });
});
