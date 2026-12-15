# ADR-0007: Only officially documented provider integrations

**Status:** Accepted. **Date:** 2026-12-15.

## Context

During PRP work the team observed Uber's internal GraphQL `Products` operation. Using it, scraping, or acting with a user's session would violate provider terms and expose users.

## Decision

Fahr24 integrates with a transport provider only through documentation the provider publishes for third parties, under terms that permit the intended use. The app never asks for provider passwords, OTPs, cookies, session tokens or payment identifiers. Reverse-engineered endpoints never appear in application code, tests or fixtures.

## Consequences

- Uber: deep links yes (documented); estimates API no (approval-gated, terms forbid aggregation).
- Bolt, FREENOW: app launch only until documentation exists.
- Any proposal to add a provider must cite the document and the terms clause in its ADR.
