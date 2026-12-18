import type { TaxiTariffVersion } from '@fahr24/contracts';
import { isDeepStrictEqual } from 'node:util';

/** Minimal persistence port so the seeding rules are testable without a database. */
export interface TariffSeedPort {
  findById(id: string): Promise<TaxiTariffVersion | null>;
  create(version: TaxiTariffVersion): Promise<void>;
}

export interface SeedResult {
  created: number;
  unchanged: number;
}

// Missing validUntil and null are the same fact; compare on one shape.
const normalize = (v: TaxiTariffVersion) => ({ ...v, validUntil: v.validUntil ?? null });

/**
 * Insert-only (ADR-0008 immutability): create absent versions, never update, and throw when a
 * stored version no longer matches the reviewed data.
 */
export async function seedOfficialTariffs(
  port: TariffSeedPort,
  versions: readonly TaxiTariffVersion[],
): Promise<SeedResult> {
  const result: SeedResult = { created: 0, unchanged: 0 };
  for (const version of versions) {
    const stored = await port.findById(version.id);
    if (!stored) {
      await port.create(version);
      result.created += 1;
    } else if (isDeepStrictEqual(normalize(stored), normalize(version))) {
      result.unchanged += 1;
    } else {
      throw new Error(
        `Stored tariff ${version.id} differs from data; published versions are immutable. ` +
          'Add a new version instead of editing this one.',
      );
    }
  }
  return result;
}
