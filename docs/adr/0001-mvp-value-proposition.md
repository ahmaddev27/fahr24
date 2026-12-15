# ADR-0001: MVP value is pre-filled deep links and official taxi estimates, not demo prices

**Status:** Accepted. **Date:** 2026-12-15.

## Context

PRP v1 defines Fahr24 as a ride price comparison app, but no partnership or API permission exists for Uber, Bolt or FREENOW. Research on 2026-12-15 confirmed: Uber's estimate endpoints are approval-gated and Uber's API terms forbid aggregating Uber data with competitors'; Bolt and FREENOW publish no deep link or rider API. PRP v1 proposed launching with a DEMO provider visible to users.

## Decision

The MVP delivers: enter a trip once; open it in Uber with pickup and destination pre-filled (documented deep link); open Bolt and FREENOW apps directly with addresses ready to paste; see an official municipal taxi fare estimate; see route distance and duration. Live prices are out of scope until the Live Provider Gate passes for a provider whose terms allow comparison.

## Consequences

- The product is honest and legal on day one and solves the real pain the PRP identified: re-entering addresses.
- Taxi tariff data becomes core work, not a side feature.
- Marketing must not say "compare prices" for ride-hailing providers until a gate passes.
- `USER_PROVIDED` quotes are removed from scope.
