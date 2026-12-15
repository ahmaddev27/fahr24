# ADR-0002: Backend on NestJS, Prisma and PostgreSQL with shared Zod contracts

**Status:** Accepted. **Date:** 2026-12-15.

## Context

The founders' usual stack is Laravel and MySQL. The PRP proposes NestJS and PostgreSQL. The mobile app is Expo with TypeScript either way.

## Decision

NestJS with TypeScript strict, Prisma as ORM, PostgreSQL. API shapes are defined once as Zod schemas in `packages/contracts` and consumed by both the API (validation) and the mobile app (types and client).

## Consequences

- One language across the repository; contracts cannot drift between app and API.
- Prisma chosen over Drizzle for maturity of migrations and NestJS examples. Revisit only if a concrete limitation appears.
- PostGIS is not enabled until a geo query is actually needed. City resolution in Phase 2 uses in-code polygons.
- Founders accept a learning curve on NestJS; Claude Code supplies scaffolding and examples.
