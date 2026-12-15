# Fahr24

Germany-focused mobile app (iOS and Android) that lets a rider enter a trip once and then: open it in Uber with pickup and destination pre-filled, open Bolt or FREENOW with the addresses ready, see an official municipal taxi fare estimate, and see route distance and duration.

Fahr24 does not book, does not take payment, and does not show live prices from ride-hailing providers until a provider's terms explicitly allow it. Every number shown carries its source and retrieval time.

**Status:** planning complete, Sprint 0 (foundation) starts 2026-12-16. No application code yet.

## Repository map

| Path | Content |
|---|---|
| `docs/prp/` | Original product requirements (PRP v1, Arabic) |
| `docs/superpowers/specs/` | Approved MVP design spec (supersedes PRP scope where they conflict) |
| `docs/adr/` | Architecture decision records |
| `docs/planning/ROADMAP.md` | Phases, milestones, ownership, working agreements |
| `docs/planning/tasks.csv` | Task sheet: 63 tasks with owner, size, dependencies, acceptance criteria |
| `docs/research/` | Dated research notes with sources and confidence levels |
| `apps/api` | NestJS API (created in F24-001) |
| `apps/mobile` | Expo React Native app (created in F24-001) |
| `packages/contracts` | Zod schemas and types shared by API and app |
| `packages/comparison-engine` | Pure sorting and comparison rules |
| `packages/provider-sdk` | Provider interface, capabilities, registry |

## Stack

Expo + React Native + TypeScript · NestJS + TypeScript · Prisma + PostgreSQL (from Phase 2) · Zod contracts · pnpm workspaces · Vitest · GitHub Actions. See ADR-0002 to ADR-0004 for why.

## Getting started

Sprint 0 task F24-013 adds the quickstart (install, run API, run mobile, run tests). Until then there is nothing to run.

## Contributing

One issue, one branch, one PR. CI must be green. A founder reviews every PR. See `docs/planning/ROADMAP.md` section 3.

## Hard constraints

- Only officially documented provider integrations (ADR-0007). No reverse-engineered endpoints, no scraping.
- Never collect ride-platform passwords, OTPs, cookies, session tokens or payment identifiers.
- Demo data never reaches production (ADR-0005).
- No secrets in the repository. Google Maps keys live server-side only.

## Quickstart (development)

Prerequisites: Node 24 and pnpm 9 (via Corepack).

```bash
corepack enable
pnpm install            # install all workspace dependencies
pnpm -r lint            # ESLint across every package
pnpm -r typecheck       # tsc --noEmit across every package
pnpm -r test            # Vitest across every package
```

Workspace layout (see the MVP design spec, section 4):

```text
apps/mobile                  Expo + React Native + TypeScript   (skeleton: F24-008)
apps/api                     NestJS + TypeScript                (skeleton: F24-003)
packages/contracts           Zod schemas + inferred types        (F24-002)
packages/comparison-engine   Pure comparison and sorting rules   (F24-007)
packages/provider-sdk        QuoteProvider interface + registry  (F24-004)
```
