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
- API: NestJS 11 with Zod validation. Prisma and PostgreSQL are the chosen persistence layer ([ADR-0002](docs/adr/0002-backend-nestjs-prisma-postgres.md)) but are not wired in yet.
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

## MVP status: M0 Foundation

Merged today:

- Monorepo scaffold (pnpm workspaces, shared TypeScript and ESLint config)
- `packages/contracts`: Zod schemas and inferred types
- `apps/api` skeleton: health endpoint, global error envelope, env validation
- `packages/provider-sdk`: `QuoteProvider` interface and registry
- `packages/comparison-engine`: price and pickup-ETA sorting
- CI workflow (`.github/workflows/ci.yml`: lint, typecheck, test)
- DemoProvider: gated synthetic quotes for dev and test only, never in production

Remaining in M0: compare endpoint, mobile screens (Expo skeleton), API tests, end-to-end vertical slice.

## Contributing

One issue, one branch, one PR. Conventional Commits. Run lint, typecheck and tests before opening a PR. Phases, milestones and working agreements: [docs/planning/ROADMAP.md](docs/planning/ROADMAP.md). The task sheet is [docs/planning/tasks.csv](docs/planning/tasks.csv).

## Mobile

```bash
cp apps/mobile/.env.example apps/mobile/.env   # optional; default API is http://localhost:3000
pnpm --filter @fahr24/mobile start             # Expo dev server (press i / a for simulator / emulator)
```

`EXPO_PUBLIC_API_URL` sets the API base URL (Android emulator: `http://10.0.2.2:3000`). It is public by design; never put secrets or Google Maps keys in the app.
