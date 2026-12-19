# App store listings draft (de, en)

> **DRAFT for the founders.** Refs #53 (F24-406). Nothing here is submitted. Every sentence maps to code in the claims checklist (section 5). Sentences that depend on open PRs are marked and must be removed if those PRs are not merged at submission time.
> Facts as of 2026-12-19, `origin/main` 155b658. Open PRs: #114 (Uber link), #107 (München tariff), #108 (Berlin tariff), #116 (route card, copy addresses).

## 1. Rules applied

- No claim of live Uber, Bolt or FREENOW prices, wait times or availability. No partnership or API permission exists (CLAUDE.md, ADR-0007, spec 3.2).
- Taxi prices only as an estimated range from official tariffs, and only for Berlin and München (ADR-0006, ADR-0008).
- Third-party names appear only nominatively in the description body and in the not-affiliated line. They do not appear in the app name, subtitle, keywords or screenshots. No logos, no "official", no "partner".
- No claim of booking, payment, "best price", "cheapest", "real-time" or "live".
- Fahr24 only shows what the code does today. Data export is API-only, so it is not advertised.

## 2. Store field limits

Limits as commonly documented by the stores (founders: re-check in App Store Connect and Play Console before submission, limits can change):

| Field             | Apple App Store                     | Google Play |
| ----------------- | ----------------------------------- | ----------- |
| App name / title  | 30                                  | 30          |
| Subtitle          | 30                                  | n/a         |
| Short description | n/a                                 | 80          |
| Promotional text  | 170                                 | n/a         |
| Keywords          | 100 (comma separated, commas count) | n/a         |
| Full description  | 4000                                | 4000        |

Character counts below were computed with the command in section 7 (Python `len`, Unicode code points). Apple and Google count code points; verify in the consoles.

## 3. Store metadata

TBD (founders): primary store category (Apple and Google), secondary category, age rating questionnaire answers (Apple) and content rating questionnaire (Google), pricing and territories, support URL, marketing URL, privacy policy URL, support e-mail, copyright line, developer name. Do not pick these in this PR.

| Item                         | Value                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| Category (Apple / Google)    | TBD (founders)                                                                           |
| Age rating (Apple / Google)  | TBD (founders)                                                                           |
| Privacy policy URL           | TBD (founders)                                                                           |
| Support URL and e-mail       | TBD (founders)                                                                           |
| Data safety / privacy labels | TBD (founders), use `docs/legal/gdpr-processing-register-draft.md` once merged (PR #121) |
| Bundle id / package          | `de.fahr24.app` (apps/mobile/app.json)                                                   |

## 4. Listing text

### 4.1 Deutsch (de-DE)

**Apple name / Play title**

<!-- field: de.name limit: 30 -->

```text
Fahr24: Taxi-Tarifrechner
```

**Apple subtitle**

<!-- field: de.subtitle limit: 30 -->

```text
Taxi-Tarif Berlin & München
```

**Play short description**

<!-- field: de.short limit: 80 -->

```text
Taxi-Preisspanne aus amtlichen Tarifen, Berlin & München. Links zu Fahrdiensten.
```

**Apple promotional text (optional)**

<!-- field: de.promo limit: 170 -->

```text
Start und Ziel eingeben, Taxi-Preisspanne aus dem amtlichen Tarif sehen, Fahrdienste mit einem Tipp öffnen.
```

**Apple keywords**

<!-- field: de.keywords limit: 100 -->

```text
Taxi,Taxitarif,Taxipreis,Fahrpreis,Preisschätzung,Berlin,München,Fahrdienst,Fahrt,Strecke,Vergleich
```

**Full description (base, paste-ready on main)**

<!-- field: de.full limit: 4000 -->

```text
Vergleichen
Fahr24 hilft dir, Taxi und Fahrdienste für deine Fahrt in Berlin und München zu vergleichen. Gib Start und Ziel ein oder nutze optional deinen Standort. Du siehst Entfernung und Fahrtdauer der Strecke.

Taxi
Für das Taxi zeigen wir eine geschätzte Preisspanne, berechnet aus dem amtlichen Taxitarif der Stadt. Bei jedem Taxi-Angebot stehen Tarifquelle und Gültigkeitsdatum. Die Schätzung ist unverbindlich: Zuschläge, Maut und Trinkgeld sind nicht enthalten, der tatsächliche Preis kann abweichen. Preisschätzungen für Taxis gibt es nur für Berlin und München.

Fahrdienste
Für Fahrdienste öffnen wir die App oder Webseite des Anbieters auf deinem Gerät. Preise und Wartezeiten siehst du dort, nicht in Fahr24.

Konto
Du kannst Fahr24 ohne Konto nutzen. Optional meldest du dich mit Apple oder Google an, um Favoriten wie Zuhause und Arbeit zu speichern. In der App kannst du dein Konto löschen.

Hinweise
Fahr24 vermittelt keine Fahrten und nimmt keine Zahlungen entgegen. Fahr24 ist nicht mit Uber, Bolt oder FREENOW verbunden und wird von ihnen weder unterstützt noch empfohlen. Alle genannten Marken gehören ihren jeweiligen Inhabern.
```

**Full description with PR-dependent additions (use only if #114 and #116 are merged and #114 flag is on)**

<!-- field: de.full_with_prs limit: 4000 -->

```text
Vergleichen
Fahr24 hilft dir, Taxi und Fahrdienste für deine Fahrt in Berlin und München zu vergleichen. Gib Start und Ziel ein oder nutze optional deinen Standort. Du siehst Entfernung und Fahrtdauer der Strecke.

Taxi
Für das Taxi zeigen wir eine geschätzte Preisspanne, berechnet aus dem amtlichen Taxitarif der Stadt. Bei jedem Taxi-Angebot stehen Tarifquelle und Gültigkeitsdatum. Die Schätzung ist unverbindlich: Zuschläge, Maut und Trinkgeld sind nicht enthalten, der tatsächliche Preis kann abweichen. Preisschätzungen für Taxis gibt es nur für Berlin und München.

Fahrdienste
Für Fahrdienste öffnen wir die App oder Webseite des Anbieters auf deinem Gerät. Preise und Wartezeiten siehst du dort, nicht in Fahr24. Bei Uber füllt Fahr24 Start und Ziel im Link vor, wenn du ihn öffnest. Start- und Zieladresse kannst du kopieren, um sie beim Anbieter einzufügen.

Konto
Du kannst Fahr24 ohne Konto nutzen. Optional meldest du dich mit Apple oder Google an, um Favoriten wie Zuhause und Arbeit zu speichern. In der App kannst du dein Konto löschen.

Hinweise
Fahr24 vermittelt keine Fahrten und nimmt keine Zahlungen entgegen. Fahr24 ist nicht mit Uber, Bolt oder FREENOW verbunden und wird von ihnen weder unterstützt noch empfohlen. Alle genannten Marken gehören ihren jeweiligen Inhabern.
```

### 4.2 English (en-US / en-GB)

**Apple name / Play title**

<!-- field: en.name limit: 30 -->

```text
Fahr24: Taxi fare estimate
```

**Apple subtitle**

<!-- field: en.subtitle limit: 30 -->

```text
Taxi tariff, Berlin & Munich
```

**Play short description**

<!-- field: en.short limit: 80 -->

```text
Estimated taxi fares from official tariffs, Berlin & Munich. Links to ride apps.
```

**Apple promotional text (optional)**

<!-- field: en.promo limit: 170 -->

```text
Enter pickup and destination, see a taxi price range from the official tariff, open ride-hailing apps with one tap.
```

**Apple keywords**

<!-- field: en.keywords limit: 100 -->

```text
taxi,taxi fare,tariff,fare estimate,price range,Berlin,Munich,ride,route,compare,cab
```

**Full description (base, paste-ready on main)**

<!-- field: en.full limit: 4000 -->

```text
Compare
Fahr24 helps you compare taxi and ride-hailing options for your trip in Berlin and Munich. Enter pickup and destination, or optionally use your current location. You see the distance and travel time of your route.

Taxi
For taxis we show an estimated price range calculated from the city's official taxi tariff. Every taxi offer shows the tariff source and the date it applies from. The estimate is not binding: surcharges, tolls and tips are not included, and the actual fare can differ. Taxi price estimates are available for Berlin and Munich only.

Ride-hailing
For ride-hailing services we open the provider's app or website on your device. You see prices and waiting times there, not in Fahr24.

Account
You can use Fahr24 without an account. Optionally sign in with Apple or Google to save favorites such as Home and Work. You can delete your account in the app.

Notes
Fahr24 does not book rides and does not take payments. Fahr24 is not affiliated with, endorsed by or sponsored by Uber, Bolt or FREENOW. All trademarks mentioned belong to their respective owners.
```

**Full description with PR-dependent additions (use only if #114 and #116 are merged and #114 flag is on)**

<!-- field: en.full_with_prs limit: 4000 -->

```text
Compare
Fahr24 helps you compare taxi and ride-hailing options for your trip in Berlin and Munich. Enter pickup and destination, or optionally use your current location. You see the distance and travel time of your route.

Taxi
For taxis we show an estimated price range calculated from the city's official taxi tariff. Every taxi offer shows the tariff source and the date it applies from. The estimate is not binding: surcharges, tolls and tips are not included, and the actual fare can differ. Taxi price estimates are available for Berlin and Munich only.

Ride-hailing
For ride-hailing services we open the provider's app or website on your device. You see prices and waiting times there, not in Fahr24. For Uber, Fahr24 pre-fills pickup and destination in the link when you open it. You can copy the pickup and destination addresses to paste them into the provider's app.

Account
You can use Fahr24 without an account. Optionally sign in with Apple or Google to save favorites such as Home and Work. You can delete your account in the app.

Notes
Fahr24 does not book rides and does not take payments. Fahr24 is not affiliated with, endorsed by or sponsored by Uber, Bolt or FREENOW. All trademarks mentioned belong to their respective owners.
```

Notes on the choices:

- The name and subtitle say "tariff" and "estimate" on purpose: the app does not show live prices. They contain no third-party brand.
- Taxi-only price claims appear only in S4 to S7 and always with "estimated" and the two cities.
- Keywords contain no competitor or brand names (store policies and trademark risk). Words already in the name are not repeated except where useful; founders may tune.
- Wording is a proposal, final copy is TBD (founders). A native-speaker review of the German text is recommended.

## 5. Claims checklist: every sentence mapped to code

Status: `main` = implemented on origin/main; `PR #n` = only true once that PR is merged (and, for #107/#108, once the tariff data is reviewed by both founders); `main + prod env` = needs production configuration.

| Id  | German sentence                                                                                                                                                      | English sentence                                                                                                                              | Evidence in code or docs                                                                                                                                                                                                 | Status          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| S1  | Fahr24 hilft dir, Taxi und Fahrdienste für deine Fahrt in Berlin und München zu vergleichen.                                                                         | Fahr24 helps you compare taxi and ride-hailing options for your trip in Berlin and Munich.                                                    | Launch cities: ADR-0006, spec 3.1. Options list: apps/mobile/app/results.tsx. Taxi option needs tariffs.                                                                                                                 | PR #107, #108   |
| S2  | Gib Start und Ziel ein oder nutze optional deinen Standort.                                                                                                          | Enter pickup and destination, or optionally use your current location.                                                                        | Autocomplete: apps/api/src/places/places.controller.ts, apps/mobile/src/places. Location: expo-location, optional, manual fallback (app.json permission text, locationController).                                       | main            |
| S3  | Du siehst Entfernung und Fahrtdauer der Strecke.                                                                                                                     | You see the distance and travel time of your route.                                                                                           | Route estimate: apps/api/src/routes/route-estimate.service.ts (distanceMeters, durationSeconds). Route card in the app: PR #116.                                                                                         | PR #116         |
| S4  | Für das Taxi zeigen wir eine geschätzte Preisspanne, berechnet aus dem amtlichen Taxitarif der Stadt.                                                                | For taxis we show an estimated price range calculated from the city's official taxi tariff.                                                   | apps/api/src/taxi/taxi-tariff.provider.ts (source TAXI_TARIFF, RANGE); ADR-0008. No tariff data on main yet: Berlin #108, Munich #107. Founders must review tariffs (CLAUDE.md).                                         | PR #107, #108   |
| S5  | Bei jedem Taxi-Angebot stehen Tarifquelle und Gültigkeitsdatum.                                                                                                      | Every taxi offer shows the tariff source and the date it applies from.                                                                        | apps/mobile/src/i18n/messages.ts detail.tariffTitle, sourceLink, validFrom; taxi-tariff.provider.ts:60-67 (sourceUrl).                                                                                                   | PR #107, #108   |
| S6  | Die Schätzung ist unverbindlich: Zuschläge, Maut und Trinkgeld sind nicht enthalten, der tatsächliche Preis kann abweichen.                                          | The estimate is not binding: surcharges, tolls and tips are not included, and the actual fare can differ.                                     | messages.ts detail.excluded (surcharges, tolls and fees, tip); distanceUncertaintyBps in schema.prisma:32.                                                                                                               | main            |
| S7  | Preisschätzungen für Taxis gibt es nur für Berlin und München.                                                                                                       | Taxi price estimates are available for Berlin and Munich only.                                                                                | taxi-tariff.provider.ts:31-32 returns no option outside a supported city; ADR-0006.                                                                                                                                      | PR #107, #108   |
| S8  | Für Fahrdienste öffnen wir die App oder Webseite des Anbieters auf deinem Gerät. Preise und Wartezeiten siehst du dort, nicht in Fahr24.                             | For ride-hailing services we open the provider's app or website on your device. You see prices and waiting times there, not in Fahr24.        | APP_LAUNCH provider (packages/provider-sdk/src/app-launch-provider.ts, app-launch-links.ts): no price, no ETA; messages.ts detail.noFareExplanation. Fallback to web or store: PR #116.                                  | PR #116         |
| S9  | Du kannst Fahr24 ohne Konto nutzen.                                                                                                                                  | You can use Fahr24 without an account.                                                                                                        | Guest by default (ADR-0009); messages.ts: comparison works without sign-in.                                                                                                                                              | main            |
| S10 | Optional meldest du dich mit Apple oder Google an, um Favoriten wie Zuhause und Arbeit zu speichern.                                                                 | Optionally sign in with Apple or Google to save favorites such as Home and Work.                                                              | apps/api/src/auth/auth.controller.ts:23-35; apps/api/src/favorites; apps/mobile/app/sign-in.tsx, favorites.tsx. Needs production env (APPLE_CLIENT_IDS, GOOGLE_CLIENT_IDS, AUTH_JWT_SECRET) or sign-in answers 503.      | main + prod env |
| S11 | In der App kannst du dein Konto löschen.                                                                                                                             | You can delete your account in the app.                                                                                                       | apps/mobile/app/account.tsx:28 (deleteAccount); DELETE /v1/me (apps/api/src/gdpr/gdpr.controller.ts:28-32). Data export exists as API only (GET /v1/me/export); no export button found in the app, so it is NOT claimed. | main            |
| S12 | Fahr24 vermittelt keine Fahrten und nimmt keine Zahlungen entgegen.                                                                                                  | Fahr24 does not book rides and does not take payments.                                                                                        | Spec 3.2 (no booking or payment); no payment model in apps/api/prisma/schema.prisma.                                                                                                                                     | main            |
| S13 | Fahr24 ist nicht mit Uber, Bolt oder FREENOW verbunden und wird von ihnen weder unterstützt noch empfohlen. Alle genannten Marken gehören ihren jeweiligen Inhabern. | Fahr24 is not affiliated with, endorsed by or sponsored by Uber, Bolt or FREENOW. All trademarks mentioned belong to their respective owners. | No partnership exists (CLAUDE.md, ADR-0007). Names used nominatively only, no logos.                                                                                                                                     | main            |
| K1  | Bei Uber füllt Fahr24 Start und Ziel im Link vor, wenn du ihn öffnest.                                                                                               | For Uber, Fahr24 pre-fills pickup and destination in the link when you open it.                                                               | UberDeepLinkProvider behind FAHR24_ENABLE_UBER_DEEPLINK (default false), PR #114. Include only if #114 is merged AND the flag is on in the released API. Not for Bolt or FREENOW (no pre-fill).                          | PR #114         |
| K2  | Start- und Zieladresse kannst du kopieren, um sie beim Anbieter einzufügen.                                                                                          | You can copy the pickup and destination addresses to paste them into the provider's app.                                                      | expo-clipboard copy action, PR #116 (tripClipboardText). Include only if #116 is merged.                                                                                                                                 | PR #116         |

Short descriptions, subtitles and promotional text reuse the same claims: "estimated price range from official tariffs" = S4 and S7, "links to ride-hailing apps" = S8, "open with one tap" = S8 (fallback by #116).

### 5.1 Things the listing must NOT say (checked against the code)

| Do not claim                                                                 | Why                                                                                                                 |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Live or real-time prices, wait times or availability for Uber, Bolt, FREENOW | No partnership; their options carry no price and `pickupEtaMinutes` is null (taxi-tariff.provider.ts:58; spec 3.2). |
| Book, order or pay a ride in Fahr24                                          | Out of scope (spec 3.2).                                                                                            |
| Cheapest, best price, guaranteed price                                       | Taxi value is a range with exclusions (S6); no price at all for ride-hailing.                                       |
| Pre-filled trip in Bolt or FREENOW                                           | APP_LAUNCH opens the app or store page only (tasks.csv F24-106).                                                    |
| Taxi prices outside Berlin and München                                       | No tariff elsewhere (ADR-0006).                                                                                     |
| Connected accounts / link your Uber, Bolt or FREENOW account                 | Connection manager is a skeleton, mock only, real providers disabled (schema.prisma:167-168).                       |
| Data export in the app                                                       | API exists, app has no export button yet (see S11).                                                                 |
| Official tariff "approved by" a city, "official app of..."                   | Fahr24 only cites the official tariff source; it has no endorsement.                                                |
| Anything about the DEMO provider                                             | Dev-only, never in production (ADR-0005).                                                                           |

### 5.2 Existing in-app wording to fix before submission (found while checking)

- `apps/mobile/src/i18n/messages.ts` home intro (de) says "Vergleiche Preise und Wartezeiten für Berlin und München." and (en) says "Compare prices and pickup times for Berlin and Munich." The app shows no pickup times or wait times (`pickupEtaMinutes: null`, taxi-tariff.provider.ts:58) and shows no price for ride-hailing options. This conflicts with the "honest claims" rule. Suggest changing the app text to match S1 and S4 (separate PR, not in this docs PR).
- The tagline "Taxi und Mitfahrdienste vergleichen" / "Compare taxi and ride-hailing options" is acceptable only if "compare" is understood as listing options; keep price claims limited to taxi.

## 6. Screenshots to capture

No images are included. Capture on current iPhone and Android phone sizes required by the stores (TBD founders: exact device sizes and count). Use only data from the real app. No third-party logos or brand screens. Never capture the DEMO banner or demo data. Use neutral addresses (public landmarks), never real personal addresses or accounts.

| #   | Screen (route file)                                 | Show                                                                                                         | Depends on                                        |
| --- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| 1   | Home (`apps/mobile/app/index.tsx`)                  | Welcome, entry to compare trips (after the intro text fix in 5.2)                                            | main                                              |
| 2   | Search (`search.tsx`)                               | Pickup and destination with autocomplete suggestions, optional location                                      | main                                              |
| 3   | Results (`results.tsx`)                             | Route card (distance, duration) and option cards: taxi range with source, ride-hailing options without price | #116 for route card; #107/#108 for the taxi range |
| 4   | Offer detail, taxi (`offer.tsx`)                    | Estimate breakdown, included and excluded items, tariff source link, valid-from date                         | #107, #108                                        |
| 5   | Offer detail, ride-hailing (`offer.tsx`)            | Plain explanation that the price is shown in the provider app, "open at provider" button                     | main (fallback: #116)                             |
| 6   | Favorites (`favorites.tsx`)                         | Home and Work saved (test account, fake addresses)                                                           | main + prod env                                   |
| 7   | Account (`account.tsx`) and sign-in (`sign-in.tsx`) | Guest default, Apple and Google sign-in, delete account                                                      | main + prod env                                   |
| 8   | Settings (`settings.tsx`)                           | Language switch de/en                                                                                        | main                                              |

Do not screenshot Connected accounts (`connections.tsx`): it is a mock-only skeleton. Capture each screen in German and in English. Android and iOS caption text is TBD (founders).

## 7. Verify (character counts)

Run from the repo root of this branch. The command parses every `field:` marker in this file and counts the fenced text.

````bash
python3 - <<'PY'
import re
t=open('docs/store/listing-draft.md',encoding='utf-8').read()
for m in re.finditer(r'<!-- field: (\S+) limit: (\d+) -->\n\n```text\n(.*?)\n```',t,re.S):
    n=len(m.group(3)); l=int(m.group(2))
    print(f'{m.group(1):22} {n:5}/{l:<5} {"OK" if n<=l else "OVER"}')
PY
````

Result at the time of writing is in the PR description. Re-run after every edit.

## 8. Open for the founders (TBD)

1. Store category, secondary category, age and content ratings.
2. Developer name, support and marketing URLs, privacy policy URL, support e-mail.
3. Final wording (native-speaker review), localisation beyond de and en (none planned; Arabic UI is out of scope).
4. Screenshot device sizes, caption text, whether to add a preview video.
5. Decide whether K1 (Uber pre-fill) and K2 (copy addresses) ship in the first release, based on #114 and #116.
6. Confirm both tariffs reviewed by both founders (#107, #108) before the taxi claims go live.
7. Fix the home intro wording in the app (5.2).
8. Legal check of the not-affiliated line and the nominative use of Uber, Bolt and FREENOW names (lawyer).
