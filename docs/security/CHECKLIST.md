# Security review checklist

Reusable checklist for the Fahr24 API (`apps/api`, NestJS) and the mobile app (`apps/mobile`, Expo). Run it before every beta or release and after any change to auth, connections, logging or the network layer. Record the outcome in a dated report next to this file (`docs/security/YYYY-MM-DD-review.md`): every item gets Pass, Fail or N/A, with `path:line` evidence. Items trace to OWASP ASVS L1 (V-numbers) and OWASP MASVS (area names); project rules from `CLAUDE.md` and the ADRs carry the tag `PRJ`.

How to use: do not tick an item from memory. Open the code or run the test, then cite the line. A Fail becomes a finding with severity (High, Medium, Low). High findings are fixed before beta; Medium and Low are tracked.

## API

### Authentication and session (ASVS V2, V3)

- [ ] **A-01** Auth is our own self-hosted flow (ADR-0009); no passwords or OTPs are accepted or stored (PRJ, ASVS 2.1).
- [ ] **A-02** Apple and Google identity tokens are verified for signature (provider JWKS), `iss`, `aud` (our client ids) and `exp`; algorithm pinned (ASVS 3.5).
- [ ] **A-03** Identity-token replay is bounded: `nonce` is verified or the residual risk is documented (ASVS 3.5, MASVS-AUTH).
- [ ] **A-04** Access JWT: signed with a secret of at least 32 chars from env only, algorithm pinned, `exp` and `sub` required, issuer checked (ASVS 3.5).
- [ ] **A-05** Token lifetime is short and bounded by config; rotation and revocation are implemented or the gap is documented as accepted (ASVS 3.3, 3.7).
- [ ] **A-06** A valid JWT of a deleted user is rejected (401) on every protected route (PRJ).
- [ ] **A-07** Without `AUTH_JWT_SECRET` every caller is a guest and protected routes answer 401, never a silent downgrade (PRJ).
- [ ] **A-08** Sign-in endpoints are rate limited per client IP and the limit applies before the provider token is verified (ASVS 2.2).

### Authorization and IDOR (ASVS V4)

- [ ] **A-10** Every data route behind `AuthGuard`; the owner id comes only from the verified token, never from body, query or path (ASVS 4.1, 4.2).
- [ ] **A-11** Favorites: reads, updates and deletes are scoped by owner in the repository query; another user's id answers 404, not 403 (ASVS 4.2).
- [ ] **A-12** Connections: list, authorize, callback and disconnect are scoped by owner (ASVS 4.2).
- [ ] **A-13** GDPR consent, export and delete act only on the caller's account; delete cascades all user rows and writes an audit event without the user id (GDPR, ASVS 4.2).
- [ ] **A-14** Public routes are an explicit, reviewed list (health, places, routes, quotes, sign-in).

### OAuth connection manager (ASVS V3, OAuth 2.0 BCP)

- [ ] **A-20** Authorization code flow uses PKCE with S256 only; verifier and state are 256-bit random, server-side, single use, short-lived.
- [ ] **A-21** `state` is bound to the user and provider, checked before the flow is consumed, and expires.
- [ ] **A-22** `redirectUri` is matched exactly against a server allowlist (no open redirect).
- [ ] **A-23** Real ride platforms (Uber, Bolt, FREENOW) have no gateway: authorize answers 409 (PRJ, ADR-0007).
- [ ] **A-24** The mock OAuth provider runs only with its flag and `NODE_ENV !== 'production'` (PRJ).
- [ ] **A-25** No OAuth code, state, verifier or token is persisted or logged; the connection row is a reference only (PRJ).

### Input validation (ASVS V5)

- [ ] **A-30** Every body is parsed by a Zod schema from `packages/contracts` through the global pipe; unknown shapes answer 400 (ASVS 5.1).
- [ ] **A-31** Every string and array in a contract has a maximum length; numbers have ranges (coordinates, ids, tokens) (ASVS 5.1).
- [ ] **A-32** Request body size is bounded and an oversized body is rejected with a 4xx (ASVS 13.1).
- [ ] **A-33** Path parameters are validated or only used as scoped lookups (no raw SQL, no filesystem use) (ASVS 5.3).
- [ ] **A-34** All database access goes through Prisma with parameters; no string-built SQL (ASVS 5.3).

### Rate limiting and abuse (ASVS V11)

- [ ] **A-40** Places proxy is rate limited per IP and per session token.
- [ ] **A-41** Every anonymous route that triggers a paid upstream call (Google Routes, Places) is rate limited.
- [ ] **A-42** The client IP used for limiting cannot be spoofed with `X-Forwarded-For`, and the deployment topology (trusted proxy) is defined.
- [ ] **A-43** Per-user growth is bounded (favorites, in-flight OAuth flows).
- [ ] **A-44** Outbound calls to Google have a timeout.

### HTTP hardening (ASVS V14)

- [ ] **A-50** `X-Powered-By` is disabled.
- [ ] **A-51** CORS is off (no browser client) or restricted to an explicit allowlist.
- [ ] **A-52** Security headers set where they cost nothing (`X-Content-Type-Options: nosniff`, no caching of authenticated responses).
- [ ] **A-53** Dev tooling (Swagger, metrics, debug routes) is not exposed unauthenticated in production.

### Errors and logging (ASVS V7)

- [ ] **A-60** All errors use the `ErrorEnvelope`; unexpected errors answer a generic 500 with a request id, no stack, no message (ASVS 7.4).
- [ ] **A-61** Error bodies never echo credentials or request content.
- [ ] **A-62** Logs go through the redacting allow-list logger; no coordinates, addresses, emails, tokens, Google keys, OAuth material (PRJ).
- [ ] **A-63** Services that handle PII carry the "never log inputs" rule and no `console.*` exists in `src` (PRJ).

### Secrets and configuration (ASVS V6, V14)

- [ ] **A-70** Env is validated by Zod at boot and fails closed, reporting names only, never values (ASVS 14.1).
- [ ] **A-71** Every env var read by code is documented in `.env.example`; `.env*` is git-ignored (PRJ).
- [ ] **A-72** No secret, key or private key is committed (scan the tree and history for `AIza`, `BEGIN PRIVATE KEY`, tokens) (PRJ).
- [ ] **A-73** `GOOGLE_MAPS_API_KEY` is read only in the API, sent in a header, never logged (PRJ, ADR-0003).
- [ ] **A-74** Dev credentials (docker-compose database) are loopback only and marked dev-only.
- [ ] **A-75** `DemoProvider` boot guard: throws when the flag is on under production; tests keep it (PRJ, ADR-0005).

### Supply chain (ASVS V14.2)

- [ ] **A-80** `pnpm audit --prod` and `pnpm audit` run under the lockfile; every high or critical in a runtime path is fixed or waived with a reason and a date.
- [ ] **A-81** CI uses least privilege (`permissions: contents: read`), pinned major versions, frozen lockfile.

## Mobile (MASVS)

### Storage (MASVS-STORAGE)

- [ ] **M-01** The access token is stored only in the platform secure store (Keychain, Keystore via `expo-secure-store`), never in AsyncStorage, files or logs.
- [ ] **M-02** Expired tokens are discarded on load; sign-out and account deletion clear the store.
- [ ] **M-03** Provider identity tokens, OAuth codes and states live in local variables only.
- [ ] **M-04** Android backup does not carry app data that could include the token (`allowBackup` decision made).
- [ ] **M-05** No `console.*` in app code; error text from providers or the browser is dropped (PRJ).

### Network (MASVS-NETWORK)

- [ ] **M-10** All production traffic is https; cleartext is possible only for local development, and platform defaults (ATS, Android cleartext) are not weakened.
- [ ] **M-11** API calls have timeouts; failures are mapped to categories, never shown raw.
- [ ] **M-12** Every API response is parsed with the shared Zod contract before use.
- [ ] **M-13** The bearer header is sent only to the configured API base URL.

### Platform interaction (MASVS-PLATFORM)

- [ ] **M-20** Every screen reachable by deep link (`fahr24://`, expo-router) treats its params as untrusted input and validates them.
- [ ] **M-21** URLs opened with `Linking.openURL` or the browser are https only, from a trusted source, or validated first.
- [ ] **M-22** OAuth and sign-in redirects use the app scheme with PKCE and state; interception by another app on the same scheme is mitigated server-side.
- [ ] **M-23** Permissions are minimal and justified (location when in use only).
- [ ] **M-24** WebView is not used, or hardened.

### Authentication (MASVS-AUTH)

- [ ] **M-30** Apple and Google sign-in use the system flows; Apple requests no scopes, Google only `openid`.
- [ ] **M-31** A nonce is sent to the provider and checked by the API (see A-03).
- [ ] **M-32** A 401 or 403 from the API signs the user out and returns to guest.

### Resilience and secrets (MASVS-CODE, MASVS-RESILIENCE)

- [ ] **M-40** No secret is in the bundle. Only `EXPO_PUBLIC_*` public values are inlined; `EXPO_PUBLIC_*` is documented in `apps/mobile/.env.example` (PRJ).
- [ ] **M-41** The Google Maps key does not appear anywhere in `apps/mobile`, `app.json` or the bundle (PRJ).
- [ ] **M-42** No ride-platform credential input exists: no password, OTP, cookie, session token or payment field; connections are OAuth redirect only (PRJ, ADR-0007).
- [ ] **M-43** No call to an undocumented or internal provider endpoint; Uber's internal GraphQL `Products` operation is absent (PRJ).
- [ ] **M-44** Quotes shown carry `source` and `retrievedAt`; ETAs and fares are never invented; UNKNOWN is never shown as AVAILABLE (PRJ).
- [ ] **M-45** Dependencies in `apps/mobile` pass the audit step (A-80).
