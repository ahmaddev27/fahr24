import type { Coordinates, TaxiTariffVersion } from '@fahr24/contracts';
import { Quote } from '@fahr24/contracts';
import { describe, expect, it, vi } from 'vitest';
import type { MapsGateway } from '../maps/maps.types';
import { InMemoryTariffGateway, NullTariffGateway } from './tariff.gateway';
import { TaxiTariffProvider } from './taxi-tariff.provider';

// SYNTHETIC, NON-OFFICIAL data. Not a real tariff.
const synthetic: TaxiTariffVersion = {
  id: 'testville-synthetic-v1',
  city: 'testville',
  currency: 'EUR',
  sourceUrl: 'https://example.invalid/synthetic-tariff',
  retrievedAt: '2026-01-01T00:00:00Z',
  validFrom: '2026-01-01',
  validUntil: null,
  baseFareCents: 100,
  distanceTiers: [{ uptoMeters: null, centsPerKm: 200 }],
  waitingCentsPerHour: 3000,
  minimumFareCents: 300,
  surcharges: [],
  rangeAssumptions: { maxWaitingShareBps: 1500, distanceUncertaintyBps: 500 },
};

const point: Coordinates = { lat: 1, lng: 1 };
const input = { pickup: point, destination: point };
const NOW = new Date('2026-06-01T10:00:00.000Z');

function maps(): MapsGateway & { estimateRoute: ReturnType<typeof vi.fn> } {
  return {
    autocomplete: vi.fn(),
    placeDetails: vi.fn(),
    estimateRoute: vi.fn().mockResolvedValue({ distanceMeters: 5000, durationSeconds: 900 }),
  };
}

function build(city: string | null, tariffs: TaxiTariffVersion[], m = maps()) {
  const provider = new TaxiTariffProvider(
    new InMemoryTariffGateway(tariffs),
    m,
    () => city,
    () => NOW,
  );
  return { provider, m };
}

describe('TaxiTariffProvider', () => {
  it('uses the route handed in by the orchestrator and never calls maps again', async () => {
    const { provider, m } = build('testville', [synthetic]);
    const [quote] = await provider.quote({
      ...input,
      route: { distanceMeters: 7000, durationSeconds: 1000 },
    });
    expect(m.estimateRoute).not.toHaveBeenCalled();
    expect(quote?.tripDurationSeconds).toBe(1000);
  });

  it('returns no quote and never calls maps when the orchestrator estimate failed (route null)', async () => {
    const { provider, m } = build('testville', [synthetic]);
    const quotes = await provider.quote({ ...input, route: null });
    expect(quotes).toEqual([]);
    expect(m.estimateRoute).not.toHaveBeenCalled();
  });

  it('estimates itself only when no route was provided at all', async () => {
    const { provider, m } = build('testville', [synthetic]);
    await provider.quote(input);
    expect(m.estimateRoute).toHaveBeenCalledTimes(1);
  });

  it('returns a TAXI_TARIFF RANGE quote with the tariff reference', async () => {
    const { provider } = build('testville', [synthetic]);
    const [quote] = await provider.quote(input);
    expect(Quote.parse(quote)).toBeTruthy();
    expect(quote!.source).toBe('TAXI_TARIFF');
    expect(quote!.providerId).toBe('taxi');
    expect(quote!.retrievedAt).toBe(NOW.toISOString());
    expect(quote!.fare?.kind).toBe('RANGE');
    expect(quote!.fare!.maxAmountCents).toBeGreaterThanOrEqual(quote!.fare!.minAmountCents);
    expect(quote!.tariff).toEqual({
      versionId: 'testville-synthetic-v1',
      sourceUrl: 'https://example.invalid/synthetic-tariff',
      validFrom: '2026-01-01',
      validTo: null,
      breakdown: expect.any(Object),
    });
    const b = quote!.tariff!.breakdown!;
    expect(b.distanceMaxCents).toBeGreaterThanOrEqual(b.distanceMinCents);
    expect(quote!.pickupEtaMinutes).toBeNull();
    expect(quote!.tripDurationSeconds).toBe(900);
  });

  it('carries a breakdown that reconciles with the fare range', async () => {
    const { provider } = build('testville', [synthetic]);
    const [quote] = await provider.quote({
      ...input,
      route: { distanceMeters: 20000, durationSeconds: 1800 },
    });
    const b = Quote.parse(quote).tariff!.breakdown!;
    const min = Math.max(
      b.minimumFareCents,
      b.baseCents + b.distanceMinCents + b.alwaysSurchargesCents,
    );
    const max = Math.max(
      min,
      b.baseCents + b.distanceMaxCents + b.alwaysSurchargesCents + b.waitingMaxCents,
    );
    expect(b.minimumFareCents).toBe(300);
    expect(quote!.fare).toMatchObject({ minAmountCents: min, maxAmountCents: max });
  });

  it('reconciles when the minimum fare applies', async () => {
    const { provider } = build('testville', [synthetic]);
    const [quote] = await provider.quote({
      ...input,
      route: { distanceMeters: 100, durationSeconds: 30 },
    });
    const b = quote!.tariff!.breakdown!;
    expect(b.baseCents + b.distanceMinCents + b.alwaysSurchargesCents).toBeLessThan(300);
    expect(quote!.fare).toMatchObject({ minAmountCents: 300 });
    expect(quote!.fare!.maxAmountCents).toBeGreaterThanOrEqual(300);
  });

  it('is silent when the city has no tariff, without calling maps', async () => {
    const { provider, m } = build('testville', []);
    await expect(provider.quote(input)).resolves.toEqual([]);
    expect(m.estimateRoute).not.toHaveBeenCalled();
  });

  it('is silent when the pickup is in no supported city', async () => {
    const { provider, m } = build(null, [synthetic]);
    await expect(provider.quote(input)).resolves.toEqual([]);
    expect(m.estimateRoute).not.toHaveBeenCalled();
  });

  it('is silent for real Berlin and Muenchen pickups until tariffs are seeded', async () => {
    const provider = new TaxiTariffProvider(new NullTariffGateway(), maps());
    await expect(
      provider.quote({ pickup: { lat: 52.52, lng: 13.405 }, destination: point }),
    ).resolves.toEqual([]);
    await expect(
      provider.quote({ pickup: { lat: 48.137, lng: 11.575 }, destination: point }),
    ).resolves.toEqual([]);
  });
});
