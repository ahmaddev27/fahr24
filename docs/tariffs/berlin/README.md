# Berlin taxi tariff (F24-203)

Status: DRAFT, needs review by both founders before merge. Data file: `apps/api/prisma/tariffs/berlin.ts`. Tests: `apps/api/prisma/tariffs/berlin.test.ts`.

## Ordinance and version in force

- Title: Verordnung über Beförderungsentgelte im Taxenverkehr vom 6. Dezember 2005 (GVBl. S. 763), short form TaxBefEntgV BE ("Taxentarifverordnung").
- Issuing authority: Senat von Berlin (Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt), on the basis of § 51 Abs. 1 PBefG.
- Tariff values in force on 2026-12-18: set by the **Zwölfte Verordnung zur Änderung der Verordnung über Beförderungsentgelte im Taxenverkehr vom 10. November 2022** (GVBl. S. 606), Art. 2: "Diese Verordnung tritt am 20. Dezember 2022 in Kraft." So `validFrom = 2022-12-20`, `validUntil = null`.
- Later amendment: the Dreizehnte Verordnung vom 28. Mai 2024 (GVBl. Nr. 18 vom 1. Juni 2024, S. 140) introduces Festpreise/Tarifkorridor (§ 3a) and the terms Festentgelt/Festpreis. It changes no tariff number (checked against its full text).
- No amendment after 2024 was found. The claim in the research doc of a "Tarifstufe 2 valid since 2026-07-01" is not supported by any official text; the secondary sources checked (taxi-berlin.de download list, comparison sites updated up to 2026-09/10) still show the 2022-12-20 tariff. Not provable from an official register, see "Open points".

### Official sources and retrieval

All retrieved 2026-12-18 between 16:08Z and 16:11Z with curl and a generic browser user agent.

| Document                                                                                              | URL                                                                                                               | SHA-256 of retrieved PDF                                           |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| GVBl. Berlin Nr. 52, 22.11.2022, S. 605-608 (Zwölfte Verordnung, S. 606)                              | https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/2022/ausgabe-nr-52-vom-22-11-2022-s-605-608.pdf | `642511fa88145c61f8c52bed7147856f2a3cffa6a1e393b8975043451723aee0` |
| GVBl. Berlin Nr. 18, 1.6.2024, S. 137-144 (Dreizehnte Verordnung, S. 140)                             | https://www.berlin.de/sen/justiz/service/gesetze-und-verordnungen/2024/ausgabe-nr-18-vom-162024-s-137-144.pdf     | `14cc769c435c0ec8cd7e32fec56169793ad49ff65645237ab1b585ae445b3c87` |
| Senat Vorlage zur Kenntnisnahme (Dreizehnte Verordnung, with Gegenüberstellung of current §§ 4, 6, 9) | https://www.parlament-berlin.de/ados/19/IIIPlen/vorgang/verordnungen/vo19-198.pdf                                 | `14f95aec053b1ef44c78a6eb2acc945e62d8550aff4ace40ab81f969e3a8531c` |
| Senat Vorlage zur Kenntnisnahme (Elfte Verordnung, 3.5.2022)                                          | https://www.parlament-berlin.de/ados/19/IIIPlen/vorgang/verordnungen/vo19-077.pdf                                 | `e0eee0d85709940ed529e245fdf0eb8387cff88e0b8ef4181e85206483a4ab1d` |
| Senat Vorlage zur Kenntnisnahme (Zehnte Verordnung, 2019)                                             | https://www.parlament-berlin.de/ados/18/IIIPlen/vorgang/verordnungen/vo18-172.pdf                                 | `d26a97f8f8cda188712ede4bf1faaade4bcc2771ec585f7761953dafc604ecaf` |

The consolidated text on https://gesetze.berlin.de/ (permalink `https://gesetze.berlin.de/perma?a=TaxBefEntgV_BE`) could not be read: it is a JavaScript application whose REST API returns HTTP 500 without a browser session. The text below is therefore assembled from the official amendment texts (GVBl. and Senate submissions). The PDF text was extracted with a throwaway script (no PDF tools on this host); quotes are normalised only for line-break hyphenation. Official works are public domain (§ 5 UrhG).

## Verbatim clauses relied on

**§ 2 Abs. 1 (Elfte Verordnung, Senat-Vorlage vo19-077)** Tarifstufen:

> Es gelten folgende Tarifstufen: Tarifstufe 1: Kurzstreckenpauschaltarif, Tarifstufe 2: Tarif für sonstige Fahrten, Tarifstufe 3: Flughafentarif. Der Flughafentarif gilt für Fahrten, die am Flughafen Berlin Brandenburg beginnen.

**§ 1 Abs. 2 (Elfte Verordnung, vo19-077)** Geltungsbereich: Fahrten innerhalb Berlins, aus Berlin zum Flughafen Berlin Brandenburg, und vom BER nach Berlin, in den Landkreis Dahme-Spreewald und bestimmte Brandenburger Gemeinden.

**§ 4 Abs. 1 (current text, Gegenüberstellung in vo19-198):**

> Der Grundpreis in den Tarifstufen 2 und 3 beträgt 4,30 Euro. Er enthält bereits 0,20 Euro für die erste Teilstrecke der Tarifstufen 2 und 3.

(§ 4 Abs. 1 Satz 1: "3,90 Euro" replaced by "4,30 Euro" by Art. 1 Nr. 1 a) of the Zwölfte Verordnung.) The Vorlage vo19-198 (§ 4 Abs. 1 Gegenüberstellung, "Grundpreis (Mindestfahrpreis)") quotes the structure of the fare (§ 3 Abs. 1 as printed there: "Das Beförderungsentgelt setzt sich mit Ausnahme des Kurzstreckenpauschaltarifs aus dem Grundpreis (Mindestfahrpreis), dem Preis für die gefahrene Wegstrecke (Kilometerpreis) und den Zuschlägen zusammen.").

**§ 4 Abs. 3 (Zwölfte Verordnung, GVBl. 2022 S. 606, Art. 1 Nr. 1 b):**

> Absatz 3 wird wie folgt gefasst: „(3) Der Kilometerpreis beträgt a) in der Tarifstufe 2 bei einer gefahrenen Wegstrecke von 0 bis 3 km 2,80 Euro je km, von 3 bis 7 km 2,60 Euro je km, ab 7 km 2,10 Euro je km, b) in der Tarifstufe 3 bei einer gefahrenen Wegstrecke von 0 bis 5 km 2,60 Euro je km, ab 5 km 2,00 Euro je km. Jede angefangene Teilstrecke ist mit 0,20 Euro zu berechnen." c) Absatz 4 wird aufgehoben.

**§ 5 Abs. 1 (amendments only; the unamended Satz 1 wording could not be retrieved).** Elfte Verordnung (vo19-077), Art. 1 Nr. 4 a) aa):

> In Satz 1 werden nach dem Wort „ist" die Wörter „in der Tarifstufe 2" und nach dem Wort „Stunde" die Wörter „und in der Tarifstufe 3 ein Entgelt von 30,00 Euro je Stunde" eingefügt.

Zwölfte Verordnung (GVBl. 2022 S. 606), Art. 1 Nr. 2 a):

> Absatz 1 wird wie folgt geändert: aa) In Satz 1 werden die Angabe „33,00 Euro" durch die Angabe „39,00 Euro" und die Angabe „30,00 Euro" durch die Angabe „36,00 Euro" ersetzt. bb) Satz 3 wird aufgehoben.

Reading: the Wartezeit is charged at 33,00 EUR/h in Tarifstufe 2 (since 2019, Zehnte Verordnung: "In Satz 1 wird die Angabe „30,00 Euro" durch die Angabe „33,00 Euro" ersetzt") and since 2022-12-20 at 39,00 EUR/h; Tarifstufe 3 (airport) 36,00 EUR/h.

**§ 5 Abs. 2 Satz 1 (Zehnte Verordnung, vo18-172, with the amounts changed later):**

> Es sind folgende Zuschläge zu berechnen: a) ab der fünften bis zur achten Person, wobei jeweils zwei Kinder unter zehn Jahren nur als eine Person zählen, sowie für die Mitnahme von Gegenständen, für deren Unterbringung ein Großraumtaxi erforderlich ist, pauschal 5,00 Euro, b) bei Zahlung unter Inanspruchnahme des Gutschein- oder Rechnungssystems der Taxizentralen 1,50 Euro, c) [Flughafen Tegel, replaced by the Elfte Verordnung:] bei Aufnahme von Fahrgästen am Flughafen Berlin Brandenburg durch Taxen, die die kostenpflichtige Taxeninfrastruktur mit Aufruf zur Ladung am Flughafen benutzen 1,50 Euro.

Zwölfte Verordnung, Art. 1 Nr. 2 b): „aa) In Satz 1 Buchstabe a wird die Angabe „5,00 Euro" durch die Angabe „6,00 Euro" ersetzt. bb) Satz 2 wird aufgehoben."

**§ 5 Abs. 3 (Zehnte Verordnung):** „Von Fahrgästen als Hilfsmittel benötigte Rollstühle und Kinderwagen sind in Taxen einschließlich Großraumtaxen kostenlos zu befördern, soweit es die Bauart der Fahrzeuge zulässt. Die Mitnahme von Kofferraumgepäck, Hunden und anderen Kleintieren in Taxen ist ebenfalls kostenlos; Absatz 2 Buchstabe a bleibt unberührt."

**§ 2 Abs. 3 Satz 2 / § 3a (Dreizehnte Verordnung, GVBl. 2024 S. 140):** Festpreis and Tarifkorridor, see "Not modeled".

**Art. 2 (Zwölfte Verordnung):** „Diese Verordnung tritt am 20. Dezember 2022 in Kraft."

## Mapping: clause to field to value

| Clause                                                          | Field                   | Value                                                    | Arithmetic                                |
| --------------------------------------------------------------- | ----------------------- | -------------------------------------------------------- | ----------------------------------------- |
| § 4 Abs. 1 Satz 1: 4,30 Euro                                    | `baseFareCents`         | 430                                                      | 4,30 EUR x 100                            |
| § 4 Abs. 1 / § 3 Abs. 1: "Grundpreis (Mindestfahrpreis)"        | `minimumFareCents`      | 430                                                      | the Grundpreis is the minimum fare        |
| § 4 Abs. 3 a): 0 bis 3 km 2,80 Euro je km                       | `distanceTiers[0]`      | `uptoMeters 3000`, `centsPerKm 280`                      | 3 km x 1000; 2,80 x 100                   |
| § 4 Abs. 3 a): von 3 bis 7 km 2,60 Euro je km                   | `distanceTiers[1]`      | `uptoMeters 7000`, `centsPerKm 260`                      | 7 km x 1000; 2,60 x 100                   |
| § 4 Abs. 3 a): ab 7 km 2,10 Euro je km                          | `distanceTiers[2]`      | `uptoMeters null`, `centsPerKm 210`                      | 2,10 x 100                                |
| § 5 Abs. 1 Satz 1 (33,00 -> 39,00 Euro je Stunde, Tarifstufe 2) | `waitingCentsPerHour`   | 3900                                                     | 39,00 x 100                               |
| § 5 Abs. 2 Satz 1 a) (5,00 -> 6,00 Euro pauschal)               | `surcharges[GROSSRAUM]` | 600, `manual`                                            | 6,00 x 100; needs passenger count/luggage |
| Zwölfte Verordnung Art. 2                                       | `validFrom`             | 2022-12-20                                               |                                           |
| not in the ordinance (judgment call)                            | `rangeAssumptions`      | `distanceUncertaintyBps 1000`, `maxWaitingShareBps 2500` | same as München, see below                |

How the formula relates to the ordinance: § 3a Abs. 5 (Dreizehnte Verordnung) defines the Vergleichspreis as "Grundpreis der Tarifstufe 2 ... zuzüglich des ... Kilometerpreises der Tarifstufe 2 nach § 4 Absatz 3 Buchstabe a", i.e. base + sum(km x rate), the continuous formula used by the calculator. The taximeter itself is discrete (0,20 EUR steps, the Grundpreis includes the first step, "jede angefangene Teilstrecke" is charged). The calculator value is never lower than the meter and exceeds it by less than 20 ct; the golden tests assert exactly this (see below).

## Golden cases (hand-computed, MIN unless noted)

Tariff: 430 ct base/minimum, 280/260/210 ct per km at 3/7 km, 3900 ct/h.

| Case                                                        | Input         | Hand arithmetic                                                                                                                        | calculator MIN     | meter (discrete) |
| ----------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ---------------- |
| short trip (Kurzstrecke street hail would be flat 6,00 EUR) | 1,4 km        | 430 + 1,4 x 280 = 430 + 392                                                                                                            | 822                | 810              |
| Mindestfahrpreis                                            | 0 m           | 430 + 0                                                                                                                                | 430                | 430              |
| at 3 km                                                     | 3,0 km        | 430 + 3 x 280 = 430 + 840                                                                                                              | 1270               | 1270             |
| past 3 km                                                   | 3,1 km        | 430 + 840 + 0,1 x 260 = 430 + 866                                                                                                      | 1296               | 1290             |
| at 7 km                                                     | 7,0 km        | 430 + 840 + 4 x 260 = 430 + 1880                                                                                                       | 2310               | 2310             |
| past 7 km                                                   | 7,1 km        | 430 + 1880 + 0,1 x 210 = 430 + 1901                                                                                                    | 2331               | 2330             |
| long trip                                                   | 20 km         | 430 + 1880 + 13 x 210 = 430 + 4610                                                                                                     | 5040               | 5030             |
| waiting (MIN and MAX)                                       | 10 km, 30 min | MIN 430 + 1880 + 3 x 210 = 2940. MAX: 11 km: 430 + 1880 + 4 x 210 = 3150, + waiting 39,00 x 25% x 0,5 h = 4,875 EUR = 488 ct (half-up) | MIN 2940, MAX 3638 | 2930             |

Meter column = 430 + 20 x floor((continuous - 430) / 20). Tolerance asserted: 0 <= calculator - meter < 20 ct (less than one Teilstrecke unit).

Review by the second founder: PENDING.

## Not modeled (and handling)

| Item                                     | Ordinance                                                                                                                                                                                                                                               | Handling                                                                                                                                                                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kurzstreckenpauschaltarif (Tarifstufe 1) | § 4 Abs. 2: 6,00 Euro flat up to 2 km, only when hailing a moving taxi ("nicht beim Einstieg am Halteplatz oder bei Bestellungen und Vorbestellungen"), then a transition to Tarifstufe 2 (Anlage 1: steps of 0,85 EUR, ends at 11,10 EUR at 2428,64 m) | Flagged exclusion, not a tier. App quotes are ordered rides, to which it does not apply. For trips under 2 km a street hail can be cheaper than our MIN.                                                                                          |
| Festpreis / Tarifkorridor                | § 3a Abs. 5 (13th): pre-booked rides may be priced from -10% to +20% around the Vergleichspreis                                                                                                                                                         | Flagged exclusion. Our range is the Festentgelt (metered) tariff. A pre-booked fixed price can legally sit outside it by that corridor.                                                                                                           |
| Tarifstufe 3 Flughafentarif              | § 2 Abs. 1: applies to trips that START at BER: 4,30 base, 2,60 EUR/km to 5 km, 2,00 EUR/km above, Wartezeit 36,00 EUR/h, plus 1,50 EUR Taxispeicher surcharge (§ 5 Abs. 2 a.F. c)                                                                      | Flagged exclusion: needs a different tariff by pick-up point, not representable by one `city` tariff. Trips TO BER are Tarifstufe 2 (§ 1 Abs. 2 Nr. 2) and are modeled. The Berlin ordinance defines no airport surcharge for Tarifstufe 2 trips. |
| Zuschlag Gutschein-/Rechnungssystem      | § 5 Abs. 2 b): 1,50 EUR                                                                                                                                                                                                                                 | Not modeled: depends on the payment channel, not on the route.                                                                                                                                                                                    |
| Wartezeit grace period                   | The Anlage 1 mentions a "Wartezeitverzögerung von einer Minute" for the meter; the unamended § 5 Abs. 1 wording was not retrievable                                                                                                                     | Not modeled. The calculator charges the assumed waiting share without a grace period, which overestimates the MAX slightly.                                                                                                                       |
| Großraumtaxi surcharge                   | § 5 Abs. 2 a) 6,00 EUR                                                                                                                                                                                                                                  | Encoded as `GROSSRAUM`, `appliesWhen: manual` (not applied by default).                                                                                                                                                                           |
| Stornierung / Fahrtabbruch rules         | §§ 3, 3a                                                                                                                                                                                                                                                | Not a fare input.                                                                                                                                                                                                                                 |

## Judgment calls for founder review

- `rangeAssumptions`: `distanceUncertaintyBps 1000` (+10% route distance) and `maxWaitingShareBps 2500` (25% of the duration at the waiting rate). Not from the ordinance, identical to München.
- Waiting rate in Tarifstufe 2 is 39,00 EUR/h per the amendment text (33,00 + 6,00); the unamended Satz 1 was not available verbatim.
- `minimumFareCents = 430`: the ordinance calls the Grundpreis "Mindestfahrpreis"; no other minimum exists.
- Continuous formula vs. discrete meter: accepted tolerance below 20 ct.

## Open points a human can close

- Confirm on https://gesetze.berlin.de/perma?a=TaxBefEntgV_BE (in a browser) that the consolidated § 4 and § 5 match this file and that no amendment after 2024-06-02 exists (a "Vierzehnte Verordnung" was not found). Compare also GVBl. 2025/2026 contents pages.
- Paste the unamended § 5 Abs. 1 Satz 1 wording into this README if it is wanted verbatim.
