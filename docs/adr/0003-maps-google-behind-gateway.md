# ADR-0003: Google Maps Platform behind a MapsGateway interface, keys server-side

**Status:** Accepted. **Date:** 2026-12-15.

## Context

Autocomplete, place details and routing are needed in Phase 1. Candidates: Google, HERE, Mapbox, OpenStreetMap stack (Photon, OSRM). Google has the best address quality in Germany. Pricing on 2026-12-15: Autocomplete about 2.83 USD, Place Details Essentials 5.00 USD, Routes Essentials 5.00 USD per 1,000 events, with a per-SKU monthly free cap; autocomplete sessions ending in Place Details are free.

## Decision

Use Google Maps Platform through a `MapsGateway` interface in the API. The mobile app never holds a Google key; it calls Fahr24 endpoints that enforce session tokens, rate limits and caching. An in-memory fake implements the same interface for tests.

## Consequences

- Vendor can be swapped by adding a gateway implementation.
- Server-side proxying adds latency but protects keys and enables cost controls.
- Budget alerts and key restrictions are a prerequisite task (B03) before Phase 1 starts.
