# ADR-0009: Own self-hosted authentication behind an AuthGateway, guest by default (Supabase and Auth0 considered)

**Status:** Accepted. **Date:** 2026-12-16. Accepted by the founders: Fahr24 builds its own authentication.

## Decision

Fahr24 implements its **own authentication, self-hosted**, behind the existing `AuthGateway` port. Neither Supabase Auth nor Auth0 is adopted. The comparison below is kept as the considered alternatives.

Rationale: full control over the identity flow, no vendor lock-in, no per-MAU cost, and GDPR data stays in our own PostgreSQL (self-managed, ADR-0002).

Scope of the MVP implementation (F24-302):

- **Apple and Google social sign-in only.** The API verifies the provider identity token (signature against the provider public JWKS, `iss`, `aud` from env, `exp`) and issues a Fahr24-signed HS256 access JWT. No passwords and no OTPs are stored or handled.
- **Email/password is deferred.** It needs a transactional email provider (verification and reset mails), which is a separate founder and account decision.
- **Refresh tokens are a future enhancement.** The MVP issues a short-lived access JWT only (`AUTH_JWT_TTL_SECONDS`).
- Auth is **off unless configured**: without `AUTH_JWT_SECRET` the guest gateway stays bound and every caller is a guest.
- Stored PII is minimal: the `User` row holds the provider, the provider subject and an optional verified email.

## Context

Phase 3 adds accounts and favorites. The MVP value (ADR-0001) must work without an account, so guests stay first-class. The backend is NestJS with Prisma on our own PostgreSQL (ADR-0002), and we serve German users, so GDPR and EU data residency matter. We never collect or store ride-platform credentials (ADR-0007); this ADR concerns only Fahr24 accounts.

## Options

Prices are indicative figures from public pricing pages as known at writing and must be re-verified on the vendor sites before the founders decide.

| Criterion                    | Supabase Auth                                                                               | Auth0                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Free tier                    | About 50,000 MAU                                                                            | About 25,000 MAU                                                                   |
| First paid step              | Pro plan about USD 25 per month, 100,000 MAU included, then about USD 0.00325 per extra MAU | Per-MAU plan bands; materially higher cost per MAU, steep jumps past the free tier |
| Social login (Apple, Google) | Yes                                                                                         | Yes                                                                                |
| Email magic link / OTP       | Yes                                                                                         | Yes                                                                                |
| Passkeys / WebAuthn          | Supported, less mature                                                                      | Supported, mature                                                                  |
| MFA                          | TOTP; more on higher plans                                                                  | Broad, enterprise grade                                                            |
| Enterprise SSO, SAML         | Higher plans or add-on                                                                      | Strong, but not needed for a B2C MVP                                               |
| EU data residency            | EU (Frankfurt) project region                                                               | EU tenant region                                                                   |
| Expo / React Native SDK      | Official JS client, works with Expo                                                         | Official React Native SDK                                                          |
| NestJS verification          | Verify JWT locally against JWKS                                                             | Verify JWT locally against JWKS                                                    |
| Lock-in                      | Moderate: users in the Supabase auth schema, exportable, bcrypt hashes portable             | Moderate: user export available, password hash export may need a support request   |
| Operational weight           | One more managed project, can later host Postgres too                                       | Pure identity SaaS, no extra database                                              |

## Original proposal (superseded by the decision above)

1. Introduce an `AuthGateway` port in `apps/api` now (`resolvePrincipal(context): Promise<Principal>`). It exposes only a vendor-neutral `Principal` of kind `guest` or `authenticated` with an opaque Fahr24 user id. No vendor SDK types cross the port.
2. Ship `GuestAuthGateway` as the default binding under the `AUTH_GATEWAY` token. Every caller is an anonymous guest. No vendor, no keys, no env vars. Guest remains the default until a vendor adapter is explicitly wired.
3. Recommendation for the founders: **Supabase Auth**. It is cheaper at MVP scale (large free tier, flat Pro plan), covers the needed methods (Apple, Google, magic link), offers an EU region, and verification in NestJS is a local JWKS check. Choose Auth0 instead if enterprise SSO, mature passkeys or advanced MFA become requirements before launch.
4. The vendor adapter, its env vars (documented in `.env.example`) and any dependency are added in a later issue after the founders accept this ADR.

## Consequences

- Swapping vendors means writing one adapter and changing one provider binding; controllers and services depend only on `AuthGateway`.
- Tokens are transient request input: never stored, never logged, never placed in error reports. Principals carry no email or name, so logs stay free of personal data.
- Guest behavior is covered by tests, so accounts cannot silently become mandatory.
- Own auth means we carry the security upkeep (secret rotation, JWKS handling, abuse limits). Postgres stays our own (ADR-0002).
