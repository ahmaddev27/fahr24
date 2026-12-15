# Fahr24: rules for Claude Code

Read `docs/superpowers/specs/2026-12-15-fahr24-mvp-design.md` and `docs/adr/README.md` before changing anything. The spec wins over `docs/prp/Fahr24_PRP_v1.md` where they conflict; the PRP's legal constraints stay binding.

## Non-negotiable constraints

- No partnership or API permission exists for Uber, Bolt or FREENOW live quotes. Do not add code, fixtures or tests that call undocumented, internal or reverse-engineered endpoints. Uber's internal GraphQL `Products` operation is forbidden in any form.
- Never collect, store, log or request ride-platform passwords, OTPs, cookies, session tokens or payment identifiers. Do not add UI inputs for them.
- Every quote carries `source` and `retrievedAt`. Never invent ETAs or fares. `UNKNOWN` availability never becomes `AVAILABLE`.
- `DemoProvider` runs only with `FAHR24_ENABLE_DEMO_PROVIDER=true` and `NODE_ENV !== 'production'`. Keep the boot-time guard and its test.
- Google Maps keys are server-side only. Never place them in the mobile app or in logs.
- Logs and error reports must not contain coordinates, addresses or emails.
- No secrets in the repo. Every env var is documented in `.env.example`.

## Stack and structure

- pnpm workspaces. `apps/api` (NestJS), `apps/mobile` (Expo), `packages/contracts` (Zod), `packages/comparison-engine`, `packages/provider-sdk`. TypeScript strict everywhere.
- API layering: Controller (thin) → Service (business rules) → Repository (Prisma) → Model. Inject providers and gateways through NestJS DI; tests use in-memory fakes.
- API shapes are defined once in `packages/contracts` and imported by both sides. Do not duplicate types.
- Money is integer cents in EUR. Dates are ISO strings.
- Do not add Turborepo, Redis, PostGIS, Maestro, EAS or Sentry before the phase that needs them (ADR-0004).

## Workflow

- Work from a GitHub issue. One issue, one branch (`feat/F24-123-short-name`), one PR that links the issue and states exactly what was run to verify.
- Tests first for contracts, comparison engine and fare calculator. Run lint, typecheck and tests before claiming done; report real output, never assumed results.
- Conventional Commits. Co-author line as configured by the harness.
- A decision that is expensive to reverse gets an ADR in `docs/adr` using the next free number.
- When a task touches tariffs, cite the official source URL and retrieval date in the data file and add golden test cases. Tariff changes need review by both founders.
- Keep the task sheet honest: when scope changes, update `docs/planning/tasks.csv` and the matching issue in the same PR.
