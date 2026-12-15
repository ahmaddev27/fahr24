# ADR-0006: Launch cities Berlin and München

**Status:** Accepted. **Date:** 2026-12-15.

## Context

Germany has hundreds of municipal taxi tariffs with different structures. Each must be sourced from an official ordinance, encoded, tested and maintained.

## Decision

Phase 2 encodes Berlin and München only. Other cities follow after the tariff pipeline (schema, runbook, golden tests, two-person review) has run twice without defects. Outside supported cities the app shows route info and ride-app options but no taxi estimate.

## Consequences

- Clear, honest coverage message in the UI.
- Known data issues to resolve first: Berlin official pages were not retrievable online on 2026-12-15 and secondary sources disagree on waiting time; München changed its tariff effective 2026-07-01.
