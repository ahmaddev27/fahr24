# Fahr24

Fahr24 is a Germany-focused ride-option comparison MVP (iOS and Android). A rider enters a trip once, and Fahr24 helps compare the options without re-typing it: quotes from providers with documented integrations are sorted by price or pickup ETA, trips can be opened in Uber, Bolt or FREENOW with the addresses ready, and an official municipal taxi fare estimate plus route distance and duration are shown. Fahr24 does not book rides and does not take payment. Per [ADR-0001](docs/adr/0001-mvp-value-proposition.md), live ride-hailing prices stay out of scope until a provider's terms explicitly allow them, so the MVP does not market itself as a price comparison of Uber, Bolt or FREENOW.

## Ethical and legal stance

These rules are binding (see [ADR-0007](docs/adr/0007-documented-integrations-only.md), [ADR-0005](docs/adr/0005-demo-provider-dev-only.md) and [CLAUDE.md](CLAUDE.md)):

- Documented integrations only. No scraping, and no reverse-engineered or undocumented endpoints.
- Never collect, store, log or request ride-platform passwords, OTPs, cookies, session tokens or payment identifiers.
- Every quote carries `source` and `retrievedAt`. ETAs and fares are never invented.
- `UNKNOWN` availability never becomes `AVAILABLE`.
- `DemoProvider` is flag-gated (`FAHR24_ENABLE_DEMO_PROVIDER=true`) and runs only when `NODE_ENV !== "production"`.
- Google Maps keys are server-side only: never in the mobile app, never in logs.
- Logs and error reports never contain coordinates, addresses or emails.
- No secrets in the repository. Every env var is documented in `.env.example`.

## Monorepo layout

| Path                         | Content                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| `apps/api`                   | NestJS API: `GET /health`, a global error-envelope filter, Zod env validation at boot      |
| `apps/mobile`                | Expo + React Native app, TypeScript (Expo Router, i18n-js de/en; see "Mobile" below) |
| `packages/contracts`         | Zod schemas and inferred types: the single source of API shapes for both sides             |
| `packages/provider-sdk`      | `QuoteProvider` interface, capabilities and provider registry                              |
| `packages/comparison-engine` | Pure sorting of quotes by price or pickup ETA (missing values sort last, never fabricated) |
| `docs/`                      | PRP, MVP design spec, ADRs, roadmap, task sheet, research notes                            |

## Stack

- pnpm 9.15.9 workspaces, Node 24, TypeScript strict everywhere.
- API: NestJS 11 with Zod validation. Prisma and PostgreSQL are the chosen persistence layer ([ADR-0002](docs/adr/0002-backend-nestjs-prisma-postgres.md)) and are wired in (see Database below).
- Mobile: Expo + React Native.
- Tests: Vitest. Lint: ESLint + Prettier.
- Money is integer cents in EUR. Dates are ISO strings.
- Tooling is intentionally minimal in Sprint 0 ([ADR-0004](docs/adr/0004-minimal-sprint0-tooling.md)).

## Quickstart

Prerequisites: Node 24 and pnpm 9 (`corepack enable`).

```bash
pnpm install
pnpm -r lint        # ESLint in every package
pnpm -r typecheck   # tsc --noEmit in every package
pnpm -r test        # Vitest in every package
```

Environment: copy the variables from [`.env.example`](.env.example). The API validates them at boot and refuses to start if they are invalid (`NODE_ENV` is required; `PORT` defaults to 3000).

## Project status & progress

_Last updated: 2026-12-15. Progress tracks completed **F24 planning tasks** (GitHub issues `F24-###`) against the 63-task MVP plan in [docs/planning/tasks.csv](docs/planning/tasks.csv). Every merge is gated by CI (lint, typecheck, test) on `main`._

**Overall MVP: 13 / 63 tasks complete (~21%).** The foundation milestone (M0) is nearly done; feature milestones M1-M4 have not started yet.

| Milestone | Done | Total | Progress |
| --- | ---: | ---: | --- |
| M0 Foundation | 13 | 14 | 🟢 ~93% |
| M1 Route & Deep Links | 0 | 14 | ⚪ 0% |
| M2 Taxi Fare Engine | 0 | 10 | ⚪ 0% |
| M3 Accounts & Favorites | 0 | 9 | ⚪ 0% |
| M4 QA & Beta | 0 | 7 | ⚪ 0% |
| Gate: Live Providers | 0 | 3 | ⚪ 0% |
| Business Track | 0 | 6 | ⚪ 0% |
| **Total** | **13** | **63** | **~21%** |

### M0 Foundation detail

Done (merged to `main`):

- [x] F24-001 - Monorepo scaffold (pnpm workspaces, TypeScript strict, ESLint, Prettier)
- [x] F24-002 - `packages/contracts`: Zod schemas and inferred types
- [x] F24-003 - `apps/api` NestJS skeleton: env validation, health endpoint, error envelope
- [x] F24-004 - `packages/provider-sdk`: `QuoteProvider` interface and config-gated registry
- [x] F24-005 - DemoProvider: dev/test-only synthetic quotes, hard production guard
- [x] F24-006 - `POST /v1/quotes/compare`: validate, fan out to providers, merge, sort
- [x] F24-007 - `packages/comparison-engine`: price and pickup-ETA selection and sorting
- [x] F24-008 - `apps/mobile` Expo skeleton: navigation, theme, i18n (de/en), env config
- [x] F24-009 - Mobile search form and results screen with provenance and DEMO banner
- [x] F24-010 - Mobile typed API client with loading, empty, timeout and error states
- [x] F24-011 - API tests: happy path, invalid input, provider unavailable, sorting
- [x] F24-012 - GitHub Actions CI: pnpm cache, lint, typecheck, test
- [x] F24-013 - Docs: README quickstart, `.env.example`, CONTRIBUTING, ADR index

Remaining:

- [ ] F24-014 - End-to-end vertical slice. API-side demo-quote proof is scriptable headlessly; the iOS and Android **simulator boot + screenshots** sign-off is a founder check.

### Verification

All packages green on `main`: **90 tests** (mobile 35, api 17, contracts 15, provider-sdk 14, comparison-engine 9). `expo export` bundles the mobile app. No secrets, no Google Maps keys and no ride-platform credentials are stored anywhere in the repo.

## Contributing

One issue, one branch, one PR. Conventional Commits. Run lint, typecheck and tests before opening a PR. Phases, milestones and working agreements: [docs/planning/ROADMAP.md](docs/planning/ROADMAP.md). The task sheet is [docs/planning/tasks.csv](docs/planning/tasks.csv).

## Mobile

```bash
cp apps/mobile/.env.example apps/mobile/.env   # optional; default API is http://localhost:3000
pnpm --filter @fahr24/mobile start             # Expo dev server (press i / a for simulator / emulator)
```

`EXPO_PUBLIC_API_URL` sets the API base URL (Android emulator: `http://10.0.2.2:3000`). It is public by design; never put secrets or Google Maps keys in the app.

## Database (PostgreSQL + Prisma)

Prisma 7.10.1 is pinned in `apps/api` (schema `apps/api/prisma/schema.prisma`, config `apps/api/prisma.config.ts`). The generated client goes to `apps/api/src/generated/` (gitignored) and is rebuilt by `pnpm install` (postinstall) or `pnpm --filter @fahr24/api db:generate`; generating never needs a database.

```sh
docker compose up -d postgres                       # local PostgreSQL 16 (dev-only password)
export DATABASE_URL=postgresql://fahr24:fahr24_dev_only@localhost:5432/fahr24
pnpm --filter @fahr24/api db:deploy                 # apply committed migrations
pnpm --filter @fahr24/api db:seed                   # SYNTHETIC "testville" tariff only
pnpm --filter @fahr24/api db:migrate                # dev: create a new migration after a schema change
```

Seed data is synthetic placeholder data, never a real tariff. CI starts a PostgreSQL service container and runs generate + migrate deploy before lint, typecheck and test.
