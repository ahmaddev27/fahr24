/**
 * Official Berlin taxi tariff, Tarifstufe 2 ("Tarif fuer sonstige Fahrten"), F24-203.
 *
 * Ordinance: Verordnung ueber Befoerderungsentgelte im Taxenverkehr vom 6. Dezember 2005
 * (GVBl. S. 763), tariff values last set by the Zwoelfte Verordnung vom 10. November 2022
 * (GVBl. S. 606), in force since 2022-12-20.
 * Official source: Gesetz- und Verordnungsblatt fuer Berlin, 78. Jahrgang, Nr. 52, 22.11.2022, S. 606
 *   https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/2022/ausgabe-nr-52-vom-22-11-2022-s-605-608.pdf
 * Retrieved 2026-12-18 (UTC). Verbatim text, clause mapping and exclusions:
 *   docs/tariffs/berlin/README.md
 *
 * Tariff changes need review by both founders. rangeAssumptions are judgment calls.
 */
import type { TaxiTariffVersion } from '@fahr24/contracts';

const SOURCE_URL =
  'https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/2022/ausgabe-nr-52-vom-22-11-2022-s-605-608.pdf';

export const BERLIN_TARIFF_VERSIONS: readonly TaxiTariffVersion[] = [
  {
    id: 'berlin-2022-12-20',
    city: 'berlin',
    currency: 'EUR',
    sourceUrl: SOURCE_URL,
    retrievedAt: '2026-12-18T16:11:00Z',
    validFrom: '2022-12-20',
    validUntil: null,
    baseFareCents: 430,
    distanceTiers: [
      { uptoMeters: 3_000, centsPerKm: 280 },
      { uptoMeters: 7_000, centsPerKm: 260 },
      { uptoMeters: null, centsPerKm: 210 },
    ],
    waitingCentsPerHour: 3_900,
    minimumFareCents: 430,
    surcharges: [
      {
        code: 'GROSSRAUM',
        label: 'Grossraumtaxi (5. bis 8. Person oder sperriges Gepaeck), pauschal',
        cents: 600,
        appliesWhen: 'manual',
      },
    ],
    rangeAssumptions: { distanceUncertaintyBps: 1_000, maxWaitingShareBps: 2_500 },
  },
];
