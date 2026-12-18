import type { TaxiTariffVersion } from '@fahr24/contracts';
import { isDeepStrictEqual } from 'node:util';

/** Minimal persistence port so the seeding rules are testable without a database. */
export interface TariffSeedPort {
  findById(id: string): Promise<TaxiTariffVersion | null>;
  create(version: TaxiTariffVersion): Promise<void>;
  /** Sets validUntil on an open version; the only update the seed performs. */
  close(id: string, validUntil: string): Promise<void>;
}

export interface SeedResult {
  created: number;
  closed: number;
  unchanged: number;
}

// Missing validUntil and null are the same fact; compare on one shape.
const normalize = (v: TaxiTariffVersion) => ({ ...v, validUntil: v.validUntil ?? null });

const DAY_MS = 86_400_000;
const dayAfter = (iso: string) => new Date(Date.parse(iso) + DAY_MS).toISOString().slice(0, 10);

const differs = (id: string) =>
  new Error(
    `Stored tariff ${id} differs from data; published versions are immutable. ` +
      'Add a new version instead of editing this one.',
  );

/** True when data only adds a validUntil to an open stored version (every other field equal). */
function isClosing(stored: TaxiTariffVersion, data: TaxiTariffVersion): boolean {
  if (stored.validUntil != null || data.validUntil == null) return false;
  return isDeepStrictEqual(normalize(stored), { ...normalize(data), validUntil: null });
}

/** A version closes only because a successor of the same city starts the next day. */
function assertClosable(data: TaxiTariffVersion, all: readonly TaxiTariffVersion[]): void {
  const until = data.validUntil as string;
  if (until < data.validFrom) {
    throw new Error(`Tariff ${data.id}: validUntil is before validFrom.`);
  }
  const successor = all
    .filter((o) => o.city === data.city && o.validFrom > data.validFrom)
    .sort((a, b) => a.validFrom.localeCompare(b.validFrom))[0];
  if (!successor) {
    throw new Error(`Tariff ${data.id} cannot be closed: no successor version in the data.`);
  }
  if (dayAfter(until) !== successor.validFrom) {
    throw new Error(
      `Tariff ${data.id}: validUntil must be the day before the successor's validFrom.`,
    );
  }
}

/**
 * Insert-only except closing (ADR-0008): create absent versions, set validUntil on an open
 * version once its successor is in the data, and throw on any other difference. Everything is
 * validated before the first write, and new versions are created before old ones are closed so
 * a crash never leaves a city without an active version.
 */
export async function seedOfficialTariffs(
  port: TariffSeedPort,
  versions: readonly TaxiTariffVersion[],
): Promise<SeedResult> {
  const result: SeedResult = { created: 0, closed: 0, unchanged: 0 };
  const toCreate: TaxiTariffVersion[] = [];
  const toClose: TaxiTariffVersion[] = [];
  for (const version of versions) {
    const stored = await port.findById(version.id);
    if (!stored) toCreate.push(version);
    else if (isDeepStrictEqual(normalize(stored), normalize(version))) result.unchanged += 1;
    else if (isClosing(stored, version)) {
      assertClosable(version, versions);
      toClose.push(version);
    } else throw differs(version.id);
  }
  for (const version of toCreate) await port.create(version);
  for (const version of toClose) await port.close(version.id, version.validUntil as string);
  result.created = toCreate.length;
  result.closed = toClose.length;
  return result;
}
