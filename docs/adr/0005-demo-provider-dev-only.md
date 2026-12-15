# ADR-0005: Demo provider is development and test only

**Status:** Accepted. **Date:** 2026-12-15.

## Context

PRP v1 launches with a DEMO provider visible to users with a DEMO label. Showing fabricated prices to real users, however labeled, undermines trust and the core promise of provenance.

## Decision

`DemoProvider` exists for local development, tests and screenshots. It is enabled only when `FAHR24_ENABLE_DEMO_PROVIDER=true` and `NODE_ENV` is not `production`. The API refuses to boot if the flag is set in production. A test proves this. Dev builds show a persistent DEMO banner.

## Consequences

- Production results can only contain `TAXI_TARIFF`, `DEEP_LINK`, `APP_LAUNCH` and, after the gate, `AUTHORIZED_API` sources.
- Store screenshots must come from real tariff data or be clearly marked as illustrative.
