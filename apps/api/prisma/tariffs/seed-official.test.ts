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
  };
}

describe('seedOfficialTariffs', () => {
  it('creates absent versions and is idempotent', async () => {
    const port = fakePort();
    expect(await seedOfficialTariffs(port, [v])).toEqual({ created: 1, unchanged: 0 });
    expect(await seedOfficialTariffs(port, [v])).toEqual({ created: 0, unchanged: 1 });
  });

  it('fails loudly, without updating, when a stored version differs', async () => {
    const port = fakePort([{ ...v, minimumFareCents: 999 }]);
    await expect(seedOfficialTariffs(port, [v])).rejects.toThrow(/x-2026-01-01.*differs/);
    expect(port.rows.get(v.id)?.minimumFareCents).toBe(999);
  });
});
