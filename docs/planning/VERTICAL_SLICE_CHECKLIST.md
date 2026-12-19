# Vertical slice walkthrough checklist (F24-014)

Refs issue #14. Acceptance: this checklist is completed on one iOS and one Android simulator or device, and the screenshots are attached to the issue.

The goal is one end-to-end pass: mobile app, local API, demo quotes. It proves the slice works on both platforms. It does not test real providers, real prices or real tariffs.

Rules for every tester:

- Use the demo provider only. Every quote you see must be labelled DEMO.
- Do not enter or screenshot real home addresses, real coordinates of people, emails, ride-platform passwords or codes. Use public landmarks (for example Brandenburger Tor) or the fixed demo coordinates below.
- Never put secrets or Google Maps keys into `apps/mobile/.env`.

## 1. Setup

Prerequisites: Node 24, pnpm 9 (`corepack enable`), then `pnpm install` from the repo root. iOS needs Xcode and a simulator (macOS only), Android needs Android Studio and an emulator, or a physical device with Expo Go.

### 1.1 API (local, demo provider on)

The demo provider only runs when `FAHR24_ENABLE_DEMO_PROVIDER=true` and `NODE_ENV` is not `production`. The API refuses to boot otherwise (boot-time guard).

```bash
export NODE_ENV=development
export PORT=3000
export FAHR24_ENABLE_DEMO_PROVIDER=true
# DATABASE_URL, GOOGLE_MAPS_API_KEY, AUTH_JWT_SECRET are optional for this walkthrough.
# Optional: HOST=127.0.0.1 binds to this machine only (default: all interfaces, needed for a physical device).
pnpm dev:api
```

Check it is up: `curl http://localhost:3000/health` returns `{"status":"ok",...}`.

- Without `GOOGLE_MAPS_API_KEY` the API uses a deterministic in-memory maps gateway, so address search returns fake but stable results and no Google key is needed.
- A database is optional. Without `DATABASE_URL`, search and compare work; favorites and tariffs that need persistence may not.
- Binding: the API listens on `PORT` (default 3000) on all interfaces, or only on `HOST` when set.

Start command: `pnpm dev:api` (alias for `pnpm --filter @fahr24/api dev`). It runs `node --import ./scripts/register.mjs src/main.ts` from source; a small SWC-based Node loader (`apps/api/scripts/ts-loader.mjs`) compiles the TypeScript with decorator metadata, which NestJS DI needs and `tsx` does not emit. No build step. Leave it running in its own terminal.

Check that the API is up (the route is `POST /v1/quotes/compare`; `GET /health` is the health route):

```bash
curl -s -X POST http://localhost:3000/v1/quotes/compare -H 'content-type: application/json' -d '{}'
```

A 400 validation error envelope means the API is running and validating input.

### 1.2 Mobile (Expo)

```bash
cp apps/mobile/.env.example apps/mobile/.env   # optional
pnpm --filter @fahr24/mobile start             # press i for iOS simulator, a for Android emulator
```

`EXPO_PUBLIC_API_URL` is inlined at bundle time, so restart Expo (use `--clear`) after changing it. The app accepts only `http` or `https` and falls back to `http://localhost:3000` if unset. Choose the value like this:

| Where the app runs | `EXPO_PUBLIC_API_URL`                                                |
| ------------------ | -------------------------------------------------------------------- |
| iOS simulator      | `http://localhost:3000`                                              |
| Android emulator   | `http://10.0.2.2:3000` (`localhost` is the emulator itself)          |
| Physical device    | `https://...` reachable from the device (tunnel or deployed dev API) |

Cleartext `http` is only allowed for `localhost`, `127.0.0.1`, `10.0.2.2` and `[::1]`; use `https` for everything else. A physical device cannot reach `localhost` on your computer, so use an `https` tunnel or a hosted dev API. Never point a test build at a production API with the demo provider.

Fill in the setup block of the results table (API start command, API URL, build type, Expo SDK output).

## 2. Walkthrough steps

Use these demo coordinates if the address search is not available. Pickup: latitude 52.5163, longitude 13.3777. Destination: latitude 52.5208, longitude 13.4095. Take a screenshot at every step marked (S).

| #   | Step                                                                                 | Expected                                                                                                                          |
| --- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Launch the app. (S)                                                                  | Home screen opens without crash or red error screen. Language follows the device (de or en).                                      |
| 2   | Open Search. (S)                                                                     | Pickup and destination inputs, sort choice and compare button are visible.                                                        |
| 3   | Type an address in the pickup address field.                                         | Suggestions appear; picking one fills the coordinates. If no suggestion, the "no addresses found" text shows.                     |
| 4   | Fill the destination (address or coordinates above). (S)                             | Both points are set. Identical points show a hint but still allow comparing.                                                      |
| 5   | Optional: tap "use current location" and deny the permission.                        | A message explains that search works without location. Nothing crashes.                                                           |
| 6   | Run the comparison.                                                                  | Results screen opens with a loading state, then offers.                                                                           |
| 7   | Check the DEMO labelling. (S)                                                        | A DEMO banner is visible, and every offer shows the source `DEMO` and the retrieved time.                                         |
| 8   | Check sorting. (S before and after)                                                  | Toggle "sort by": price orders by price ascending, pickup time by ETA ascending. Offers with a missing value sort last.           |
| 9   | Open one offer. (S)                                                                  | Detail screen shows price (or range), kind (fixed, estimate, range), availability, source and retrieved time. No invented values. |
| 10  | Go back to results, then open a second offer.                                        | Detail matches the tapped offer.                                                                                                  |
| 11  | Use the "open provider" action on the offer, if present in your build.               | The provider app opens, or its store or web page. For demo offers a safe no-op or message is acceptable. Note what happened.      |
| 12  | Rotate or background and foreground the app (Android: also press back from results). | State is kept or search restarts cleanly; no crash.                                                                               |

If your build is older than the PRs below, steps may differ. Mark a step `n/a` and write the reason in notes.

Open PRs that change what testers see (check which are merged before you start, `git log origin/main`):

- #113 adds the shared empty, error, timeout and offline states with retry.
- #116 adds the route card (distance and duration), option cards that open the provider app and fall back to the store, and copy of pickup and destination.
- #114 adds the Uber link behind `FAHR24_ENABLE_UBER_DEEPLINK` (off by default; not part of this walkthrough).

## 3. States to provoke

Do these on both platforms after the happy path. Screenshot each (S). The app must show a readable message and, where retry makes sense, a retry button. It must not show raw error text, status codes or stack traces. These screens come from #113; before it is merged, record what you see.

| #   | State         | How to provoke                                                                                                | Expected                                                     |
| --- | ------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| S1  | Offline       | Stop the API (or turn on airplane mode on the device), then run a comparison.                                 | "Offline" or network error message with a retry action.      |
| S2  | Timeout       | Make the API slow or unreachable (for example a firewall rule, or a tunnel that drops), then compare.         | Timeout message and retry. The app does not hang forever.    |
| S3  | Recovery      | Start the API again (or turn airplane mode off) and press retry.                                              | The comparison runs again and shows results.                 |
| S4  | Empty         | Start the API with `FAHR24_ENABLE_DEMO_PROVIDER=false` and `FAHR24_ENABLED_PROVIDERS=` (empty), then compare. | An empty state tells the user there are no offers; no crash. |
| S5  | Invalid input | Leave the destination blank and compare.                                                                      | Inline validation or an error message; no request crash.     |

Restart the API with the normal demo settings afterwards.

## 4. Screenshots to attach to issue #14

Attach to the issue, one set per platform, named `ios-<step>.png` and `android-<step>.png`:

- Step 1 home, step 2 search, step 4 filled inputs
- Step 7 results with the DEMO banner and source labels
- Step 8 results sorted by price and by pickup time
- Step 9 offer detail
- S1 offline, S2 timeout, S4 empty

Before uploading, crop out or blur anything personal: your real location, account names, notification content, emails.

## 5. Results

Copy this block once for iOS and once for Android. Mark each step `pass`, `fail` or `n/a`. A step that fails needs a note and a new issue.

### iOS

| Field                       | Value |
| --------------------------- | ----- |
| Simulator or device (model) |       |
| OS version                  |       |
| Expo and app build (commit) |       |
| API start command used      |       |
| `EXPO_PUBLIC_API_URL`       |       |
| Tester                      |       |
| Date                        |       |

| Step | Result | Notes |
| ---- | ------ | ----- |
| 1    |        |       |
| 2    |        |       |
| 3    |        |       |
| 4    |        |       |
| 5    |        |       |
| 6    |        |       |
| 7    |        |       |
| 8    |        |       |
| 9    |        |       |
| 10   |        |       |
| 11   |        |       |
| 12   |        |       |
| S1   |        |       |
| S2   |        |       |
| S3   |        |       |
| S4   |        |       |
| S5   |        |       |

### Android

| Field                       | Value |
| --------------------------- | ----- |
| Emulator or device (model)  |       |
| OS version (API level)      |       |
| Expo and app build (commit) |       |
| API start command used      |       |
| `EXPO_PUBLIC_API_URL`       |       |
| Tester                      |       |
| Date                        |       |

| Step | Result | Notes |
| ---- | ------ | ----- |
| 1    |        |       |
| 2    |        |       |
| 3    |        |       |
| 4    |        |       |
| 5    |        |       |
| 6    |        |       |
| 7    |        |       |
| 8    |        |       |
| 9    |        |       |
| 10   |        |       |
| 11   |        |       |
| 12   |        |       |
| S1   |        |       |
| S2   |        |       |
| S3   |        |       |
| S4   |        |       |
| S5   |        |       |

## 6. Sign-off

The issue can be closed when both platform tables are complete, every failed step has a linked issue, and the screenshots are attached to #14.
