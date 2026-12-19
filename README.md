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

_Last updated: 2026-12-19. Progress tracks completed **F24 planning tasks** (GitHub issues `F24-###`) against the 69-task MVP plan in [docs/planning/tasks.csv](docs/planning/tasks.csv). "Done" counts only work merged to `main`. Every merge is gated by CI (lint, typecheck, test against PostgreSQL)._

**Overall MVP: 50 / 69 tasks merged (~72%); 53 / 69 (~77%) once the three tariff PRs are merged.** The foundation (M0), the route and deep-link code (M1) and Accounts & Favorites (M3) are done in code; what is left there needs real devices and the Uber developer app. M2 waits only for the tariff review by both founders. M4 is under way: the security review, the accessibility pass, the deployable API image, automated dependency updates and the approved app design (tab bar, start, results, offer and account screens, with the taxi fare breakdown) are merged; the EAS Build setup waits for the Expo account.

| Milestone               |   Done | In review |  Total | Progress | Gated on                                        |
| ----------------------- | -----: | --------: | -----: | -------- | ----------------------------------------------- |
| M0 Foundation           |     13 |         0 |     14 | 🟢 ~93%  | walkthrough on devices (F24-014)                |
| M1 Route & Deep Links   |     12 |         0 |     14 | 🟢 ~86%  | Uber developer app (F24-104), devices (F24-112) |
| M2 Taxi Fare Engine     |      7 |         3 |     10 | 🟡 70%   | tariff review by both founders                  |
| M3 Accounts & Favorites |      9 |         0 |      9 | 🟢 100%  | —                                               |
| M4 QA & Beta            |      7 |         0 |     13 | 🟡 ~54%  | Expo account, store accounts, legal, devices    |
| Gate: Live Providers    |      2 |         0 |      3 | 🟡 ~67%  | partnership outreach                            |
| Business Track          |      0 |         0 |      6 | ⚪ 0%    | founder/legal                                   |
| **Total**               | **50** |     **3** | **69** | **~72%** |                                                 |

### Open PRs

| PR   | Task    | What it does                                                                                     | Waiting on                                   |
| ---- | ------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| #107 | F24-204 | Official München tariff (since 2026-07-01, plus the prior version), golden cases, tariff seeding | review by both founders (draft)              |
| #108 | F24-203 | Official Berlin tariff (in force since 2022-12-20), golden cases                                 | review by both founders (draft), after #107  |
| #110 | F24-210 | Tariff maintenance runbook and two-founder review checklist                                      | after #107 and #108                          |
| #121 | F24-B05 | Draft GDPR processing register and processor/DPA list, built from the code (draft)               | founders and a lawyer complete the TBDs      |
| #122 | F24-406 | Draft store listing (de, en) with a claims checklist mapped to the code (draft)                  | founders: category, rating, URLs, final copy |

### What works today (on `main`)

- **Comparison core** — `POST /v1/quotes/compare` fans out to providers, merges and sorts by price or pickup ETA, and returns the route distance and duration (one Google call per search). Every quote carries `source` and `retrievedAt`; missing values sort last and are never fabricated.
- **Maps (server-side)** — a Google Maps gateway: Places autocomplete/details proxy and Routes distance/duration with a TTL cache, per-IP rate limits and a 5 s timeout. Keys never leave the server.
- **Taxi fare engine** — versioned, immutable tariffs in PostgreSQL, a pure fare calculator returning a min–max range, and Berlin/München city resolution. The official tariff numbers are in review (#107, #108); until they are merged, no real taxi estimate is shown.
- **Provider links** — Bolt and FREENOW open their own app or website, or the store page (no trip pre-fill: neither documents one; no live price). Uber opens with pickup and destination pre-filled through its documented universal link, behind `FAHR24_ENABLE_UBER_DEEPLINK` (off by default; needs the Uber `client_id`, F24-104).
- **Accounts (own auth)** — Apple and Google sign-in verified via JWKS, a self-issued Fahr24 JWT, and an `AuthGuard` that rejects guests and deleted accounts. No auth vendor; no passwords stored.
- **Favorites** — Home / Work / Saved, owned per user (IDOR-safe) with quick-fill into search.
- **GDPR** — consent and audit logging, data export, and account deletion with cascading erasure.
- **Connection manager** — a compliant OAuth2 + PKCE + CSRF skeleton; a mock provider completes the flow while Uber/Bolt/FREENOW stay disabled with an explanation. No ride-platform credentials are ever collected.
- **Mobile** — the approved design: a tab bar (Suche, Favoriten, Konto); the start screen is the search form, with address autocomplete, current location, swap, and favorites as quick-fill chips or as the pickup; results with a route card, provider cards under their display names (Taxi, Uber, Bolt, FREENOW) that open the app or else the store, and "copy addresses"; empty, error, timeout and offline states with retry; offer detail with price type, source and tariff link, and for taxi estimates the fare breakdown (base fare, distance, fixed surcharges, waiting time, minimum fare), shown only when it reproduces the quoted range exactly; sign-in, account with data export (share sheet) and delete-account; connected accounts. de/en throughout.
- **Security** — the [2026-12-18 review](docs/security/2026-12-18-review.md) is done: both High findings, three Medium and seven Low ones are fixed (https-only external links, rate limits on paid Google calls, the offer screen accepts only a quote id from the current search, a single-use sign-in nonce checked by the API, a per-user favorites cap and write rate limit, security headers, 413 for large bodies, Android backup off, dependency audit down to 2 moderate build-tool findings).
- **Accessibility** — screen-reader labels, roles and states on every screen (de/en), 44 pt touch targets, a WCAG contrast test on the theme tokens, system font scaling, and spoken announcements for loading, results and errors. Real-device checks with VoiceOver and TalkBack follow the [checklist](docs/qa/accessibility-checklist.md) once devices are available.
- **Deployable API** — `pnpm build:api` production build; a multi-stage container image (non-root, migrations as a separate target); `GET /health/ready` checks the database without leaking connection details. CI builds and smoke-tests the image on every PR. See the [deploy guide](docs/deploy/api.md) and [ADR-0012](docs/adr/0012-deployable-api-build.md); host, domain and TLS wait for F-04.
- **Dependency hygiene** — weekly Dependabot PRs for npm and GitHub Actions, with Expo-pinned packages (react, react-dom, react-native) left to SDK upgrades; a production `pnpm audit` gate fails on high or critical findings.
- **Developer and beta tooling** — `pnpm dev:api` runs the API locally; EAS Build profiles for Android and iOS ([runbook](docs/mobile/eas-build.md), [ADR-0011](docs/adr/0011-eas-build.md)); a [walkthrough checklist](docs/planning/VERTICAL_SLICE_CHECKLIST.md), a [device matrix](docs/research/device-matrix-provider-links.md) and a beta feedback form with a [tester guide](docs/beta/TESTER_GUIDE.md).

### Held for founder / business decisions

- **Expo account** (F24-403) → `eas login` and `eas init` by the owner, EAS environment variables, then the first Android preview build ([runbook](docs/mobile/eas-build.md)).
- **Devices** → the walkthrough (F24-014) and the device matrix (F24-112), which also answers whether Uber needs `client_id`.
- **Uber developer app** (F24-104) → provides `UBER_CLIENT_ID` to turn on the Uber link.
- **Tariff review** — both founders check #107 (München) and #108 (Berlin) against the official texts, including the judgment calls listed in each PR. A human browser check of the consolidated Berlin ordinance on gesetze.berlin.de is still open.
- **Security decisions** — F-04 (choose the host; the API image is ready and the [deploy guide](docs/deploy/api.md) lists what the host decides: TLS and `trust proxy`, secrets, backups, logs) and F-15 (verified app links, needs the domain), tracked in #125. One check on a real iPhone: Apple sign-in with the new nonce (#129).
- **Business and M4** — domain, DPMA trademark, Google Cloud + restricted Maps keys, Apple/Google developer accounts, GDPR register (draft #121), store listing (draft #122), legal package, error monitoring (needs the Sentry DPA), app icon and splash screen, business model, channel for beta testers without GitHub.

### Verification

All packages green on `main` (2026-12-19): **784 passing tests** (api 332, mobile 330, provider-sdk 46, contracts 42, fare-calculator 25, comparison-engine 9), plus 15 database-gated tests that run in CI against PostgreSQL.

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
