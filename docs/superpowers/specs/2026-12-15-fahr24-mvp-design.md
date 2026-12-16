# Fahr24 MVP Design

**Status:** Approved by founders on 2026-12-15 (decisions delegated to Claude Code with recommendations accepted).
**Supersedes:** scope sections of `docs/prp/Fahr24_PRP_v1.md` where they conflict. The PRP's legal and data-provenance constraints remain binding in full.
**Owner:** founders. **Author:** Claude Code.

## 1. What changed versus PRP v1

PRP v1 is honest that live Uber/Bolt/FREENOW prices are not available, but it still frames the MVP as a "price comparison" screen fed by a DEMO provider. A comparison app that shows demo prices to real users is a tech demo, not a product.

This design reframes the MVP around the value that is legally available today:

> **Enter a trip once. Open it in any ride app with pickup and destination already filled in. See an official taxi fare estimate and the route distance and duration.**

Live price comparison becomes an upgrade behind a formal gate, not a launch requirement.

## 2. Decisions

| #   | Question                       | Decision                                                                                                                                                             | ADR                |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| 1   | MVP value proposition          | Deep links with pre-filled route + official taxi estimate + route info. DEMO provider is dev/test only and never ships to users.                                     | ADR-0001, ADR-0005 |
| 2   | Launch cities for taxi tariffs | Berlin and München first. More cities only after the tariff pipeline is proven.                                                                                      | ADR-0006           |
| 3   | Backend stack                  | NestJS + TypeScript, Prisma, PostgreSQL. Shared Zod contracts with the Expo app.                                                                                     | ADR-0002           |
| 4   | Maps / places / routing        | Google Maps Platform behind a `MapsGateway` interface. Keys stay server-side.                                                                                        | ADR-0003           |
| 5   | Sprint 0 tooling               | pnpm workspaces, TypeScript strict, ESLint, Prettier, Vitest, GitHub Actions. Turborepo, Redis, PostGIS, Maestro, EAS, Sentry deferred to the phase that needs them. | ADR-0004           |
| 6   | Provider integrations          | Only officially documented integrations. No reverse-engineered endpoints, no scraping, no credential collection.                                                     | ADR-0007           |

## 3. Product scope

### 3.1 In scope (MVP, Phases 0 to 4)

- Guest-first search: pickup and destination via autocomplete, optional current location.
- Route summary: distance and duration from the maps provider.
- Option list, each option carrying explicit provenance (`source`, `retrievedAt`) and one of:
  - **Deep link option**: opens the provider app with the route pre-filled. No price shown. Only providers with documented deep links are enabled.
  - **Taxi estimate option**: fare range computed from an official, versioned municipal tariff, with source and validity date visible.
- Offer detail: how the estimate was computed, which factors are excluded, tariff source link.
- Fahr24 account (optional): Apple/Google/Email sign-in, favorites, GDPR delete/export.
- Provider Connection Manager skeleton with mock OAuth only. All real providers disabled.
- Beta distribution via TestFlight and Play internal testing.

### 3.2 Out of scope (MVP)

- Booking or payment inside Fahr24.
- Live prices or ETAs from Uber, Bolt, FREENOW. Shown only when the Live Provider Gate passes.
- User-submitted quotes (removed entirely; data quality risk outweighs value).
- Driver tracking, surge display, promotions.
- Any collection of ride-platform passwords, OTPs, cookies, session tokens, payment identifiers.
- Arabic UI (German and English at launch).

## 4. Architecture

Modular monolith with a provider adapter pattern. One deployable API, one mobile app, shared packages.

```text
apps/mobile      Expo + React Native + TypeScript
apps/api         NestJS + TypeScript (REST, OpenAPI)
packages/contracts          Zod schemas + inferred types (single source of truth for API shapes)
packages/comparison-engine  Pure functions: sorting, ranking, comparison price selection
packages/provider-sdk       QuoteProvider interface, capability flags, registry helpers
```

### 4.1 API modules

| Module          | Responsibility                                                                          | Phase |
| --------------- | --------------------------------------------------------------------------------------- | ----- |
| `config`        | Env validation with Zod at boot. Fail fast on missing/invalid config.                   | 0     |
| `health`        | `GET /health`                                                                           | 0     |
| `quotes`        | `POST /v1/quotes/compare`: validate, fan out to enabled providers, merge, sort.         | 0     |
| `providers`     | Provider registry. Each provider declares capabilities and is enabled by config.        | 0     |
| `places`        | Autocomplete and place details proxy over `MapsGateway`. Session tokens, rate limiting. | 1     |
| `routes`        | `POST /v1/routes/estimate` over `MapsGateway`. Short-TTL in-memory cache.               | 1     |
| `tariffs`       | Versioned municipal taxi tariffs, city resolution, fare calculator.                     | 2     |
| `auth`          | JWT verification against the auth provider, `GET /v1/me`.                               | 3     |
| `favorites`     | CRUD with ownership checks.                                                             | 3     |
| `connections`   | OAuth 2.0 + PKCE flow skeleton with a mock provider. Real providers disabled.           | 3     |
| `consent-audit` | Consent and audit events, export and deletion.                                          | 3     |

Layering inside each module: Controller (thin) → Service (business rules) → Repository (Prisma) → Model. Providers and gateways are injected through NestJS DI so tests swap them for in-memory fakes.

### 4.2 Providers

```typescript
interface QuoteProvider {
  readonly id: ProviderId; // 'uber' | 'bolt' | 'freenow' | 'taxi' | 'demo'
  capabilities(): ProviderCapabilities; // { liveQuotes, pickupEta, fareEstimate, deepLink }
  quote(input: QuoteInput): Promise<Quote[]>;
}
```

| Provider                            | Phase | Enabled when                                                                                                                                                                                                                                                                                         | Produces                                                                                                                  |
| ----------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `DemoProvider`                      | 0     | `FAHR24_ENABLE_DEMO_PROVIDER=true` AND `NODE_ENV !== 'production'`. Boot fails if enabled in production.                                                                                                                                                                                             | Deterministic fixtures marked `source: 'DEMO'`.                                                                           |
| `DeepLinkProvider` (Uber)           | 1     | Documentation verified and recorded in `docs/research`.                                                                                                                                                                                                                                              | Option with `bookingUrl`, `fare: null`, `availability: 'UNKNOWN'`, `source: 'DEEP_LINK'`.                                 |
| `AppLaunchProvider` (Bolt, FREENOW) | 1     | Always, as a convenience. Research on 2026-12-15 found no official deep link for either, so the option only launches the app (or its store page) and offers copy-to-clipboard for both addresses. Labeled "route not pre-filled". Pre-fill adapters stay disabled until an official document exists. | Option with `bookingUrl` pointing at the app/store link, `fare: null`, `availability: 'UNKNOWN'`, `source: 'APP_LAUNCH'`. |
| `TaxiTariffProvider`                | 2     | Pickup resolves to a city with an active tariff version.                                                                                                                                                                                                                                             | `source: 'TAXI_TARIFF'`, `fare.kind: 'RANGE'`, tariff version id and source URL in the quote.                             |
| `AuthorizedApiProvider`             | Gate  | Never in MVP. Interface only. Note: Uber's API Terms of Use (March 2026, section III.G) prohibit aggregating Uber data with competitors' data, and estimate endpoints are approval-gated. The gate therefore applies only to providers whose terms permit comparison.                                | `source: 'AUTHORIZED_API'`.                                                                                               |

### 4.3 Maps gateway

```typescript
interface MapsGateway {
  autocomplete(input: {
    query: string;
    sessionToken: string;
    locationBias?: Coordinates;
  }): Promise<PlaceSuggestion[]>;
  placeDetails(input: { placeId: string; sessionToken: string }): Promise<PlaceDetails>;
  computeRoute(input: { origin: Coordinates; destination: Coordinates }): Promise<RouteEstimate>;
}
```

`GoogleMapsGateway` is the only production implementation in MVP. `InMemoryMapsGateway` serves tests. The mobile app never holds a Google key; it calls the Fahr24 API, which enforces rate limits and session-token hygiene.

## 5. Data contracts

Changes relative to PRP section 7, all in `packages/contracts`:

- `QuoteSource = 'DEMO' | 'TAXI_TARIFF' | 'DEEP_LINK' | 'APP_LAUNCH' | 'AUTHORIZED_API'`. `USER_PROVIDED` removed. `DEEP_LINK` means the route is pre-filled in the provider app; `APP_LAUNCH` means the app is only opened.
- `Quote` gains `tariff?: { versionId: string; sourceUrl: string; validFrom: string; validTo: string | null }` for taxi estimates.
- `Fare.kind` stays `'FIXED' | 'ESTIMATE' | 'RANGE'`. Amounts in integer cents, currency `'EUR'`.
- `CompareRequest = { pickup: Coordinates; destination: Coordinates; sortBy?: 'price' | 'pickupEta' }`.
- `CompareResponse = { requestId: string; retrievedAt: string; options: Quote[]; warnings: string[] }`.
- Unified error envelope: `{ error: { code: string; message: string; details?: unknown }; requestId: string }`.

Rules carried over unchanged from the PRP: no quote without `source` and `retrievedAt`; `pickupEtaMinutes` is never derived from `tripDurationSeconds`; `UNKNOWN` availability never becomes `AVAILABLE`; `bookingUrl` is omitted unless the provider is enabled and documented.

### 5.1 Comparison rules (`packages/comparison-engine`)

- Sorting by price uses a comparison amount: `FIXED` uses the amount, `RANGE` and `ESTIMATE` use the midpoint. The UI labels the kind so the user sees why.
- Options without a fare (deep links) sort after priced options when sorting by price, keeping their declared provider order.
- Options with `pickupEtaMinutes: null` sort last when sorting by ETA and display "not available".

### 5.2 Taxi tariff model

```typescript
type TaxiTariffVersion = {
  id: string; // e.g. 'berlin-2025-01'
  city: 'berlin' | 'muenchen';
  validFrom: string; // ISO date
  validTo: string | null;
  sourceUrl: string; // official ordinance or city page
  baseFareCents: number;
  distanceTiers: { uptoMeters: number | null; centsPerKm: number }[]; // last tier uptoMeters = null
  waitingCentsPerHour: number;
  surcharges: {
    code: string;
    label: string;
    cents: number;
    appliesWhen: 'always' | 'night' | 'airport' | 'manual';
  }[];
};
```

The calculator is a pure function `estimateFare(tariff, distanceMeters, durationSeconds, options)` that returns a `Fare` of kind `RANGE`: the lower bound is base + distance tiers; the upper bound adds a documented waiting-time allowance derived from route duration. The formula and its limits are documented next to the code and shown in Offer Detail. Golden test cases per tariff version are mandatory.

City resolution for the pickup point uses simple bounding polygons shipped in code for Berlin and München. Outside both: no taxi option, no error.

## 6. Mobile app flows

1. **Search**: pickup and destination with autocomplete (Phase 1; Phase 0 accepts manual coordinates for the vertical slice). Optional current location with explicit permission and manual fallback. Same-address warning.
2. **Results**: route card (distance, duration), then option cards. Each card shows provider, option kind, price or "no price available", pickup ETA or "not available", source and retrieved time. Dev builds show a persistent DEMO banner when the demo provider is on.
3. **Offer detail**: estimate breakdown, excluded factors, tariff source and validity, or for deep links a plain explanation that the price is shown inside the provider app.
4. **Open in provider**: deep link; on failure fall back to the documented web URL.
5. **Account** (Phase 3): guest by default; sign in to save favorites; delete and export.
6. **Connected accounts** (Phase 3): list with all unsupported providers visibly disabled and explained.

## 7. Security and privacy

- No provider credentials of any kind are collected or stored. Enforced by review checklist and by the absence of any input for them.
- Google Maps key is server-side only, restricted by API and by IP where possible, with budget alerts.
- Search coordinates are not persisted beyond the request except as short-retention aggregated metrics without precise locations. Logs redact coordinates and addresses.
- Favorites are stored only on explicit user action.
- OAuth skeleton uses Authorization Code + PKCE, `state`, strict redirect URI matching, token revocation on disconnect where supported.
- Rate limiting on all public endpoints. Ownership checks on every user-scoped resource (IDOR tests required).
- Secrets live in environment or a secrets manager, never in the repo. `.env.example` documents every variable.

## 8. Testing strategy

| Layer                                         | Tool                                                                  | Phase    |
| --------------------------------------------- | --------------------------------------------------------------------- | -------- |
| Contracts, comparison engine, fare calculator | Vitest unit tests, golden cases                                       | 0, 2     |
| API                                           | Vitest + supertest against Nest app with in-memory gateways/providers | 0 onward |
| Mobile                                        | Component tests for results rendering and provenance labels           | 0 onward |
| E2E                                           | Maestro: search → results → open provider; guest flow                 | 4        |
| Security                                      | PKCE/CSRF tests, IDOR tests, rate-limit tests                         | 3        |

CI runs lint, typecheck and tests on every PR. A PR is not mergeable with failing checks.

## 9. Tooling and repository

- pnpm workspaces, Node 24, TypeScript strict everywhere.
- ESLint + Prettier shared config package or root config.
- Conventional Commits. One PR per issue. Every PR links its issue and states how it was verified.
- `docs/adr` holds decisions. `docs/planning/ROADMAP.md` and `docs/planning/tasks.csv` hold phases, milestones and task ownership. GitHub Milestones and Issues mirror them.

## 10. Risks and mitigations

| Risk                                                                 | Mitigation                                                                                                                             |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Bolt and FREENOW have no documented deep link (confirmed 2026-12-15) | Ship Uber pre-fill + taxi estimate + app-launch options. Business track pursues partner programs. Re-check documentation each quarter. |
| Uber API terms forbid aggregated display with competitors            | Do not plan on Uber live prices. Treat the Live Provider Gate as open only to providers with permissive terms.                         |
| Tariff encoding errors                                               | Official source cited per version, golden tests, two-person review of every tariff change, validity dates shown to users.              |
| Google Maps cost                                                     | Session tokens for autocomplete, server-side caching of identical route requests, budget alerts, gateway abstraction allows switching. |
| Legal exposure (PBefG, trademarks)                                   | Legal review package in Phase 4 before public release. Nominative use of provider names only, no logos without permission.             |
| Two-person team overload                                             | Minimal tooling, Claude Code takes well-scoped issues, strict YAGNI.                                                                   |

## 11. Open items

- Uber deep links are documented (see `docs/research/2026-12-15-providers-tariffs-research.md`). Whether `client_id` is mandatory is not stated; register a Uber developer application early in Phase 1 to obtain one.
- Berlin: official ordinance pages were not retrievable online on 2026-12-15. Obtain the current Taxitarifverordnung text (GVBl. or Senatsverwaltung PDF) before encoding; secondary sources disagree on waiting time.
- München: a tariff change effective 2026-07-01 was announced. Encode the version in force and record the prior version for history.
- Choose Supabase Auth vs Auth0 at the start of Phase 3 (ADR required).
- Business model is undefined. It does not block Phases 0 to 2. It must be decided before Phase 4 store listing.
