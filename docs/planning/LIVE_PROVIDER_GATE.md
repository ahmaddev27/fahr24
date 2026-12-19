# Live Provider Gate

> Task F24-G02 (#56). Source of the criteria: PRP section 11, "Gate مستقل: Live provider integration" ([PRP](../prp/Fahr24_PRP_v1.md)). Where the MVP spec and the PRP differ, the [spec](../superpowers/specs/2026-12-15-fahr24-mvp-design.md) wins; the PRP's legal constraints stay binding.

## Status

No provider has passed any criterion. Every status below starts as `open`. This document records the evidence and the founders' sign-off; it does not grant permission by itself.

## Rules that apply before the gate

- No partnership or API permission exists today for Uber, Bolt or FREENOW live quotes.
- Uber's API Terms of Use (March 2026, section III.G) prohibit aggregating Uber data with competitors' data, and Uber's estimate endpoints are approval-gated. The gate therefore applies only to providers whose terms permit comparison.
- Until the gate passes for a provider, the only source for Uber, Bolt and FREENOW is deep links or app launch. The app shows no live prices or ETAs from them.
- Only officially documented integrations are allowed ([ADR-0007](../adr/0007-documented-integrations-only.md)). No undocumented, internal or reverse-engineered endpoints. Uber's internal GraphQL `Products` operation is forbidden in any form.
- Fahr24 never collects, stores, logs or requests ride-platform passwords, OTPs, cookies, session tokens or payment identifiers.
- Partnership outreach and any terms obtained are tracked in F24-G01 ([#55](https://github.com/ahmaddev27/F24/issues/55)). The adapter interface is specified in F24-G03 (#57).

## The six criteria

An adapter may be enabled only after all six are met (PRP wording: "لا يُفعّل Adapter إلا بعد").

| #   | Criterion                           | What it means                                                                                                                                      | Evidence that satisfies it                                                                                         |
| --- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 1   | Official documentation              | The provider publishes API documentation for third parties.                                                                                        | Link to the public documentation and the date it was retrieved. Screenshots or PDF copies go under `docs/legal`.   |
| 2   | API permissions                     | Fahr24 holds granted API access (credentials or an approved application) for the endpoints it would use.                                           | Written approval or signed partnership/API terms document stored under `docs/legal`, naming the endpoints covered. |
| 3   | Comparison and redisplay permission | The provider's terms explicitly permit showing its data next to competitors' data and displaying it again in Fahr24.                               | Written permission to display comparisons, with the clause reference, stored under `docs/legal`.                   |
| 4   | Terms of use and storage            | The usage and data-storage terms are reviewed and the planned handling fits them, including privacy (no coordinates, addresses or emails in logs). | Recorded terms review with clause references and a privacy review note, under `docs/legal`.                        |
| 5   | Accuracy and availability tests     | Tests show the adapter's prices, ETAs and availability are accurate and that `UNKNOWN` never becomes `AVAILABLE`.                                  | Test report or CI run link, plus golden or contract test names.                                                    |
| 6   | Compliance monitoring               | A mechanism watches for changes in the provider's terms, API and behaviour, and for compliance breaches.                                           | Description of the monitor (checks, owner, cadence) and a link to its configuration or runbook.                    |

Evidence is recorded in the sign-off tables below (evidence link column). Documents live under `docs/legal`; create the folder with the first document. Never commit secrets or credentials as evidence.

## Enabling an adapter

After all six criteria are met and signed by both founders for a provider:

1. Write an ADR in `docs/adr` (next free number) that cites the provider document and the terms clause, per ADR-0007.
2. Implement the adapter behind the `AuthorizedApiProvider` interface. Its quotes use `source: 'AUTHORIZED_API'`, carry `retrievedAt`, and never invent fares or ETAs.
3. Keep it disabled by default and update this document, `docs/planning/ROADMAP.md` and `docs/planning/tasks.csv` in the same PR.

## Sign-off

Status values: `open`, `met`, `not met`. A criterion is `met` only when the evidence link is filled and both founders have signed.

### Uber

| #   | Criterion                           | Status | Evidence link | Founder 1 (name, date) | Founder 2 (name, date) |
| --- | ----------------------------------- | ------ | ------------- | ---------------------- | ---------------------- |
| 1   | Official documentation              | open   |               |                        |                        |
| 2   | API permissions                     | open   |               |                        |                        |
| 3   | Comparison and redisplay permission | open   |               |                        |                        |
| 4   | Terms of use and storage            | open   |               |                        |                        |
| 5   | Accuracy and availability tests     | open   |               |                        |                        |
| 6   | Compliance monitoring               | open   |               |                        |                        |

### Bolt

| #   | Criterion                           | Status | Evidence link | Founder 1 (name, date) | Founder 2 (name, date) |
| --- | ----------------------------------- | ------ | ------------- | ---------------------- | ---------------------- |
| 1   | Official documentation              | open   |               |                        |                        |
| 2   | API permissions                     | open   |               |                        |                        |
| 3   | Comparison and redisplay permission | open   |               |                        |                        |
| 4   | Terms of use and storage            | open   |               |                        |                        |
| 5   | Accuracy and availability tests     | open   |               |                        |                        |
| 6   | Compliance monitoring               | open   |               |                        |                        |

### FREENOW

| #   | Criterion                           | Status | Evidence link | Founder 1 (name, date) | Founder 2 (name, date) |
| --- | ----------------------------------- | ------ | ------------- | ---------------------- | ---------------------- |
| 1   | Official documentation              | open   |               |                        |                        |
| 2   | API permissions                     | open   |               |                        |                        |
| 3   | Comparison and redisplay permission | open   |               |                        |                        |
| 4   | Terms of use and storage            | open   |               |                        |                        |
| 5   | Accuracy and availability tests     | open   |               |                        |                        |
| 6   | Compliance monitoring               | open   |               |                        |                        |
