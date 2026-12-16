import type { Coordinates, Quote } from '@fahr24/contracts';
import type { ProviderCapabilities, QuoteInput, QuoteProvider } from './types';

export interface DemoEnv {
  FAHR24_ENABLE_DEMO_PROVIDER?: string | undefined;
  NODE_ENV?: string | undefined;
}

export class DemoProviderDisabledError extends Error {
  constructor(reason: string) {
    super(`DemoProvider refused: ${reason}`);
    this.name = 'DemoProviderDisabledError';
  }
}

const isFlagOn = (env: DemoEnv): boolean => env.FAHR24_ENABLE_DEMO_PROVIDER === 'true';
const isProduction = (env: DemoEnv): boolean => env.NODE_ENV === 'production';

/** Boot-time guard: throws unless the flag is on and NODE_ENV is not production. */
export function assertDemoProviderAllowed(env: DemoEnv): void {
  if (isProduction(env) && isFlagOn(env)) {
    throw new DemoProviderDisabledError(
      'FAHR24_ENABLE_DEMO_PROVIDER must not be enabled in production',
    );
  }
  if (isProduction(env)) throw new DemoProviderDisabledError('not available in production');
  if (!isFlagOn(env))
    throw new DemoProviderDisabledError('FAHR24_ENABLE_DEMO_PROVIDER is not true');
}

/** Returns undefined when disabled; throws when the flag is on under production. */
export function createDemoProviderIfEnabled(
  env: DemoEnv,
  now?: () => Date,
): DemoProvider | undefined {
  if (isProduction(env) && isFlagOn(env)) assertDemoProviderAllowed(env);
  if (isProduction(env) || !isFlagOn(env)) return undefined;
  return new DemoProvider(env, now);
}

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

function distanceKm(a: Coordinates, b: Coordinates): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

interface DemoProduct {
  productId: string;
  productName: string;
  baseCents: number;
  perKmCents: number;
  etaMinutes: number | null;
  availability: 'AVAILABLE' | 'UNKNOWN';
}

const PRODUCTS: readonly DemoProduct[] = [
  {
    productId: 'demo-standard',
    productName: 'Demo Standard',
    baseCents: 400,
    perKmCents: 130,
    etaMinutes: 4,
    availability: 'AVAILABLE',
  },
  {
    productId: 'demo-comfort',
    productName: 'Demo Comfort',
    baseCents: 600,
    perKmCents: 170,
    etaMinutes: 7,
    availability: 'AVAILABLE',
  },
  {
    productId: 'demo-unknown',
    productName: 'Demo Unknown Availability',
    baseCents: 0,
    perKmCents: 0,
    etaMinutes: null,
    availability: 'UNKNOWN',
  },
];

const AVERAGE_SPEED_KMH = 30;
const DISCLAIMER = 'Synthetic demo data. Not a real price or availability.';
const EXPIRY_MS = 5 * 60 * 1000;

export class DemoProvider implements QuoteProvider {
  readonly id = 'demo' as const;

  constructor(
    env: DemoEnv,
    private readonly now: () => Date = () => new Date(),
  ) {
    assertDemoProviderAllowed(env);
  }

  capabilities(): ProviderCapabilities {
    return { liveQuotes: false, pickupEta: true, fareEstimate: true, deepLink: false };
  }

  async quote(input: QuoteInput): Promise<Quote[]> {
    const km = distanceKm(input.pickup, input.destination);
    const retrieved = this.now();
    const retrievedAt = retrieved.toISOString();
    const expiresAt = new Date(retrieved.getTime() + EXPIRY_MS).toISOString();
    const tripDurationSeconds = Math.round((km / AVERAGE_SPEED_KMH) * 3600);
    return PRODUCTS.map((p) => this.toQuote(p, km, tripDurationSeconds, retrievedAt, expiresAt));
  }

  private toQuote(
    p: DemoProduct,
    km: number,
    tripDurationSeconds: number,
    retrievedAt: string,
    expiresAt: string,
  ): Quote {
    const available = p.availability === 'AVAILABLE';
    const mid = p.baseCents + Math.round(km * p.perKmCents);
    return {
      quoteId: `demo:${p.productId}`,
      providerId: this.id,
      productId: p.productId,
      productName: p.productName,
      availability: p.availability,
      fare: available
        ? {
            currency: 'EUR',
            kind: 'ESTIMATE',
            minAmountCents: Math.round(mid * 0.9),
            maxAmountCents: Math.round(mid * 1.1),
          }
        : null,
      pickupEtaMinutes: p.etaMinutes,
      tripDurationSeconds: available ? tripDurationSeconds : null,
      source: 'DEMO',
      retrievedAt,
      expiresAt,
      disclaimer: DISCLAIMER,
      bookingUrl: null,
    };
  }
}
