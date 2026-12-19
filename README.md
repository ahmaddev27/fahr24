# Fahr24

[![CI](https://github.com/ahmaddev27/fahr24/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ahmaddev27/fahr24/actions/workflows/ci.yml)
![MVP progress](https://img.shields.io/badge/MVP%20progress-60%25-brightgreen)
![Milestones](https://img.shields.io/badge/milestones-M3%20complete-success)
![Status](https://img.shields.io/badge/status-in%20development-blue)
![Market](https://img.shields.io/badge/market-Germany-informational)
![Privacy](https://img.shields.io/badge/privacy-GDPR%20by%20design-6f42c1)

![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-24-339933?logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-9.15-F69220?logo=pnpm&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7.10-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-61DAFB?logo=react&logoColor=white)
![Zod](https://img.shields.io/badge/contracts-Zod-3E67B1?logo=zod&logoColor=white)
![Vitest](https://img.shields.io/badge/tested%20with-Vitest-6E9F18?logo=vitest&logoColor=white)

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

| Path                         | Content                                                                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api`                   | NestJS API: compare, Maps proxy, taxi fares, accounts/auth, favorites, GDPR, connections; Zod env validation, global error envelope |
| `apps/mobile`                | Expo + React Native app, TypeScript (Expo Router, i18n-js de/en; see "Mobile" below)                                                |
| `packages/contracts`         | Zod schemas and inferred types: the single source of API shapes for both sides                                                      |
| `packages/provider-sdk`      | `QuoteProvider` interface, capabilities and provider registry                                                                       |
| `packages/comparison-engine` | Pure sorting of quotes by price or pickup ETA (missing values sort last, never fabricated)                                          |
| `packages/fare-calculator`   | Pure taxi fare calculator (min–max range) with golden tests, and Berlin/München city resolution                                     |
| `docs/`                      | PRP, MVP design spec, ADRs, roadmap, task sheet, research notes                                                                     |

## Stack

- pnpm 9.15.9 workspaces, Node 24, TypeScript strict everywhere.
- API: NestJS 11 with Zod validation. Prisma and PostgreSQL are the chosen persistence layer ([ADR-0002](docs/adr/0002-backend-nestjs-prisma-postgres.md)) and are wired in (see Database below).
- Mobile: Expo + React Native.
- Accounts: own JWT authentication behind an `AuthGateway` (Apple and Google via JWKS), GDPR consent/export/delete, and an OAuth2 + PKCE connection-manager skeleton ([ADR-0009](docs/adr/0009-auth-provider-supabase-vs-auth0.md)). No auth vendor.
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

_Last updated: 2026-12-19. Progress tracks completed **F24 planning tasks** (GitHub issues `F24-###`) against the 63-task MVP plan in [docs/planning/tasks.csv](docs/planning/tasks.csv). "Done" counts only work merged to `main`; "In review" counts open PRs that close the task when merged. Every merge is gated by CI (lint, typecheck, test against PostgreSQL) on `main`._

**Overall MVP: 39 / 63 tasks merged (~62%); 45 / 63 (~71%) once the open PRs below are merged.** The foundation (M0) and Accounts & Favorites (M3) are done. M2 is complete in review: the official Berlin and München tariffs wait for both founders. M1's remaining code is in review; what is left there needs the Uber developer app and real devices. M4 has started with the security review; the business track has not.

| Milestone               |   Done | In review |  Total | Progress (merged) | Gated on                                        |
| ----------------------- | -----: | --------: | -----: | ----------------- | ----------------------------------------------- |
| M0 Foundation           |     13 |         0 |     14 | 🟢 ~93%           | simulator sign-off (F24-014)                    |
| M1 Route & Deep Links   |      8 |         3 |     14 | 🟡 ~57%           | Uber developer app (F24-104), devices (F24-112) |
| M2 Taxi Fare Engine     |      7 |         3 |     10 | 🟡 70%            | tariff review by both founders                  |
| M3 Accounts & Favorites |      9 |         0 |      9 | 🟢 100%           | —                                               |
| M4 QA & Beta            |      0 |         0 |      7 | ⚪ 0%             | security decisions, store accounts, devices     |
| Gate: Live Providers    |      2 |         0 |      3 | 🟡 ~67%           | partnership outreach                            |
| Business Track          |      0 |         0 |      6 | ⚪ 0%             | founder/legal                                   |
| **Total**               | **39** |     **6** | **63** | **~62%**          |                                                 |

### In review (open PRs)

Merged on 2026-12-19: #106 (F24-G02 Live Provider Gate checklist) and #109 (security checklist and review report, 2 High findings fixed). Several PRs are stacked, so the merge order matters. #118 to #124 reference their tasks without closing them: a human still runs the device checks or completes the drafts.

| PR   | Task             | What it does                                                                                                                        | Waiting on                                    |
| ---- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| #111 | F24-404          | Fixes 5 Low findings (413 for large bodies, deleted users on `/v1/me`, Google call timeout, Android backup off, https-only API URL) | merge (base of the stack below)               |
| #112 | F24-404 (F-11)   | Security headers on every API response                                                                                              | merge after #111                              |
| #115 | F24-404 (F-07)   | vitest 4 upgrade; dev dependency audit from 19 findings to 2 moderate                                                               | merge after #111                              |
| #114 | F24-105, F24-111 | Uber universal link with the route pre-filled, behind `FAHR24_ENABLE_UBER_DEEPLINK` (off by default); link contract tests           | merge after #111; turning it on needs F24-104 |
| #113 | F24-110          | Empty, error, timeout and offline states with retry; no raw error text                                                              | merge after #111                              |
| #116 | F24-109          | Route card (distance, duration), provider cards opening app then store, copy addresses                                              | merge after #113                              |
| #123 | F24-406          | Home screen copy no longer promises pickup times (honest claims)                                                                    | merge                                         |
| #118 | F24-014          | Vertical-slice walkthrough checklist and a supported way to start the API locally                                                   | merge; then the walkthrough on devices        |
| #119 | F24-112          | Device-matrix protocol and empty results tables for Uber, Bolt and FREENOW links                                                    | merge; then the founders fill it on devices   |
| #120 | F24-407          | Beta feedback issue form (with a privacy warning) and tester guide                                                                  | merge; channel for non-GitHub testers         |
| #121 | F24-B05          | Draft GDPR processing register and processor/DPA list, built from the code (draft)                                                  | founders and a lawyer complete the TBDs       |
| #122 | F24-406          | Draft store listing (de, en) with a claims checklist mapped to the code (draft)                                                     | founders: category, rating, URLs, final copy  |
| #124 | F24-403          | EAS Build profiles (Android APK and iOS simulator previews, store builds with automatic build numbers), ADR-0011, owner runbook     | owner: Expo account, `eas init`, first build  |
| #107 | F24-204          | Official München tariff (since 2026-07-01, plus the prior version), golden cases, tariff seeding                                    | review by both founders (draft)               |
| #108 | F24-203          | Official Berlin tariff (in force since 2022-12-20), golden cases                                                                    | review by both founders (draft), after #107   |
| #110 | F24-210          | Tariff maintenance runbook and two-founder review checklist                                                                         | after #107 and #108                           |

### What works today (on `main`)

- **Comparison core** — `POST /v1/quotes/compare` fans out to providers, merges and sorts by price or pickup ETA; every quote carries `source` and `retrievedAt`; missing values sort last and are never fabricated.
- **Maps (server-side)** — a Google Maps gateway: Places autocomplete/details proxy with rate limiting and session tokens, and Routes distance/duration with a TTL cache. Keys never leave the server.
- **Taxi fare engine** — versioned, immutable tariffs in PostgreSQL, a pure fare calculator returning a min–max range, and Berlin/München city resolution from coarse boundaries. The official tariff numbers are in review (#107, #108); until they are merged, no real taxi estimate is shown.
- **App-launch providers** — Bolt and FREENOW open their own app or website, or the store page. There is no trip pre-fill (neither offers Fahr24 a documented pre-fill link) and no live price. The Uber link with the route pre-filled is in review (#114).
- **Accounts (own auth)** — Apple and Google sign-in verified via JWKS, a self-issued Fahr24 JWT, and an `AuthGuard` that rejects guests and revoked (deleted) accounts. No auth vendor; no passwords stored.
- **Favorites** — Home / Work / Saved, owned per user (IDOR-safe) with quick-fill into search.
- **GDPR** — consent and audit logging, data export, and account deletion with cascading erasure.
- **Connection manager** — a compliant OAuth2 + PKCE + CSRF skeleton; a mock provider completes the flow while Uber/Bolt/FREENOW stay disabled with an explanation. No ride-platform credentials are ever collected.
- **Mobile** — search with address autocomplete and current location, results and offer detail, sign-in / account / delete-account, favorites, and a connected-accounts screen. de/en throughout.

### Held for founder / business decisions

- **Uber developer app** (F24-104) → provides `UBER_CLIENT_ID` to turn on the Uber link (#114); then the device matrix (F24-112).
- **Tariff review** — both founders check #107 (München) and #108 (Berlin) against the official texts, including the judgment calls listed in each PR (range assumptions, excluded fixed fares). A human browser check of the consolidated Berlin ordinance on gesetze.berlin.de is still open.
- **Security decisions** from the [2026-12-18 security review](docs/security/2026-12-18-review.md): how a quote reaches the offer screen (F-03), hosting and `trust proxy` (F-04, needs an ADR), the Apple/Google sign-in nonce (F-05).
- **Business track** — domain, DPMA trademark, Google Cloud + restricted Maps keys, Apple/Google developer accounts, GDPR register, business model.
- **M4** — legal package, error monitoring (needs the Sentry DPA), store and beta pipelines (store accounts), device test matrix, and the end-to-end simulator sign-off.

### Verification

All packages green on `main`: **512 passing tests** (mobile 168, api 252, contracts 32, provider-sdk 28, fare-calculator 23, comparison-engine 9), plus 12 database-gated tests that run in CI against PostgreSQL. `expo export` bundles the mobile app. No secrets, Google Maps keys or ride-platform credentials are stored anywhere in the repo.

## Contributing

One issue, one branch, one PR. Conventional Commits. Run lint, typecheck and tests before opening a PR. Phases, milestones and working agreements: [docs/planning/ROADMAP.md](docs/planning/ROADMAP.md). The task sheet is [docs/planning/tasks.csv](docs/planning/tasks.csv).

## API (local)

```bash
NODE_ENV=development FAHR24_ENABLE_DEMO_PROVIDER=true pnpm dev:api   # http://localhost:3000/health
```

Runs `apps/api/src/main.ts` from source through a small SWC loader (`apps/api/scripts/ts-loader.mjs`), because NestJS DI needs decorator metadata that `tsx` does not emit. No build step. Set `HOST=127.0.0.1` to bind to this machine only. Without `DATABASE_URL` the API still boots; search and compare work.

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
