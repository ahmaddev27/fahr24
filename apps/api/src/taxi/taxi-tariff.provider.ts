import type { Coordinates, Quote, TaxiTariffVersion } from '@fahr24/contracts';
import { calculateFareRange, resolveCity } from '@fahr24/fare-calculator';
import type { ProviderCapabilities, QuoteInput, QuoteProvider } from '@fahr24/provider-sdk';
import type { MapsGateway } from '../maps/maps.types';
import type { TariffGateway } from './tariff.gateway';

const DISCLAIMER =
  'Estimated range from the official taxi tariff. The meter decides the final fare.';

type CityResolver = (pickup: Coordinates) => string | null;

/**
 * Official-tariff taxi estimate. Silent (no quote, no error) when the pickup is
 * outside a supported city or no tariff is known for it. Never logs coordinates.
 */
export class TaxiTariffProvider implements QuoteProvider {
  readonly id = 'taxi' as const;

  constructor(
    private readonly tariffs: TariffGateway,
    private readonly maps: MapsGateway,
    private readonly cityOf: CityResolver = resolveCity,
    private readonly now: () => Date = () => new Date(),
  ) {}

  capabilities(): ProviderCapabilities {
    return { liveQuotes: false, pickupEta: false, fareEstimate: true, deepLink: false };
  }

  async quote({ pickup, destination, route: given }: QuoteInput): Promise<Quote[]> {
    const city = this.cityOf(pickup);
    if (!city) return [];
    const now = this.now();
    const tariff = await this.tariffs.findActive(city, now);
    if (!tariff) return [];
    if (given === null) return [];
    const route = given ?? (await this.maps.estimateRoute(pickup, destination));
    return [this.toQuote(tariff, route, now)];
  }

  private toQuote(
    tariff: TaxiTariffVersion,
    route: { distanceMeters: number; durationSeconds: number },
    now: Date,
  ): Quote {
    const range = calculateFareRange(tariff, route);
    return {
      quoteId: 'taxi:' + tariff.id,
      providerId: this.id,
      productId: 'taxi-tariff',
      productName: 'Taxi',
      availability: 'UNKNOWN',
      fare: {
        currency: range.currency,
        kind: 'RANGE',
        minAmountCents: range.minCents,
        maxAmountCents: range.maxCents,
      },
      pickupEtaMinutes: null,
      tripDurationSeconds: route.durationSeconds,
      source: 'TAXI_TARIFF',
      retrievedAt: now.toISOString(),
      expiresAt: null,
      disclaimer: DISCLAIMER,
      bookingUrl: null,
      tariff: {
        versionId: tariff.id,
        sourceUrl: tariff.sourceUrl,
        validFrom: tariff.validFrom,
        validTo: tariff.validUntil ?? null,
        breakdown: range.breakdown,
      },
    };
  }
}
