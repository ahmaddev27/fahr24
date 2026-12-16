/**
 * Taxi fare range calculator (F24-205, ADR-0008). Pure: no I/O, no clock.
 *
 * Inputs: a TaxiTariffVersion and route metrics (integer meters, integer seconds).
 * Output: integer EUR cents, MIN-MAX.
 *
 * Formula
 *   distanceCost(m) = round( sum over tiers( metersInTier * centsPerKm ) / 1000 )
 *     A tier covers (previous.uptoMeters, uptoMeters]; the last tier is open-ended.
 *     The sum is exact in integers and rounded ONCE, so tier splits never add error.
 *   always = sum of surcharges with appliesWhen "always"
 *     (night / airport / manual are NOT applied here; they need request context).
 *
 *   MIN = max( minimumFareCents, baseFareCents + distanceCost(distanceMeters) + always )
 *
 *   inflatedMeters = round( distanceMeters * (10000 + distanceUncertaintyBps) / 10000 )
 *   waitingCost    = round( durationSeconds * maxWaitingShareBps * waitingCentsPerHour
 *                           / (10000 * 3600) )
 *   MAX = max( MIN, minimumFareCents,
 *              baseFareCents + distanceCost(inflatedMeters) + always + waitingCost )
 *
 * Rounding: round-half-up on non-negative integers, i.e. floor((n + d/2) / d).
 * Never fractional, never negative; MAX >= MIN >= minimumFareCents.
 */
import type { TaxiTariffVersion } from '@fahr24/contracts';

export interface RouteMetrics {
  distanceMeters: number;
  durationSeconds: number;
}

export interface FareBreakdown {
  baseCents: number;
  distanceMinCents: number;
  distanceMaxCents: number;
  alwaysSurchargesCents: number;
  waitingMaxCents: number;
}

export interface FareRange {
  minCents: number;
  maxCents: number;
  currency: 'EUR';
  breakdown: FareBreakdown;
}

const BPS = 10_000;
const SECONDS_PER_HOUR = 3_600;
const METERS_PER_KM = 1_000;

function roundDiv(numerator: number, denominator: number): number {
  return Math.floor((numerator + Math.floor(denominator / 2)) / denominator);
}

function assertNonNegativeInt(name: string, value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer`);
  }
}

function distanceCostCents(tariff: TaxiTariffVersion, meters: number): number {
  let previousLimit = 0;
  let weighted = 0;
  for (const tier of tariff.distanceTiers) {
    const limit = tier.uptoMeters ?? Number.POSITIVE_INFINITY;
    const inTier = Math.min(meters, limit) - previousLimit;
    if (inTier <= 0) break;
    weighted += inTier * tier.centsPerKm;
    previousLimit = limit;
  }
  return roundDiv(weighted, METERS_PER_KM);
}

function alwaysSurchargesCents(tariff: TaxiTariffVersion): number {
  return tariff.surcharges
    .filter((s) => s.appliesWhen === 'always')
    .reduce((sum, s) => sum + s.cents, 0);
}

function waitingMaxCents(tariff: TaxiTariffVersion, durationSeconds: number): number {
  const { maxWaitingShareBps } = tariff.rangeAssumptions;
  return roundDiv(
    durationSeconds * maxWaitingShareBps * tariff.waitingCentsPerHour,
    BPS * SECONDS_PER_HOUR,
  );
}

export function calculateFareRange(tariff: TaxiTariffVersion, route: RouteMetrics): FareRange {
  assertNonNegativeInt('distanceMeters', route.distanceMeters);
  assertNonNegativeInt('durationSeconds', route.durationSeconds);

  const baseCents = tariff.baseFareCents;
  const always = alwaysSurchargesCents(tariff);
  const floor = tariff.minimumFareCents;

  const distanceMinCents = distanceCostCents(tariff, route.distanceMeters);
  const minCents = Math.max(floor, baseCents + distanceMinCents + always);

  const inflated = roundDiv(
    route.distanceMeters * (BPS + tariff.rangeAssumptions.distanceUncertaintyBps),
    BPS,
  );
  const distanceMaxCents = distanceCostCents(tariff, inflated);
  const waiting = waitingMaxCents(tariff, route.durationSeconds);
  const maxCents = Math.max(minCents, baseCents + distanceMaxCents + always + waiting);

  return {
    minCents,
    maxCents,
    currency: 'EUR',
    breakdown: {
      baseCents,
      distanceMinCents,
      distanceMaxCents,
      alwaysSurchargesCents: always,
      waitingMaxCents: waiting,
    },
  };
}

export { resolveCity } from './city-resolver';
export { CITY_BOUNDARIES, type CityBoundary, type LngLat } from './city-boundaries';
