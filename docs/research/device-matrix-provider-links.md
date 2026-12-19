# Device matrix: provider app links (F24-112)

Refs issue #26. Acceptance: iOS and Android, app installed and not installed; results table added to `docs/research`.

Status: protocol and empty results table. **No results have been recorded yet.** The founders fill the cells on real devices. Do not guess or copy results from other sources.

## What we are testing

When a user taps "open provider" on an offer, what actually happens on a real device, with and without the provider app installed. This feeds the decision on which links the app may rely on.

| Provider | Link the app uses                                                                                                                                                | Pre-fills pickup and drop-off?                                    |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Uber     | `https://m.uber.com/looking?client_id=<id>&pickup=<Location JSON>&drop[0]=<Location JSON>` (the `client_id` parameter is omitted when `UBER_CLIENT_ID` is empty) | Yes, as designed. This is the only provider with a pre-fill link. |
| Bolt     | `https://bolt.eu/en/`, store fallback: App Store `id675033630`, Google Play `ee.mtakso.client`                                                                   | No. No documented pre-fill link exists.                           |
| FREENOW  | `https://www.free-now.com/de/`, store fallback: App Store `id357852748`, Google Play `taxi.android.client`                                                       | No. No documented pre-fill link exists.                           |

Sources: Bolt and FREENOW URLs in `packages/provider-sdk/src/app-launch-links.ts` (retrieved 2026-12-16). Uber format from PR #114 (official Uber docs, retrieved 2026-12-19). `<Location JSON>` is `{"latitude":...,"longitude":...}`, URL-encoded, 6 decimals. Only coordinates and the optional `client_id` are sent; no addresses or user data.

The app opens the booking URL first, then the platform store URL if that fails (PR #116).

## Open question this answers

Is the Uber `client_id` required for the link to work? The Uber docs do not say clearly. Test Uber both **with** and **without** `UBER_CLIENT_ID` (see "Uber runs" below) and record the difference. Use only the `client_id` of the Uber developer app (F24-104) in a dev build; never publish it in screenshots, notes or this file beyond "set" or "not set".

## Prerequisites

1. Merge state: Uber rows need PR #114 (Uber link provider behind a flag) merged, and the route and option cards from PR #116 (and its base, PR #113). Bolt and FREENOW rows need #116 for the "open provider" action. Check with `git log origin/main` before testing; if a PR is not merged, build from its branch and write the commit in the results.
2. A dev build of the app and a local or dev API (see `docs/planning/VERTICAL_SLICE_CHECKLIST.md` for setup and `EXPO_PUBLIC_API_URL` rules).
3. For Uber, start the API with the flag on, not in production:
   ```bash
   export NODE_ENV=development
   export FAHR24_ENABLE_UBER_DEEPLINK=true
   # run 1: leave UBER_CLIENT_ID unset
   # run 2: export UBER_CLIENT_ID=<client_id of the dev app>   (do not paste it into this doc)
   ```
4. A real device per platform for the final results (iOS and Android). Simulators are acceptable only for the "not installed" rows and must be marked as such.
5. For each provider and platform, prepare two states: app installed and signed in or not (note which), and app not installed (uninstall it, or use a device that never had it). Reboot or clear recents between runs so that a previously opened app does not distort the result.

## Protocol (per row)

1. Set the app state (installed or not installed). Note the installed app version.
2. In the Fahr24 dev build, search with public landmarks (for example Brandenburger Tor to Alexanderplatz). Do not use real home addresses.
3. Open the offer card for the provider and tap the open-provider action. For Uber you need an Uber offer in the results (flag on).
4. Observe and record, in this order:
   - What opened: `app` (provider app), `store` (App Store or Play Store page), `web` (browser or in-app browser page), `error` (nothing opened or an error message), or `chooser` (OS asks which app to use).
   - Did it need more than one tap, or a prompt such as "open in app"?
   - Uber only: are pickup and drop-off pre-filled? Record `both`, `pickup only`, `drop only`, `none`, or `n/a` if the app asked for login first, and whether they survived login.
   - Did the app return cleanly to Fahr24 on back or app switch?
5. Take a screenshot of the landing screen. Crop out personal data.
6. Add any odd behaviour to notes (login wall, region block, redirect loops, wrong country, store opened in browser).

Allowed values for the "opened" column: `app`, `store`, `web`, `chooser`, `error`.

## Results

Fill one row per cell of the matrix. Leave a cell empty if it was not tested.

Common fields for every row: tester, date, device model, OS version, provider app version, Fahr24 build (commit).

### Uber (needs #114, flag on)

| Platform | Provider app  | `UBER_CLIENT_ID` | Opened (app/store/web/chooser/error) | Pickup pre-filled | Drop-off pre-filled | Device, OS | App version | Tester | Date | Notes |
| -------- | ------------- | ---------------- | ------------------------------------ | ----------------- | ------------------- | ---------- | ----------- | ------ | ---- | ----- |
| iOS      | installed     | unset            |                                      |                   |                     |            |             |        |      |       |
| iOS      | installed     | set              |                                      |                   |                     |            |             |        |      |       |
| iOS      | not installed | unset            |                                      |                   |                     |            |             |        |      |       |
| iOS      | not installed | set              |                                      |                   |                     |            |             |        |      |       |
| Android  | installed     | unset            |                                      |                   |                     |            |             |        |      |       |
| Android  | installed     | set              |                                      |                   |                     |            |             |        |      |       |
| Android  | not installed | unset            |                                      |                   |                     |            |             |        |      |       |
| Android  | not installed | set              |                                      |                   |                     |            |             |        |      |       |

### Bolt

| Platform | Provider app  | Opened (app/store/web/chooser/error) | Device, OS | App version | Tester | Date | Notes |
| -------- | ------------- | ------------------------------------ | ---------- | ----------- | ------ | ---- | ----- |
| iOS      | installed     |                                      |            |             |        |      |       |
| iOS      | not installed |                                      |            |             |        |      |       |
| Android  | installed     |                                      |            |             |        |      |       |
| Android  | not installed |                                      |            |             |        |      |       |

### FREENOW

| Platform | Provider app  | Opened (app/store/web/chooser/error) | Device, OS | App version | Tester | Date | Notes |
| -------- | ------------- | ------------------------------------ | ---------- | ----------- | ------ | ---- | ----- |
| iOS      | installed     |                                      |            |             |        |      |       |
| iOS      | not installed |                                      |            |             |        |      |       |
| Android  | installed     |                                      |            |             |        |      |       |
| Android  | not installed |                                      |            |             |        |      |       |

## Conclusions (fill after testing)

- Is `client_id` required for the Uber link? (yes / no / only for pre-fill):
- Does the Uber link open the app when installed on iOS and Android?:
- Does the store fallback work when the app is missing?:
- Decision or follow-up issues:

## Constraints

Test only the documented links above. Do not try undocumented, internal or reverse-engineered endpoints, and do not enter ride-platform credentials into Fahr24 or paste them into this file.
