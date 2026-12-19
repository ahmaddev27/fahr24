import { z } from 'zod';
import { Coordinates } from './coordinates';
import { RouteSummary } from './routes';

export { Coordinates };

// Data-quality rule "UNKNOWN availability never becomes AVAILABLE" is enforced
// in runtime logic (providers, comparison engine), not by these schemas.

const isoDateTime = z.string().datetime({ offset: true });
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO date YYYY-MM-DD');
const urlString = z.string().url();
const nonNegativeInt = z.number().int().nonnegative();

export const Availability = z.enum(['AVAILABLE', 'UNAVAILABLE', 'UNKNOWN']);
export type Availability = z.infer<typeof Availability>;

export const QuoteSource = z.enum([
  'DEMO',
  'TAXI_TARIFF',
  'DEEP_LINK',
  'APP_LAUNCH',
  'AUTHORIZED_API',
]);
export type QuoteSource = z.infer<typeof QuoteSource>;

export const PriceKind = z.enum(['FIXED', 'ESTIMATE', 'RANGE']);
export type PriceKind = z.infer<typeof PriceKind>;

export const Fare = z
  .object({
    currency: z.literal('EUR'),
    kind: PriceKind,
    minAmountCents: nonNegativeInt,
    maxAmountCents: nonNegativeInt,
  })
  .refine((f) => f.maxAmountCents >= f.minAmountCents, {
    message: 'maxAmountCents must be >= minAmountCents',
    path: ['maxAmountCents'],
  });
export type Fare = z.infer<typeof Fare>;

const cents = z.number().int().nonnegative();

/** Parts of a taxi estimate, integer EUR cents. Carried as computed; clients never recompute. */
export const FareBreakdown = z.object({
  baseCents: cents,
  distanceMinCents: cents,
  distanceMaxCents: cents,
  alwaysSurchargesCents: cents,
  waitingMaxCents: cents,
  minimumFareCents: cents,
});
export type FareBreakdown = z.infer<typeof FareBreakdown>;

/**
 * The one definition of the taxi range formula, shared by the calculator and by clients that
 * check a breakdown against the fare it came with.
 *   min = max(minimumFare, base + distanceMin + always)
 *   max = max(min, minimumFare, base + distanceMax + always + waitingMax)
 */
export function fareRangeFromBreakdown(b: FareBreakdown): { minCents: number; maxCents: number } {
  const minCents = Math.max(
    b.minimumFareCents,
    b.baseCents + b.distanceMinCents + b.alwaysSurchargesCents,
  );
  const upper = b.baseCents + b.distanceMaxCents + b.alwaysSurchargesCents + b.waitingMaxCents;
  return { minCents, maxCents: Math.max(minCents, b.minimumFareCents, upper) };
}

export const TariffReference = z.object({
  versionId: z.string(),
  sourceUrl: urlString,
  validFrom: isoDate,
  validTo: isoDate.nullable(),
  breakdown: FareBreakdown.optional(),
});
export type TariffReference = z.infer<typeof TariffReference>;

/** Providers the API can emit. `Quote.providerId` stays a string so unknown ids never break parsing. */
export const PROVIDER_IDS = ['uber', 'bolt', 'freenow', 'taxi', 'demo'] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export const Quote = z.object({
  quoteId: z.string(),
  providerId: z.string(),
  productId: z.string(),
  productName: z.string(),
  availability: Availability,
  fare: Fare.nullable(),
  pickupEtaMinutes: nonNegativeInt.nullable(),
  tripDurationSeconds: nonNegativeInt.nullable(),
  source: QuoteSource,
  retrievedAt: isoDateTime,
  expiresAt: isoDateTime.nullable(),
  disclaimer: z.string().nullable(),
  bookingUrl: urlString.nullable(),
  appStoreUrls: z.object({ ios: urlString, android: urlString }).optional(),
  tariff: TariffReference.optional(),
});
export type Quote = z.infer<typeof Quote>;

export const CompareRequest = z.object({
  pickup: Coordinates,
  destination: Coordinates,
  sortBy: z.enum(['price', 'pickupEta']).optional(),
});
export type CompareRequest = z.infer<typeof CompareRequest>;

export const CompareResponse = z.object({
  requestId: z.string(),
  retrievedAt: isoDateTime,
  options: z.array(Quote),
  warnings: z.array(z.string()),
  /** Optional: absent from older servers, null when the route could not be estimated. */
  route: RouteSummary.nullable().optional(),
});
export type CompareResponse = z.infer<typeof CompareResponse>;

export const ErrorEnvelope = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
  requestId: z.string(),
});
export type ErrorEnvelope = z.infer<typeof ErrorEnvelope>;

export * from './routes';
export * from './places';
export * from './tariff';
export * from './auth';
export * from './favorites';
export * from './gdpr';
export * from './connections';
