import type { TaxiTariffVersion } from '@fahr24/contracts';
import { describe, expect, it } from 'vitest';
import { toPrismaCreateInput } from './to-prisma';

const version: TaxiTariffVersion = {
  id: 'x-2026-01-01',
  city: 'x',
  currency: 'EUR',
  sourceUrl: 'https://example.org/t',
  retrievedAt: '2026-12-18T16:00:00.000Z',
  validFrom: '2026-01-01',
  validUntil: '2026-06-30',
  baseFareCents: 100,
  distanceTiers: [
    { uptoMeters: 7000, centsPerKm: 270 },
    { uptoMeters: null, centsPerKm: 250 },
  ],
  waitingCentsPerHour: 3900,
  minimumFareCents: 150,
  surcharges: [{ code: 'BIKE', label: 'Bike', cents: 750, appliesWhen: 'manual' }],
  rangeAssumptions: { maxWaitingShareBps: 2500, distanceUncertaintyBps: 1000 },
};

describe('toPrismaCreateInput', () => {
  it('flattens range assumptions, converts dates and numbers tiers by position', () => {
    const input = toPrismaCreateInput(version);
    expect(input.retrievedAt).toEqual(new Date('2026-12-18T16:00:00.000Z'));
    expect(input.validFrom).toEqual(new Date('2026-01-01'));
    expect(input.validUntil).toEqual(new Date('2026-06-30'));
    expect(input.maxWaitingShareBps).toBe(2500);
    expect(input.distanceUncertaintyBps).toBe(1000);
    expect(input.distanceTiers).toEqual({
      create: [
        { position: 0, uptoMeters: 7000, centsPerKm: 270 },
        { position: 1, uptoMeters: null, centsPerKm: 250 },
      ],
    });
    expect(input.surcharges).toEqual({
      create: [{ code: 'BIKE', label: 'Bike', cents: 750, appliesWhen: 'manual' }],
    });
  });

  it('maps a missing validUntil to null', () => {
    expect(toPrismaCreateInput({ ...version, validUntil: undefined }).validUntil).toBeNull();
  });
});
