# Fahr24 Roadmap: Phases, Milestones, Ownership

**Version:** 1.0, 2026-12-15. **Source of truth for tasks:** [`tasks.csv`](tasks.csv) (63 tasks). GitHub Milestones and Issues mirror this file; when they disagree, fix the CSV first, then the issue.

Design basis: [`docs/superpowers/specs/2026-12-15-fahr24-mvp-design.md`](../superpowers/specs/2026-12-15-fahr24-mvp-design.md). Decisions: [`docs/adr`](../adr/README.md).

> **Live progress** (updated 2026-12-19): 38/63 tasks merged ≈ 60%, 45/63 ≈ 71% with the open PRs — M0 13/14, M1 8/14 (+3 in review), M2 7/10 (+3 in review), **M3 9/9 complete**, M4 0/7, Gate 1/3 (+1 in review), Business 0/6. The live progress table and what-works-today list live in the [root README status section](../../README.md#project-status--progress); GitHub issue state is authoritative. Auth approach decided as **own self-hosted auth** (not a vendor) per [ADR-0009](../adr/0009-auth-provider-supabase-vs-auth0.md).

## 1. Phases and milestones

Two-week sprints from January. Sprint 0 is one week before the holiday break (assumed 2026-12-24 to 2027-01-04; adjust dates if the team works through it). Dates are targets, not promises.

| Phase                    | Milestone | Window                           | Goal                                                                                                                     | Exit criteria                                                                                                                    |
| ------------------------ | --------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 0 Foundation             | M0        | 2026-12-16 to 2026-12-23         | Monorepo, contracts, API with demo provider, mobile form and results, CI                                                 | Mobile → `POST /v1/quotes/compare` → demo quotes on both platforms; lint, typecheck, tests green in CI; demo gate proven by test |
| 1 Route and Deep Links   | M1        | 2027-01-05 to 2027-01-16         | First real user value: autocomplete, route distance and duration, open Uber with route pre-filled, open Bolt and FREENOW | Real trip searched on device; Uber opens with both points set; no Google key on device; logs contain no coordinates              |
| 2 Taxi Fare Engine       | M2        | 2027-01-19 to 2027-01-30         | Official Berlin and München tariffs, fare range estimate, offer detail, sorting                                          | Golden tests pass for both cities; every estimate shows source and validity; two-person tariff review done                       |
| 3 Accounts and Favorites | M3        | 2027-02-02 to 2027-02-13         | Optional Fahr24 account, favorites, GDPR export and delete, connection manager skeleton with real providers disabled     | Guest still default; IDOR and PKCE tests pass; delete removes all user data                                                      |
| 4 QA and Beta            | M4        | 2027-02-16 to 2027-02-27         | Monitoring, E2E, security and legal review, TestFlight and Play internal beta                                            | Beta installed by external testers; no claim of live prices anywhere; legal package reviewed                                     |
| Gate Live Providers      | none      | when a provider's terms allow it | Enable a live quote adapter                                                                                              | All six gate criteria signed off (see PRP section 11 and the [Live Provider Gate checklist](LIVE_PROVIDER_GATE.md))              |
| Business Track           | none      | parallel from 2026-12-16         | Domain, trademark, cloud billing, store accounts, GDPR register, business model                                          | Each item recorded under `docs/business` or `docs/legal`                                                                         |

### Critical path

M0 bootstrap (F24-001) → contracts (F24-002) → provider SDK (F24-004) → compare endpoint (F24-006) → mobile results (F24-009) → M1 maps gateway (F24-101) → autocomplete (F24-107) → Uber deep link (F24-105, needs F24-104 from founders) → M2 tariff schema (F24-201) → calculator (F24-205) → provider (F24-207) → offer detail (F24-208).

Business items that block engineering: F24-B03 (Google Cloud keys) before M1; F24-104 (Uber developer app) before F24-105.

## 2. Ownership model

| Owner label      | Who           | Scope                                                                                                                 |
| ---------------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `owner:backend`  | Founder B     | API, data model, fare engine, security, provider adapters                                                             |
| `owner:mobile`   | Founder A     | Expo app, UX, maps UI, device verification, E2E                                                                       |
| `owner:claude`   | Claude Code   | Narrow, well-specified issues: scaffolding, contracts, tests, CI, docs, runbooks. Always via PR reviewed by a founder |
| `owner:founders` | both founders | Business, legal, accounts, vendor registrations                                                                       |
| `owner:both`     | both founders | Joint reviews and walkthroughs                                                                                        |

Load by owner (tasks, not effort): backend 23, mobile 15, claude 13, founders 10, both 2. Backend carries more tasks because Phases 1 and 2 are API-heavy; Claude Code tasks are meant to offload the backend owner. Rebalance at each sprint review.

Sizes: S up to half a day, M one to two days, L three days or more.

## 3. Working agreements

- One issue, one branch, one PR. PR links the issue and states how it was verified (commands run, device used).
- A founder reviews every PR, including Claude Code's. Tariff changes need both founders.
- CI must be green to merge. No `--no-verify`, no skipped tests.
- Conventional Commits. ADR for every decision that would be expensive to reverse.
- Weekly 30-minute roadmap review: move tasks, update `tasks.csv`, close or re-scope issues.
- YAGNI: a tool or dependency enters the repo in the phase that needs it, with its own issue.

## 4. Phase task lists

Full acceptance criteria live in `tasks.csv` and in each GitHub issue. Summary by phase:

### Phase 0 Foundation (14)

F24-001 monorepo · 002 contracts · 003 API skeleton · 004 provider SDK · 005 DemoProvider gate · 006 compare endpoint · 007 comparison engine · 008 mobile skeleton · 009 search and results · 010 API client and states · 011 API tests · 012 CI · 013 docs · 014 vertical slice walkthrough

### Phase 1 Route and Deep Links (14)

F24-101 MapsGateway · 102 places proxy · 103 routes estimate · 104 Uber developer app (founders) · 105 Uber deep link provider · 106 Bolt and FREENOW app launch · 107 autocomplete UI · 108 location permission · 109 results and open provider · 110 error states · 111 tests · 112 device matrix · 113 feature flags · 114 PII-free logging

### Phase 2 Taxi Fare Engine (10)

F24-201 tariff schema and ADR · 202 Prisma and Postgres · 203 Berlin tariff · 204 München tariff · 205 calculator · 206 city resolution · 207 provider wiring · 208 offer detail · 209 sorting UI · 210 runbook

### Phase 3 Accounts and Favorites (9)

F24-301 auth ADR · 302 auth integration · 303 mobile auth · 304 favorites API · 305 mobile favorites · 306 consent, export, delete · 307 connection manager skeleton · 308 connected accounts UI · 309 security tests

### Phase 4 QA and Beta (7)

F24-401 Sentry · 402 Maestro E2E · 403 EAS and beta channels · 404 security review · 405 legal package · 406 store listings · 407 feedback loop

### Gate Live Providers (3)

F24-G01 partnership outreach · G02 [gate checklist](LIVE_PROVIDER_GATE.md) · G03 adapter interface

### Business Track (6)

F24-B01 domain · B02 trademark · B03 Google Cloud and keys · B04 store accounts · B05 GDPR register · B06 business model ADR

## 5. Known facts that shape the plan (research of 2026-12-15)

See [`docs/research/2026-12-15-providers-tariffs-research.md`](../research/2026-12-15-providers-tariffs-research.md).

- Uber deep links are documented and not deprecated. Whether `client_id` is mandatory is undocumented; F24-104 resolves it.
- Uber's estimate API needs approval and its terms forbid aggregating Uber data with competitors'. Do not plan on Uber live prices.
- Bolt and FREENOW publish no deep link or rider API. The app launches them without pre-fill (F24-106).
- Berlin official tariff pages were not retrievable online; secondary sources disagree on waiting time. F24-203 must obtain the ordinance text.
- München changed its tariff effective 2026-07-01. F24-204 encodes the version in force.
- Google Maps free usage is a per-SKU monthly cap; autocomplete sessions that end in Place Details are free. Session tokens are mandatory (F24-102, F24-107).
- PBefG "Vermittler" duties likely do not apply to a compare-and-link app, but counsel must confirm (F24-405).
