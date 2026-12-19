# München taxi tariff (F24-204)

Status: DRAFT, needs review by both founders before merge. Data file:
[`apps/api/prisma/tariffs/muenchen.ts`](../../../apps/api/prisma/tariffs/muenchen.ts).
Golden cases: [`muenchen.test.ts`](../../../apps/api/prisma/tariffs/muenchen.test.ts).

## Source

- Ordinance: "Verordnung der Landeshauptstadt München über Beförderungsentgelte und
  Beförderungsbedingungen für den Verkehr mit Taxen (Taxitarifordnung)" vom 5. Februar 2021
  (Stadtratsbeschluss 27.01.2021, MüABl. 19.02.2021 S. 98); amended 18.05.2022 (S. 285),
  10.08.2023 (S. 495), 07.03.2024 (S. 220), 19.05.2026 (MüABl. S. 480).
- Issuing authority: Landeshauptstadt München (official city law portal, Vorschrift 410).
- Overview and version list: https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410.html
  (retrieved 2026-12-18T16:07:55Z). It lists: "gültig seit 01.07.2026", "gültig von 01.04.2024 bis
  01.07.2026", "gültig von 01.09.2023 bis 01.04.2024", and older versions.
- Text of the version in force: https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410/version8/0.html
  (retrieved 2026-12-18T16:07:55Z).
- Text of the prior version: https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410/version7/0.html
  (retrieved 2026-12-18T16:08:08Z).
- Not separately retrieved: the Amtsblatt issue (MüABl. 19.05.2026 S. 480). The effective date
  2026-07-01 comes from the city portal's version list ("gültig seit 01.07.2026").
- Official works are public domain (§ 5 UrhG); the clauses below are quoted verbatim from the
  portal's HTML, with markup and line wrapping removed (the portal text is Windows-1252; umlauts
  restored). The "Mindestfahrpreis" row of the portal table lists prices in the order of the
  amounts shown below the clause text.

## Versions modeled

| id                    | validFrom  | validUntil | source                            |
| --------------------- | ---------- | ---------- | --------------------------------- |
| `muenchen-2025-01-01` | 2025-01-01 | 2026-06-30 | version7 ("ab 01.01.2025" values) |
| `muenchen-2026-07-01` | 2026-07-01 | open       | version8                          |

The portal's version 7 covers 2024-04-01 to 2026-07-01 but carries two value sets inside one text:
"bis 31.12.2024" and "ab 01.01.2025". Only the "ab 01.01.2025" set is modeled as the prior
version; the 2024 set (minimum fare 5.70, 0.20 per 80 m flat, waiting 38.00/h, other airport
fares) is not modeled because nothing in the product needs quotes for dates before 2025.
validUntil is 2026-06-30 (the portal says the version is valid until 01.07.2026, the day the new
version takes effect).

## Over-7-km rate, resolved from official text

Version 7 ("ab 01.01.2025"): one rate for the whole trip, 0.20 EUR per 74.07 m (2.70 EUR/km),
no 7 km step. Version 8 (since 2026-07-01): up to and including 7 km 0.20 EUR per 74.07 m
(2.70 EUR/km), over 7 km 0.20 EUR per 80.00 m (2.50 EUR/km). So the 80.00 m rate over 7 km is
NEW with 2026-07-01 (it is a fare reduction for long trips); the secondary hint did not say which.
Interpretation (flagged for founder review): the ordinance does not say in so many words that the
2.50 rate applies only to the distance beyond 7 km. Read with the taximeter switching speeds
(14.44 km/h vs 15.6 km/h) we model it as marginal tiers, which is how a meter counts.

## Verbatim clauses: version in force since 2026-07-01 (version8)

### § 2 Abs. 1 Beförderungsentgelte

```text
§ 2 Beförderungsentgelte
(1) Der Beförderungspreis setzt sich unabhängig
von der Zahl der zu befördernden Personen aus dem Grundpreis zuzüglich
mindestens einer Schalteinheit des Kilometer- bzw. des Wartezeitpreises und den
Zuschlägen zusammen.
a)
Der
Mindestfahrpreis
(Grundpreis + 1. Schalteinheit) beträgt
5,90 Euro
b)
Der
Kilometerpreis wird nach Schalteinheiten von je 0,20 Euro angezeigt.
c)
Der Kilometerpreis (Tarifstufe 1) beträgt
bis einschließlich 7 km 0,20 Euro pro 74,07 m,
Umschaltgeschwindigkeit von 14,44 km/h
über 7 km 0,20 Euro pro 80,00 m
Umschaltgeschwindigkeit von 15,6 km/h
2,70 Euro
2,50 Euro
d)
Der Wartezeitpreis (Tarifstufe 2) – kunden- und
verkehrsbedingt –
beträgt je Stunde (0,20 Euro pro 18,46 s)
39,00 Euro
```

### § 2 Abs. 3 Streckenfestpreise

```text
(3) 1Für folgende Fahrten gelten abweichend von den Absätzen 1 und 2
jederzeit und unabhängig von Veranstaltungen oder Messen folgende Streckenfestpreise:
1.
Flughafen München auf direktem Weg zur Zone Messe München
90,00 Euro
2.
Zone Messe München auf direktem Weg zum Flughafen München
90,00 Euro
3.
Flughafen München auf direktem Weg zur Zone Hauptbahnhof
96,00 Euro
4.
Zone Hauptbahnhof auf direktem Weg zum Flughafen München
96,00 Euro
5.
Zone Messe München auf direktem Weg zur Zone Hauptbahnhof
41,00 Euro
6.
Zone Hauptbahnhof auf direktem Weg zur Zone Messe München
41,00 Euro
2Die Zuschlagsregelungen
des § 3 sind anzuwenden.3Bestimmt der Fahrgast einen anderen Weg zum
Fahrziel, berechnet sich das Beförderungsentgelt nach den Absätzen 1 und 2.
```

### § 3 Zuschläge

```text
§ 3 Zuschläge
(1)
Gepäck
Hand- und Reisegepäck, das kein sperriges Gepäck im Sinne des
Abs. 3 darstellt
(insbesondere Rollstühle, Kinderwagen, Gehhilfen)
frei
(2) Fahrräder
Fahrräder
unabhängig von der Anzahl der Fahrräder einmalig
7,50 Euro
(3) Sperrige Gegenstände
Sperrige
Gegenstände, mit Ausnahme von Fahrrädern, Rollstühlen, Kinderwagen und
Gehhilfen.
(insbesondere
Gepäck, welches in Länge, in Höhe oder
in Breite das Maß von 120 cm überschreitet, Möbel,
Haushaltsgroßgeräte, Baumaterialien, Surfbretter und Ski)
Vor Fahrtan­tritt nach Auf­wand frei zu vereinbaren.
(4) Fahrten mit Großraumtaxis
1Fahrten mit Großraumtaxis
Personenkraftwagen, die nach ihrer Bauart und Ausstattung zur Beförderung von
mehr als 5 Personen einschließlich Fahrzeugführer oder Fahrzeugführerin
zugelassen und geeignet sind und in einem abgeteilten Lade- oder Kofferraum
wenigstens 50 kg Gepäck mitführen können.
2Abweichend von § 2 Abs. 1 beträgt der Zuschlag
ab dem 5. Fahrgast unabhängig von der Gesamtzahl der beförderten Personen,
auch bei den in § 2 Abs. 3 und § 2a genannten Festpreisen, pauschal
3Der Zuschlag findet keine Anwendung, wenn der
Zuschlag nach § 3 Abs. 2 berechnet wird.
10,00 Euro
(5) Eine Zuschlagsobergrenze ist nicht festgelegt.
```

## Verbatim clauses: prior version (version7, values "ab 01.01.2025" are the modeled ones)

### § 2 Abs. 1 Beförderungsentgelte

```text
§ 2 Beförderungsentgelte
(1) 1Der Beförderungspreis setzt sich
unabhängig von der Zahl der zu befördernden Personen aus dem Grundpreis
zuzüglich mindestens einer Schalteinheit des Kilometer- bzw. des
Wartezeitpreises und den Zuschlägen zusammen.
a)
Der
Mindestfahrpreis
(Grundpreis + 1. Schalteinheit) beträgt bis 31.12.2024
Der
Mindestfahrpreis (Grundpreis + 1. Schalteinheit) beträgt ab 01.01.2025
5,70 Euro
5,90 Euro
b)
Der
Kilometerpreis wird nach Schalteinheiten von je Euro 0,20 angezeigt.
c)
Der Kilometerpreis (Tarifstufe 1) beträgt bis 31.12.2024 0,20
Euro pro 80 m, Umschaltgeschwindigkeit 15,2 km/h
Der Kilometerpreis (Tarifstufe 1) beträgt ab 01.01.2025 0,20 Euro pro 74,07m,
Umschaltgeschwindigkeit 14,44 km/h
2,50 Euro
2,70 Euro
d)
Der Wartezeitpreis (Tarifstufe 2) - kunden- und
verkehrsbedingt - beträgt bis 31.12.2024 je Stunde (0,20 Euro pro 18,9 Sek.)
Der Wartezeitpreis (Tarifstufe 2) – kunden- und verkehrsbedingt – beträgt ab
01.01.2025 je Stunde (0,20 Euro pro 18,5 Sek.)
38,00 Euro
39,00 Euro
2Anstelle der
Beförderungsentgeltbestandteile aus § 2 kann ein Festpreis treten, soweit dies
in § 2 Abs. 3 und § 2a geregelt ist.
```

### § 2 Abs. 3 Festpreise

```text
(3) 1Für folgende Fahrten gelten abweichend von den Absätzen 1 und 2
jederzeit und unabhängig von Veranstaltungen oder Messen folgende Festpreise:
1.
Flughafen München auf direktem Weg zur Zone Messe München
bis 31.12.2024
Flughafen München auf direktem Weg zur Zone Messe München ab 01.01.2025
90,00 Euro
94,00 Euro
2.
Zone Messe München auf direktem Weg zum Flughafen München
bis 31.12.2024
Zone Messe München auf direktem Weg zum Flughafen München ab 01.01.2025
90,00 Euro
94,00 Euro
3.
Flughafen München auf direktem Weg zur Zone Hauptbahnhof
bis 31.12.2024
Flughafen München auf direktem Weg zur Zone Hauptbahnhof ab 01.01.2025
101,00 Euro
106,00 Euro
4.
Zone Hauptbahnhof auf direktem Weg zum Flughafen München
bis 31.12.2024
Zone Hauptbahnhof auf direktem Weg zum Flughafen München ab 01.01.2025
101,00 Euro
106,00 Euro
5.
Zone Messe München auf direktem Weg zur Zone Hauptbahnhof
bis 31.12.2024
Zone Messe München auf direktem Weg zur Zone Hauptbahnhof ab 01.01.2025
41,00 Euro
43,00 Euro
6.
Zone Hauptbahnhof auf direktem Weg zur Zone Messe München bis
31.12.2024
Zone Hauptbahnhof auf direktem Weg zur Zone Messe München ab 01.01.2025
41,00 Euro
43,00 Euro
2Die Zuschlagsregelungen des § 3 sind anzuwenden.3Bestimmt der
Fahrgast einen anderen Weg zum Fahrziel, berechnet sich das Beförderungsentgelt
nach den Absätzen 1 und 2.
```

### § 3 Zuschläge

```text
§ 3 Zuschläge
(1)
Gepäck
Hand- und Reisegepäck, das kein sperriges Gepäck im Sinne des
Abs. 3 darstellt
(insbesondere Rollstühle, Kinderwagen, Gehhilfen)
frei
(2) Fahrräder
Fahrräder
unabhängig von der Anzahl der Fahrräder einmalig
7,50 Euro
(3) Sperrige Gegenstände
Sperrige
Gegenstände, mit Ausnahme von Fahrrädern, Rollstühlen, Kinderwagen und
Gehhilfen.
(insbesondere
Gepäck, welches in Länge, in Höhe oder
in Breite das Maß von 120 cm überschreitet, Möbel, Haushaltsgroßgeräte,
Baumaterialien, Surfbretter und Ski)
Vor Fahrtan­tritt nach Auf­wand frei zu vereinbaren.
(4) Fahrten mit Großraumtaxis
1Fahrten mit Großraumtaxis
Personenkraftwagen, die nach ihrer Bauart und Ausstattung zur Beförderung von
mehr als 5 Personen einschließlich Fahrzeugführer oder Fahrzeugführerin
zugelassen und geeignet sind und in einem abgeteilten Lade- oder Kofferraum
wenigstens 50 kg Gepäck mitführen können.
2Abweichend von § 2 Abs. 1 beträgt der Zuschlag
ab dem 5. Fahrgast unabhängig von der Gesamtzahl der beförderten Personen,
auch bei den in § 2 Abs. 3 genannten Festpreisen, pauschal
3Der Zuschlag findet keine Anwendung, wenn der
Zuschlag nach § 3 Abs. 2 berechnet wird.
10,00 Euro
(5) Eine Zuschlagsobergrenze ist nicht festgelegt.
```

## Mapping: clause to field to value

Unit conversion: `centsPerKm = round(20 * 1000 / N)` for "0,20 Euro pro N m". The ordinance also
prints the per-km price (2,70 / 2,50 Euro), which matches the conversion.

| Clause                                                                                  | Field                                                        | Value | Arithmetic                                                                |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----- | ------------------------------------------------------------------------- |
| § 2 (1) a Mindestfahrpreis (Grundpreis + 1. Schalteinheit) 5,90 Euro (both versions)    | `minimumFareCents`                                           | 590   | 5.90 EUR                                                                  |
| § 2 (1) a, b: Mindestfahrpreis includes the first Schalteinheit of 0,20 Euro            | `baseFareCents`                                              | 570   | 590 - 20 (Grundpreis is not printed; derived)                             |
| § 2 (1) c Tarifstufe 1, up to and including 7 km, 0,20 Euro pro 74,07 m (both versions) | tier `uptoMeters: 7000` (v8) / single tier (v7) `centsPerKm` | 270   | 20 * 1000 / 74.07 = 270.01 -> 270 (printed: 2,70 Euro/km)                 |
| § 2 (1) c over 7 km, 0,20 Euro pro 80,00 m (v8 only)                                    | tier `uptoMeters: null` `centsPerKm`                         | 250   | 20 * 1000 / 80 = 250.00 (printed: 2,50 Euro/km)                           |
| § 2 (1) d Wartezeitpreis (Tarifstufe 2) je Stunde (0,20 Euro pro 18,46 s)               | `waitingCentsPerHour`                                        | 3900  | 39.00 EUR; check 20 * 3600 / 18.46 = 3900.3                               |
| § 3 (2) Fahrräder einmalig 7,50 Euro                                                    | surcharge `BICYCLE`, `manual`                                | 750   | 7.50 EUR                                                                  |
| § 3 (4) Großraumtaxi, ab dem 5. Fahrgast pauschal 10,00 Euro                            | surcharge `LARGE_TAXI`, `manual`                             | 1000  | 10.00 EUR; not applied together with the bicycle surcharge (§ 3 (4) S. 3) |
| judgment call                                                                           | `rangeAssumptions.distanceUncertaintyBps`                    | 1000  | +10 % route distance for the MAX bound (same in both cities)              |
| judgment call                                                                           | `rangeAssumptions.maxWaitingShareBps`                        | 2500  | MAX bound pays waiting for 25 % of route duration (same in both cities)   |

Rounding: 74.07 m gives 270.01 ct/km, rounded to 270 (error 0.01 ct per km, below one cent for any
trip under 100 km). 80.00 m is exact. The taximeter counts discrete 0,20 Euro units while the
calculator is continuous with `base = 570`; for the same distance the meter shows
`590 + 20 * completedUnits`, which exceeds the calculator's MIN by at most one unit (20 ct). The
golden tests assert exactly that bound (0 <= meter - MIN <= 20).

## Not modeled (flagged)

| Item                                                                                                                                        | Clause                    | Handling                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fixed fares Flughafen <-> Zone Messe 90,00; Flughafen <-> Zone Hauptbahnhof 96,00 (v7: 106,00); Zone Messe <-> Zone Hauptbahnhof 41,00 Euro | § 2 (3)                   | Flagged exclusion. The ordinance defines route fixed prices, not an airport surcharge, so no `airport` surcharge exists. The per-km estimate is NOT the price for these trips; a future change (needs an ADR, next free number 0011, founder decision) is required to quote them. The zones are defined in § 2 (4) and Anlagen 4 and 5 (maps), not reproduced. |
| Airport as a tariff-zone I area                                                                                                             | § 1 (3)                   | Airport grounds belong to Tarifzone I; no airport surcharge applies for other trips.                                                                                                                                                                                                                                                                           |
| Tarifzone II rules (Anfahrt, Rückfahrt Tarifstufe 2)                                                                                        | § 2 (2)                   | Not modeled: outside the München city limits and airport. The calculator treats the whole route at Tarifstufe 1. Trips ending in Zone II may differ.                                                                                                                                                                                                           |
| Waiting time rate vs moving                                                                                                                 | § 2 (1) d                 | Modeled only as the MAX-bound assumption; the meter's switch speed (Umschaltgeschwindigkeit) is not modeled.                                                                                                                                                                                                                                                   |
| Tarifkorridor, Festpreis on pre-booking (+30 % / -10 % in v8, +20 % / -5 % in v7)                                                           | § 2a                      | Not modeled: an agreed price on pre-booked trips can deviate from the meter fare.                                                                                                                                                                                                                                                                              |
| Sperrige Gegenstände, freely agreed                                                                                                         | § 3 (3)                   | Not modeled: no fixed amount.                                                                                                                                                                                                                                                                                                                                  |
| Luggage, wheelchairs, strollers                                                                                                             | § 3 (1)                   | Free; nothing to model.                                                                                                                                                                                                                                                                                                                                        |
| Trips beyond the Pflichtfahrgebiet                                                                                                          | § 5 (2)                   | Price freely agreed; not modeled.                                                                                                                                                                                                                                                                                                                              |
| Meter failure fallback (0,65 Euro/min waiting)                                                                                              | § 6 (3)                   | Not modeled.                                                                                                                                                                                                                                                                                                                                                   |
| Bicycle and Großraumtaxi surcharges                                                                                                         | § 3 (2), (4)              | Modeled as `manual` surcharges, applied only when the request says so.                                                                                                                                                                                                                                                                                         |
| Prior sub-period 2024-04-01 to 2024-12-31                                                                                                   | version7 "bis 31.12.2024" | Not modeled (see above).                                                                                                                                                                                                                                                                                                                                       |

## Seeding

The seed (`apps/api/prisma/tariffs/seed-official.ts`) is insert-only except for closing an open version when its successor is added (ADR-0008 decision 1). A tariff change adds a new version and sets `validUntil` (the day before the successor's `validFrom`) on the previous one in the data file. Any other difference between a stored version and the data makes the seed fail.
