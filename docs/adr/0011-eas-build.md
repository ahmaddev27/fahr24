# ADR-0011: Mobile builds with EAS Build (cloud), pulled forward from Phase 4

Status: Accepted
Date: 2026-12-19
Decision maker: the owner

## Context

ADR-0004 deferred EAS to Phase 4 (issue #50, F24-403). The owner decided on 2026-12-19 to build the mobile app (React Native via Expo, `apps/mobile`) with Expo's cloud build service, EAS Build, and to pull that setup forward.

Note on numbering: 0010 stays reserved for the business model (issue #63, F24-B06). This ADR therefore uses 0011.

## Decision

- `apps/mobile/eas.json` defines three profiles: `preview` (internal distribution; Android APK, iOS Simulator build), `preview-device` (internal distribution; Android APK, iOS ad hoc device build) and `production` (store builds, `autoIncrement`).
- Build numbers are remote: `cli.appVersionSource: "remote"`, so EAS stores `android.versionCode` and `ios.buildNumber` and `production` increments them. `app.json` stays free of build numbers.
- Build workers use Node 24.11.0 and pnpm 9.15.9, matching the repo (`engines.node >= 24`, `packageManager`).
- No `development` profile and no `expo-dev-client` for now: the app's native modules (secure-store, location, web-browser, apple-authentication, auth-session) are in the Expo SDK and run in Expo Go. Revisit when a module outside Expo Go is needed.
- Environment values live in EAS environment variables per environment (`preview`, `production`), not in `eas.json`. Maps keys and other secrets never go into the app or `eas.json` (CLAUDE.md, ADR-0003).
- No CI workflow triggers builds. The owner starts them.

## What this pulls forward from ADR-0004

Only EAS (F24-403). Sentry, Maestro, Turborepo, Redis and PostGIS stay deferred.

## Consequences

Costs and limits (Expo pricing page, retrieved 2026-12-19): the free plan lists up to 15 Android and 15 iOS builds, low queue priority and a 45-minute build timeout; the page does not say how the quota resets. Check https://expo.dev/pricing before relying on it. Signed builds need the owner's Expo account. iOS device and store builds additionally need an Apple Developer Program account, and store builds need Play Console (issue #61). Builds depend on Expo's service availability and queue.

## Alternatives

Local builds (`eas build --local`, or Gradle/Xcode directly): no queue or quota, but needs a Mac for iOS, Android SDK and signing set-up on each machine, and no hosted internal distribution page. Not chosen as the default; still available as a fallback.
