import type { TaxiTariffVersion } from '@fahr24/contracts';

/**
 * Official München taxi tariff (Taxitarifordnung der Landeshauptstadt München, Verordnung
 * vom 5. Februar 2021, zuletzt geändert 19.05.2026, MüABl. S. 480).
 *
 * Sources (official city law portal, retrieved 2026-12-18):
 *  - in force since 2026-07-01: https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410/version8/0.html
 *  - prior version (2024-04-01 to 2026-07-01, section "ab 01.01.2025"):
 *    https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410/version7/0.html
 *
 * Verbatim clauses, clause-to-field mapping, conversions and the "not modeled" list
 * (fixed airport/Messe/Hauptbahnhof fares, Tarifzone II, Tarifkorridor ...) are in
 * docs/tariffs/muenchen/README.md. Tariff changes need review by both founders.
 *
 * Conversions: centsPerKm = round(20 ct * 1000 / unitMeters); 74.07 m -> 270.01 -> 270,
 * 80.00 m -> 250. baseFareCents = Mindestfahrpreis 590 - first Schalteinheit 20 = 570.
 */
export const MUENCHEN_TARIFF_VERSIONS: readonly TaxiTariffVersion[] = [
  {
    id: 'muenchen-2025-01-01',
    city: 'muenchen',
    currency: 'EUR',
    sourceUrl: 'https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410/version7/0.html',
    retrievedAt: '2026-12-18T16:08:08.000Z',
    validFrom: '2025-01-01',
    validUntil: '2026-06-30',
    baseFareCents: 570,
    distanceTiers: [{ uptoMeters: null, centsPerKm: 270 }],
    waitingCentsPerHour: 3900,
    minimumFareCents: 590,
    surcharges: [
      { code: 'BICYCLE', label: 'Fahrräder (einmalig)', cents: 750, appliesWhen: 'manual' },
      {
        code: 'LARGE_TAXI',
        label: 'Großraumtaxi ab dem 5. Fahrgast (pauschal)',
        cents: 1000,
        appliesWhen: 'manual',
      },
    ],
    rangeAssumptions: { maxWaitingShareBps: 2500, distanceUncertaintyBps: 1000 },
  },
  {
    id: 'muenchen-2026-07-01',
    city: 'muenchen',
    currency: 'EUR',
    sourceUrl: 'https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410/version8/0.html',
    retrievedAt: '2026-12-18T16:07:55.000Z',
    validFrom: '2026-07-01',
    validUntil: null,
    baseFareCents: 570,
    distanceTiers: [
      { uptoMeters: 7000, centsPerKm: 270 },
      { uptoMeters: null, centsPerKm: 250 },
    ],
    waitingCentsPerHour: 3900,
    minimumFareCents: 590,
    surcharges: [
      { code: 'BICYCLE', label: 'Fahrräder (einmalig)', cents: 750, appliesWhen: 'manual' },
      {
        code: 'LARGE_TAXI',
        label: 'Großraumtaxi ab dem 5. Fahrgast (pauschal)',
        cents: 1000,
        appliesWhen: 'manual',
      },
    ],
    rangeAssumptions: { maxWaitingShareBps: 2500, distanceUncertaintyBps: 1000 },
  },
];
