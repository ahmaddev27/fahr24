import type { TaxiTariffVersion } from "@fahr24/contracts";

/** Port: the provider depends on this, never on Prisma. */
export interface TariffGateway {
  /** The tariff in force for the city on that date, or null when none is known. */
  findActive(city: string, on: Date): Promise<TaxiTariffVersion | null>;
}

/** Used when no database is configured; keeps the taxi provider silent. */
export class NullTariffGateway implements TariffGateway {
  async findActive(): Promise<null> {
    return null;
  }
}

/** Deterministic fake for tests. */
export class InMemoryTariffGateway implements TariffGateway {
  constructor(private readonly tariffs: readonly TaxiTariffVersion[] = []) {}

  async findActive(city: string): Promise<TaxiTariffVersion | null> {
    return this.tariffs.find((t) => t.city === city) ?? null;
  }
}
