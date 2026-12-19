# ADR-0004: Minimal Sprint 0 tooling

**Status:** Accepted. **Date:** 2026-12-15.

## Context

PRP v1 lists pnpm, Turborepo, Prisma, Redis, PostGIS, Vitest, Maestro, EAS, GitHub Actions and Sentry for the first sprint. The team is two people.

## Decision

Sprint 0 uses pnpm workspaces, TypeScript strict, ESLint, Prettier, Vitest and GitHub Actions only. Deferred: Turborepo (add if workspace task graph becomes slow), Redis (no caching need yet), PostGIS (no geo queries yet), Maestro and EAS and Sentry (Phase 4), Prisma and PostgreSQL (Phase 2, first persistent data).

## Consequences

- Sprint 0 ends with a running vertical slice instead of a half-configured toolchain.
- Each deferred tool is introduced in the phase that has a concrete need, with its own task.

Update 2026-12-19: EAS was pulled forward by [ADR-0011](0011-eas-build.md). The rest of this ADR is unchanged.
