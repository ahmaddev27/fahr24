# Taxi tariff maintenance runbook (F24-210)

How to notice a tariff change, add it as a new version, prove it, and get it reviewed. The data
model is [ADR-0008](../adr/0008-taxi-tariff-data-model.md); the contract is
[`packages/contracts/src/tariff.ts`](../../packages/contracts/src/tariff.ts); the calculator is
[`packages/fare-calculator`](../../packages/fare-calculator/README.md). Project rule
([`CLAUDE.md`](../../CLAUDE.md)): cite the official source URL and retrieval date in the data
file, add golden test cases, and have both founders review. A wrong tariff is a wrong price shown
to users, so none of the steps below is optional.

Layout (per city `<city>`, a lowercase ASCII key such as `berlin`, `muenchen`):

| Path                                       | Purpose                                     |
| ------------------------------------------ | ------------------------------------------- |
| `apps/api/prisma/tariffs/<city>.ts`        | Versions (data) with source header comment  |
| `apps/api/prisma/tariffs/<city>.test.ts`   | Schema, contiguity and golden cases         |
| `apps/api/prisma/tariffs/index.ts`         | Collects every city file for seeding        |
| `docs/tariffs/<city>/README.md`            | Verbatim clauses, mapping table, exclusions |
| `apps/api/prisma/tariffs/seed-official.ts` | Insert-only seeding rules (see section 2.8) |

## 1. Watching for changes

| City    | Where changes appear                                                                                                                                                                    |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| München | Version list at <https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410.html> (each version shows "gültig seit"/"gültig von ... bis ...") and the Münchner Amtsblatt (MüABl.).     |
| Berlin  | Gesetz- und Verordnungsblatt für Berlin (GVBl.) and the consolidated text at <https://gesetze.berlin.de/perma?a=TaxBefEntgV_BE> (a JavaScript app: open it in a browser, `curl` fails). |

- Cadence: check both sources monthly, plus whenever the press or a city announcement mentions
  taxi fares. Tariffs are announced before they take effect, so there is normally lead time.
- Owner: to be assigned by the founders. Until then nobody is on the hook, so assign this first.
- A change is real only when it appears in an official text (section 3). A news article or a
  taxi-company site is a reason to look, never a reason to edit data.

## 2. Adding a version

One issue, one branch (`feat/F24-xxx-<city>-tariff-<validFrom>`), one draft PR per city change.

1. Open the issue. Link the official announcement and the planned `validFrom`.
2. Write the failing golden tests first (section 4) and see them fail.
3. Append a new entry to `apps/api/prisma/tariffs/<city>.ts`. Never edit an existing entry
   except the one allowed change in step 4.
   - `id` is `<city>-<validFrom>`, e.g. `muenchen-2026-07-01`. `city` is the same lowercase key
     as in the existing file; a new city key is data, not a contract change (ADR-0008).
   - `validFrom` is the date the ordinance takes effect (an ISO date), not the publication date.
4. Close the previous version: set its `validUntil` to the day before the new `validFrom`
   (contiguous, no gap, no overlap). Only the newest version has `validUntil: null`.
5. Encode every number in integer EUR cents (and integer metres/seconds). Never use floats.
   - Unit prices: the ordinance often says "0,20 Euro je N Meter". Convert with
     `centsPerKm = round(20 * 1000 / metres)`, for example 74.07 m gives 270.01 and is stored as
     270; 80.00 m gives 250. Write the conversion and the rounding in the file header comment
     and in the city README. The rounding error is bounded by the discrete-meter tolerance in
     section 4.
   - `baseFareCents` and `minimumFareCents` follow the ordinance wording. If the minimum fare
     already contains the first meter unit, base fare is minimum fare minus that unit; say so.
6. `rangeAssumptions` (`maxWaitingShareBps`, `distanceUncertaintyBps`) are reviewed values, not
   copied defaults. Start from the previous version, state why the value still holds (or what
   changed), and have the founders confirm it in the PR.
7. Flag everything ADR-0008 cannot model (fixed airport or fair fares, zone tariffs, surcharges
   that need context we do not have) as an exclusion in `docs/tariffs/<city>/README.md`. Do not
   approximate them with a surcharge. A model change needs a new ADR and a founder decision.
8. Seeding behaviour (`seed-official.ts`): the seed inserts versions that are absent and never
   edits a published version. The one allowed change is closing an open version: setting
   `validUntil` from null to the day before the successor's `validFrom`, when the successor is
   added in the same data file. Any other difference between the stored row and the data
   throws, including changing an existing `validUntil`. So a mistake in a published version
   cannot be fixed by editing the data (section 5).
9. Add the city file to `index.ts` if it is new, then write `docs/tariffs/<city>/README.md`
   (section 3).

## 3. Required citation

- Official source only: the ordinance itself, the Amtsblatt or GVBl. issue, or the official law
  portal. Secondary sites (taxi companies, comparison sites, press) are hints for where to look
  and never a source.
- In the data: `sourceUrl` (official URL of the text for that version) and `retrievedAt` (ISO
  date-time of retrieval) on every version. The schema rejects versions without them.
- In the data file: a header comment with the ordinance title and date, the source URLs, the
  retrieval date, the conversions, and a pointer to the city README.
- In `docs/tariffs/<city>/README.md`: the relevant clauses quoted verbatim in German (official
  works are public domain under § 5 UrhG), and a table mapping each clause to a field and value:

  | Clause              | Field              | Value |
  | ------------------- | ------------------ | ----- |
  | `§ 2 Abs. 1 a) ...` | `minimumFareCents` | 590   |

  Also list sources that could not be retrieved, interpretations (for example whether a rate
  applies marginally or to the whole trip), and the exclusions from step 2.7.

- When a number cannot be confirmed from official text, do not encode it. Leave it out, record
  the open point in the README, and ask the founders. Never invent or "estimate" a value.

## 4. Golden-case rule

Per version, at least 6 cases in `<city>.test.ts`:

- a short trip (below the minimum fare, so the floor applies);
- each tier boundary, at the boundary and just past it;
- a long trip;
- a waiting-heavy trip (stuck in traffic);
- the minimum-fare floor.

Rules:

- Expected values are computed by hand from the ordinance, with the arithmetic in a comment next
  to the case. Never copy them from calculator output; that tests nothing.
- Write the tests first and see them fail before the data exists.
- Assert the discrete-meter tolerance explicitly: a real taximeter counts whole units, so the
  calculator's lower bound may differ from the meter by less than one unit (20 ct). Test that
  difference with a named constant.
- Keep the older versions' cases when adding a new version. Old quotes must stay reproducible.
- The test file also checks that every version parses with the `TaxiTariffVersion` schema, ids
  follow `<city>-<validFrom>`, and versions are contiguous with only the newest open-ended.

## 5. Two-person review

1. Open the PR as a draft. Link the issue (`Closes #...`) and paste the checklist below.
2. The author does not tick for the reviewer. Founder A (author or driver) and Founder B (the
   second founder) each tick every box. Founder B recomputes the golden cases independently
   from the official text and does not reuse the author's arithmetic.
3. Only after both founders have ticked everything: mark the PR ready and merge.
4. Never change a version that has been published or deployed. If you find an error in one,
   stop, do not edit the data and do not hand-edit the database, and escalate to the founders.
   The correction procedure (for example a corrected version with a new `validFrom`, and how
   to treat quotes already issued) is an open decision and still has to be made.

## 6. Verification commands

Run from the repository root and report the real output in the PR:

```bash
pnpm -r lint
pnpm -r typecheck
pnpm -r test
pnpm format
```

`pnpm format` runs `prettier --check .`; fix with `pnpm exec prettier --write <files>`. CI runs
the same checks on a PostgreSQL service, including the database-gated seed test, so the
seeding rules are exercised against a real database there. Locally that test is skipped
without `DATABASE_URL`. CI billing problems can leave checks unrun: verify locally and say so in
the PR.

## PR review checklist (copy into the PR)

````markdown
### Tariff review (both founders tick every box; see docs/tariffs/RUNBOOK.md)

| Check                                                                                      | Founder A | Founder B |
| ------------------------------------------------------------------------------------------ | --------- | --------- |
| Source is official (ordinance, Amtsblatt/GVBl., official portal); `sourceUrl` opens        | [ ]       | [ ]       |
| `retrievedAt` and the header comment are present                                           | [ ]       | [ ]       |
| Every number compared with the official text (base, minimum, tiers, waiting, surcharges)   | [ ]       | [ ]       |
| Unit prices converted with `round(20 * 1000 / metres)`; rounding documented                | [ ]       | [ ]       |
| `validFrom` equals the in-force date of the ordinance                                      | [ ]       | [ ]       |
| Previous version closed: `validUntil` is the day before `validFrom`; no gap or overlap     | [ ]       | [ ]       |
| No published version edited (only `validUntil` null to a date on the predecessor)          | [ ]       | [ ]       |
| Verbatim German clauses and clause-to-field-to-value table in `docs/tariffs/<city>/README` | [ ]       | [ ]       |
| Exclusions listed (not modeled, not approximated); no model change without an ADR          | [ ]       | [ ]       |
| `rangeAssumptions` reviewed and justified, not copied                                      | [ ]       | [ ]       |
| At least 6 golden cases per version, recomputed by hand by the second founder              | [ ]       | [ ]       |
| Tests written first; discrete-meter tolerance asserted; older versions' cases kept         | [ ]       | [ ]       |
| `pnpm -r lint`, `-r typecheck`, `-r test`, `pnpm format` output pasted below               | [ ]       | [ ]       |
| No value that could not be confirmed from official text is encoded                         | [ ]       | [ ]       |

Verification output:

```text
(paste here)
```
````
