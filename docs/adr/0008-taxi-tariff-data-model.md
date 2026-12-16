# ADR-0008: Taxi tariff data model

**Status:** Accepted. **Date:** 2026-12-16.

## Context

The taxi option (ADR-0001) is the only priced offer we can stand behind: a fare range computed from an official municipal tariff. German taxi tariffs are set by city ordinance, change on dates announced in advance, and differ in shape (base fare, tiered per-km rates, waiting time, minimum fare, optional surcharges). A wrong or silently edited number produces a wrong price shown to users, so the model must be auditable and must always say where its numbers came from.

## Decision

1. **Versioned with validity.** A `TaxiTariffVersion` is immutable once published. A tariff change creates a new version with its own `validFrom`; the previous version gets a `validUntil`. Rows are never updated in place, so any quote can be traced to the exact version in force (`Quote.tariff.versionId`). In the database `(city, validFrom)` is unique.
2. **Conventions.** Money is integer EUR cents (`currency` is the literal `"EUR"`). Distances are integer meters, durations integer seconds. `validFrom` and `validUntil` are ISO dates (`YYYY-MM-DD`); `retrievedAt` is an ISO date-time. `city` is a lowercase key string, not an enum, so adding a city is data, not a contract change.
3. **Fields.** Identity (`id`, `city`, `currency`); provenance (`sourceUrl`, `retrievedAt`, `validFrom`, optional `validUntil`); `baseFareCents`; `distanceTiers` (ordered, strictly increasing `uptoMeters`, last tier `uptoMeters: null`, each with `centsPerKm`); `waitingCentsPerHour`; `minimumFareCents`; generic `surcharges` (`code`, `label`, `cents`, `appliesWhen: always | night | airport | manual`); `rangeAssumptions`.
4. **Fare range derivation (implemented in F24-205).** The tariff carries the assumptions that widen a point estimate, so they are versioned and reviewed together with the numbers. The lower bound is base fare plus tiered distance cost, floored at `minimumFareCents`, plus `always` surcharges. The upper bound inflates the route distance by `rangeAssumptions.distanceUncertaintyBps` and adds waiting cost for `maxWaitingShareBps` of the route duration (traffic and stops), again floored at the minimum fare. Both are basis points (0 to 10000). Optional surcharges (`night`, `airport`, `manual`) are applied only when the request says so. The calculator output is a `Fare` of kind `RANGE`.
5. **Provenance is mandatory.** Every version carries an official `sourceUrl` and `retrievedAt`. The schema rejects versions without them. Fares are never invented.
6. **Real numbers need review.** This ADR and its issue (F24-201) define the shape only and contain no real tariff. Real Berlin and München tariffs (F24-203, F24-204) must cite the official source URL and retrieval date in the data file, ship golden test cases, and be reviewed by both founders. Test fixtures for the model use clearly synthetic placeholder data (city `testville`).
7. **Storage.** Zod in `packages/contracts` is the single API definition. Prisma (`apps/api/prisma/schema.prisma`) mirrors it with child tables for tiers and surcharges. Database setup, migrations and seeding are F24-202; until then nothing in lint, typecheck, test or CI requires a database or a generated Prisma client.

## Consequences

- Tariff updates are additive and auditable; history is kept for old quotes.
- The spec sketch (section 5.2) used `validTo` and `waitingCentsPerHour`; the schema uses `validUntil` (nullable or omitted) and adds `minimumFareCents` and `rangeAssumptions`. The `Quote.tariff.validTo` reference field is unchanged and maps from `validUntil`.
- A fare structure that does not fit this shape (for example flat zone prices) needs a new ADR that supersedes or extends this one.
- Range assumptions are judgment calls and must be disclosed in Offer Detail and reviewed with the numbers.
