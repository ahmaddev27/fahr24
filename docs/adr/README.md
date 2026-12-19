# Architecture Decision Records

One file per decision. Format: Context, Decision, Consequences. Status is one of Proposed, Accepted, Superseded.

| ADR                                             | Title                                                                         | Status   |
| ----------------------------------------------- | ----------------------------------------------------------------------------- | -------- |
| [0001](0001-mvp-value-proposition.md)           | MVP value: pre-filled deep links and official taxi estimates, not demo prices | Accepted |
| [0002](0002-backend-nestjs-prisma-postgres.md)  | Backend: NestJS, Prisma, PostgreSQL, shared Zod contracts                     | Accepted |
| [0003](0003-maps-google-behind-gateway.md)      | Maps: Google Maps Platform behind a MapsGateway interface, server-side keys   | Accepted |
| [0004](0004-minimal-sprint0-tooling.md)         | Minimal Sprint 0 tooling                                                      | Accepted |
| [0005](0005-demo-provider-dev-only.md)          | Demo provider is dev/test only                                                | Accepted |
| [0006](0006-launch-cities-berlin-muenchen.md)   | Launch cities: Berlin and München                                             | Accepted |
| [0007](0007-documented-integrations-only.md)    | Only officially documented provider integrations                              | Accepted |
| [0008](0008-taxi-tariff-data-model.md)          | Taxi tariff data model: versioned, cents, provenance                          | Accepted |
| [0009](0009-auth-provider-supabase-vs-auth0.md) | Own self-hosted auth (Apple + Google) behind an AuthGateway, guest by default | Accepted |
| [0011](0011-eas-build.md)                       | Mobile builds with EAS Build (cloud), pulled forward from Phase 4             | Accepted |
| [0012](0012-deployable-api-build.md)            | Deployable API: SWC build to plain ESM, container image, readiness check      | Accepted |

Next numbers reserved: 0010 business model (before Phase 4; issue #63). 0011 was used for EAS Build, 0012 for the deployable API build.
