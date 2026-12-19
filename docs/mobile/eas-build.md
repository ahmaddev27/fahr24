# Building the mobile app with EAS Build

Decision: [ADR-0011](../adr/0011-eas-build.md). Config: `apps/mobile/eas.json`. Run all `eas` commands from `apps/mobile`. Builds cost quota or money, so only the owner starts them; no CI workflow does.

## Profiles

| Profile          | Android                       | iOS                                                       | Needs Apple account |
| ---------------- | ----------------------------- | --------------------------------------------------------- | ------------------- |
| `preview`        | APK, installable directly     | Simulator build (no signing)                              | No                  |
| `preview-device` | APK                           | Ad hoc build for registered iPhones                       | Yes (#61)           |
| `production`     | AAB for Play, `autoIncrement` | Store build for TestFlight and App Store, `autoIncrement` | Yes (#61)           |

Build numbers (`versionCode`, `buildNumber`) are stored by EAS (`appVersionSource: remote`) and incremented on `production`. The user-facing version stays `expo.version` in `app.json`.

## Owner's one-time steps

1. Create an Expo account (or an organization) at https://expo.dev.
2. In `apps/mobile` run `npx eas-cli login` yourself. Never share the password with anyone or any tool.
3. Run `npx eas-cli init`. It writes `extra.eas.projectId` and `owner` into `apps/mobile/app.json`; commit that change.
4. Set the EAS environment variables for the `preview` and `production` environments (dashboard on expo.dev, or `eas env:*`):
   - `EXPO_PUBLIC_API_URL`: the API base URL. Must be `https://` outside local development. The production API host is not decided yet (F-04), so set it once it exists.
   - `EXPO_PUBLIC_GOOGLE_CLIENT_ID`: the public Google OAuth client id (needed for Google sign-in).
   - Use plain text or sensitive visibility; these values end up in the app bundle. Never create a Google Maps key or any secret as an `EXPO_PUBLIC_*` variable.
5. Build for Android testers: `npx eas-cli build -p android --profile preview`.
6. Install: open the build page link (or scan the QR code) on an Android phone and install the APK.

## Needs the Apple Developer and Play Console accounts (#61)

- iOS builds on real devices (`preview-device`, TestFlight): Apple Developer Program membership, credentials managed by EAS, registered test devices for ad hoc builds.
- App Store Connect app record, TestFlight testers, store listing.
- Play Console app, signed AAB upload (`production`), internal testing track, and a service account key for `eas submit` (the key is a secret: never commit it).
- Sign in with Apple capability for bundle id `de.fahr24.app`, and Google OAuth client ids for Android and iOS.

Until then iOS can only be checked with the `preview` simulator build (macOS required to run it).

## Optional: trigger from CI

Create an Expo access token, store it as the GitHub secret `EXPO_TOKEN`, and a future workflow could run `eas build --non-interactive`. This is deliberately not set up: builds cost money and the owner decides when they run.

## Monorepo notes

EAS installs from the repo root with pnpm (version pinned in `eas.json`) and Metro resolves the workspace packages (`@fahr24/contracts`, `@fahr24/comparison-engine`, whose `main` is TypeScript source) through `expo/metro-config` defaults, so no `.npmrc` or `metro.config.js` is needed. See the PR for the checks behind this.
