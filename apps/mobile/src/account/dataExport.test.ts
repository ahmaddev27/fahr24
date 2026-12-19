import { describe, expect, it, vi } from 'vitest';
import type { DataExport } from '@fahr24/contracts';
import type { GdprClient } from '../api/gdpr';
import { exportAnnouncementKey, runDataExport } from './dataExport';

const data = { exportedAt: '2026-12-19T10:00:00.000Z' } as unknown as DataExport;
const clientReturning = (result: Awaited<ReturnType<GdprClient['exportData']>>): GdprClient => ({
  exportData: async () => result,
});

describe('runDataExport', () => {
  it('shares the pretty-printed JSON', async () => {
    const share = vi.fn().mockResolvedValue('shared');
    const result = await runDataExport(clientReturning({ status: 'success', data }), share);
    expect(result).toEqual({ status: 'shared' });
    expect(share).toHaveBeenCalledWith(JSON.stringify(data, null, 2));
  });

  it('reports a dismissed share sheet without an error', async () => {
    const share = vi.fn().mockResolvedValue('dismissed');
    const result = await runDataExport(clientReturning({ status: 'success', data }), share);
    expect(result).toEqual({ status: 'dismissed' });
  });

  it('does not share when the request fails', async () => {
    const share = vi.fn();
    const result = await runDataExport(
      clientReturning({ status: 'error', kind: 'rateLimited' }),
      share,
    );
    expect(result).toEqual({ status: 'error', kind: 'rateLimited' });
    expect(share).not.toHaveBeenCalled();
  });

  it('turns a failing share sheet into a generic error without its message', async () => {
    const share = vi.fn().mockRejectedValue(new Error('secret export content'));
    const result = await runDataExport(clientReturning({ status: 'success', data }), share);
    expect(result).toEqual({ status: 'error', kind: 'shareFailed' });
  });
});

describe('exportAnnouncementKey', () => {
  it('maps each state to a message key', () => {
    expect(exportAnnouncementKey({ status: 'idle' })).toBeNull();
    expect(exportAnnouncementKey({ status: 'busy' })).toBe('account.export.busy');
    expect(exportAnnouncementKey({ status: 'shared' })).toBe('account.export.done');
    expect(exportAnnouncementKey({ status: 'dismissed' })).toBeNull();
    // The inline error alert announces failures itself; announcing here would say it twice.
    expect(exportAnnouncementKey({ status: 'error', kind: 'server' })).toBeNull();
  });
});
