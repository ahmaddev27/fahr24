import type { TaxiTariffVersion } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import { seedOfficialTariffs, type TariffSeedPort } from './seed-official';

const v: TaxiTariffVersion = {
  id: 'x-2026-01-01',
  city: 'x',
  currency: 'EUR',
  sourceUrl: 'https://example.org/t',
  retrievedAt: '2026-12-18T16:00:00.000Z',
  validFrom: '2026-01-01',
  validUntil: null,
  baseFareCents: 100,
  distanceTiers: [{ uptoMeters: null, centsPerKm: 270 }],
  waitingCentsPerHour: 3900,
  minimumFareCents: 150,
  surcharges: [],
  rangeAssumptions: { maxWaitingShareBps: 2500, distanceUncertaintyBps: 1000 },
};

function fakePort(initial: TaxiTariffVersion[] = []): TariffSeedPort & {
  rows: Map<string, TaxiTariffVersion>;
} {
  const rows = new Map(initial.map((t) => [t.id, t]));
  return {
    rows,
    findById: async (id) => rows.get(id) ?? null,
    create: async (t) => void rows.set(t.id, t),
    close: async (id, validUntil) => {
      const row = rows.get(id);
      if (row) rows.set(id, { ...row, validUntil });
    },
  };
}

describe('seedOfficialTariffs', () => {
  it('creates absent versions and is idempotent', async () => {
    const port = fakePort();
    expect(await seedOfficialTariffs(port, [v])).toEqual({ created: 1, closed: 0, unchanged: 0 });
    expect(await seedOfficialTariffs(port, [v])).toEqual({ created: 0, closed: 0, unchanged: 1 });
  });

  it('fails loudly, without updating, when a stored version differs', async () => {
    const port = fakePort([{ ...v, minimumFareCents: 999 }]);
    await expect(seedOfficialTariffs(port, [v])).rejects.toThrow(/x-2026-01-01.*differs/);
    expect(port.rows.get(v.id)?.minimumFareCents).toBe(999);
  });

  describe('closing a version (ADR-0008 decision 1)', () => {
    const next: TaxiTariffVersion = { ...v, id: 'x-2027-01-01', validFrom: '2027-01-01' };
    const closed: TaxiTariffVersion = { ...v, validUntil: '2026-12-31' };

    it('closes an open version when a successor is added', async () => {
      const port = fakePort([v]);
      const result = await seedOfficialTariffs(port, [closed, next]);
      expect(result).toEqual({ created: 1, closed: 1, unchanged: 0 });
      expect(port.rows.get(v.id)?.validUntil).toBe('2026-12-31');
      expect(port.rows.has(next.id)).toBe(true);
    });

    it('is idempotent once closed', async () => {
      const port = fakePort([closed, next]);
      expect(await seedOfficialTariffs(port, [closed, next])).toEqual({
        created: 0,
        closed: 0,
        unchanged: 2,
      });
    });

    it('refuses to close without a successor', async () => {
      const port = fakePort([v]);
      await expect(seedOfficialTariffs(port, [closed])).rejects.toThrow(/x-2026-01-01.*successor/);
      expect(port.rows.get(v.id)?.validUntil).toBeNull();
    });

    it('refuses when validUntil is not the day before the successor', async () => {
      const port = fakePort([v]);
      const gap = { ...v, validUntil: '2026-12-30' };
      await expect(seedOfficialTariffs(port, [gap, next])).rejects.toThrow(
        /x-2026-01-01.*day before/,
      );
      expect(port.rows.get(v.id)?.validUntil).toBeNull();
    });

    it('refuses to change an existing validUntil', async () => {
      const port = fakePort([closed, next]);
      const moved = { ...closed, validUntil: '2026-12-30' };
      await expect(seedOfficialTariffs(port, [moved, next])).rejects.toThrow(/differs/);
    });

    it('refuses to re-open a closed version', async () => {
      const port = fakePort([closed, next]);
      await expect(seedOfficialTariffs(port, [v, next])).rejects.toThrow(/differs/);
    });

    it('refuses to close while another field differs', async () => {
      const port = fakePort([v]);
      const edited = { ...closed, minimumFareCents: 999 };
      await expect(seedOfficialTariffs(port, [edited, next])).rejects.toThrow(/differs/);
      expect(port.rows.get(v.id)?.validUntil).toBeNull();
    });
  });
});
