# Fahr24: providers, tariffs, pricing research (2026-12-15)

All "Seen on" dates are 2026-12-15 (fetched/searched that day). Pages mostly carry no publication date. Not legal advice (item 8).
Items marked "UNVERIFIED" were not confirmed against a primary source and must not be hard-coded.

## 1. Uber ride-request deep links

**Finding:** Official docs exist and show no deprecation notice. Universal link host m.uber.com (web examples), scheme uber:// (standard). Parameters: `client_id`, `pickup` (Location object or `my_location` in uber:// links), `drop` (list; `drop[0]` in web examples, `dropoff[...]` in uber:// examples; the page does not explain the difference), `product_id` (needs an explicit pickup, not usable with my_location), `payment_method_id`. Location fields: `latitude`, `longitude`, `addressLine1` (nickname), `addressLine2` (display address). `client_id`: listed without "optional" marker and used in every m.uber.com example; the uber:// example omits it; the page does not state whether it is required. A client_id means registering an Uber developer app (not verified whether that needs approval). No affiliate/referral program is mentioned on the page or in the API Terms of Use. (An "ride-promotions" docs section exists in search results; not examined, unrelated to link affiliation as far as seen.)
**Source(s):** https://developer.uber.com/docs/riders/ride-requests/tutorials/deep-links/introduction ; https://developer.uber.com/docs/terms-of-use (Last Updated: March 2026)
**Seen on:** 2026-12-15
**Confidence:** High for parameter list and absence of deprecation note; Low for "client_id required" (undocumented); Medium for "no affiliate program" (absence of evidence on the pages read).

## 2. Uber Rides API price/time estimates access

**Finding:** Gated. Docs state "Access to this API endpoint requires approval from Uber" and to contact your Uber Business Development representative / point of contact. API Reference lists GET /estimates/price and /estimates/time. Not open self-serve per the pages read (the sandbox can be used without privileged scopes). Further, the API Terms of Use (Last Updated March 2026) bar scraping Uber data incl. pricing, and aggregating Uber data with competitors' data or showing Uber products with competitors in any aggregated view; a search snippet also cites a clause that price comparison with competing services violates the terms. Fahr24's core use case (comparison view with Uber price) is therefore very likely not permitted via the API without a specific agreement. Which exact endpoints the approval notice covers is not stated.
**Source(s):** https://developer.uber.com/docs/riders/introduction ; https://developer.uber.com/docs/terms-of-use ; https://developer.uber.com/docs/riders/references/api/v1.2/estimates-price-get
**Seen on:** 2026-12-15
**Confidence:** High (approval gate), Medium (price-comparison clause wording; the quoted section III.G/II B should be read in full by the team).

## 3. Bolt (bolt.eu) rider deep links / partner program

**Finding:** No officially documented rider-app deep link or universal link scheme found. No public ride-booking API found. Only third-party directories (apis.io, apitracker) say developer.bolt.eu is partner-gated and covers Food/Stores/Delivery/Fleet, not ride booking. An affiliate program exists for Bolt Business (PartnerStack, reported EUR 150 per new company after first ride; reported by aggregators, not verified on a Bolt page) - it is a B2B referral, not a rider-comparison link program. I could not open developer.bolt.eu directly. Conclusion: nothing official that Fahr24 can rely on; any Bolt integration requires contacting Bolt.
**Source(s):** hints only: https://apis.io/providers/bolt-eu/ ; https://market.partnerstack.com/page/bolt
**Seen on:** 2026-12-15
**Confidence:** Medium that nothing public exists (could not inspect Bolt's own site); Low on affiliate details.

## 4. FREENOW (Lyft-owned)

**Finding:** No officially documented public deep link scheme found. A third-party directory states the partner API portal (developer.free-now.com) is password-protected and limited to approved FREENOW for Business / integration partners; not publicly documented. Whether deep links are covered is unknown. No public business/partner API program verifiable without partner access. FREENOW's legal documents (Vermittlungsrahmenvertrag, Stand 06.08.2025) are for taxi operators, not app developers.
**Source(s):** hint: https://apis.io/providers/free-now/ ; https://www.travelperk.com/partnership/freenowforbusiness (B2B partner)
**Seen on:** 2026-12-15
**Confidence:** Medium (negative finding), Low on portal details.

## 5. Berlin taxi tariff

**Finding (normal tariff, consistent across berlin.de tourism page snippet and several secondary sources):** Grundpreis EUR 4.30; EUR 2.80/km for km 1-3; EUR 2.60/km for km 3-7; EUR 2.10/km beyond 7 km; waiting time EUR 39/hour (outliers in sources: 30 and 36 per hour, e.g. BER, unresolved); Kurzstrecke flat EUR 6.00 up to 2 km (secondary sources: Eco Taxi / Taxi-Innung). Km rates reported unchanged since 2022-12-20 (the 2022 Senate increase averaged about 20 percent). Fixed prices (Festpreis) for pre-booked rides in Berlin and to BER possible since June 2024, bounded corridor (one source: up to +20 percent / -10 percent of meter price; UNVERIFIED). Separate BER airport tariff introduced 2022 (0-5 km rate EUR 2.60/km per Senate press release snippet); full BER tariff table not verified. Großraumzuschlag: one calculator says EUR 6.00; UNVERIFIED. One secondary site shows "Tarifstufe 2 valid since 2026-07-01" - UNVERIFIED and unexplained; no announced 2026/2027 tariff change found in primary sources. Official ordinance text (Taxitarifverordnung Berlin) was not retrieved; berlin.de press pages returned 403 to my fetcher.
**Source(s):** https://www.berlin.de/tourismus/infos/1756978-1721039-taxi-telefonnummern-preise-regeln.html (snippet only, fetch 403) ; https://www.berlin.de/rbmskzl/aktuelles/pressemitteilungen/2022/pressemitteilung.1262657.php ; https://www.berlin.de/rbmskzl/aktuelles/pressemitteilungen/2024/pressemitteilung.1450737.php ; https://www.berlin.de/rbmskzl/aktuelles/pressemitteilungen/2022/pressemitteilung.1202040.php (BER) ; hints: https://www.ecotaxi.de/taxitarif/ , https://www.taxirechner.de/ort/berlin-10115.html
**Seen on:** 2026-12-15
**Confidence:** Medium for 4.30 / 2.80 / 2.60 / 2.10 and 39 EUR/h; Low for surcharges, BER fares, effective date, and any 2026/27 change.

## 6. Munich taxi tariff

**Finding:** Official ordinance page (Verordnung der Landeshauptstadt Muenchen ueber Befoerderungsentgelte und Befoerderungsbedingungen, version listing amendments up to 2026-05-19): minimum fare (Grundpreis + 1st unit) EUR 5.90 (from 2025-01-01); up to 7 km EUR 0.20 per 74.07 m (about EUR 2.70/km); over 7 km shown on that page as EUR 0.20 per 80.00 m (about EUR 2.50/km); waiting EUR 39.00/hour; surcharges: Großraumtaxi EUR 10.00 flat from the 5th passenger, bicycle EUR 7.50; luggage free; fixed airport fares: Airport-Messe 90, Airport-Hauptbahnhof zone 96, Messe-Hbf 41 EUR. The City announced that trips over 7 km become cheaper and the Hbf-Airport fixed fare falls 106 to 96 EUR, both effective 2026-07-01. The fetched page's text header says "version of 5 February 2021" but shows the 96 EUR figure and a 2026 amendment, so it likely reflects the new state, yet the exact over-7-km rate after 2026-07-01 is not cleanly confirmed (the 2.50 figure may be the new or old one). Treat the over-7-km rate as UNVERIFIED until compared with the current Amtsblatt text.
**Source(s):** https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410/version8/0.html ; https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/410.html ; city news (page /news/taxi_mietwagen.html returned 404 on direct fetch, but was quoted in search results)
**Seen on:** 2026-12-15
**Confidence:** High for 5.90 and 39/h; Medium for 2.70/km (first 7 km), 10 EUR Großraum, airport fixed fares; Low for over-7-km rate.

## 7. Google Maps Platform pricing (USD per 1,000 events, volume tiers)

**Finding:** Free model is a per-SKU monthly free usage cap (not a flat monthly credit): Essentials SKUs 10,000 free events/month, Pro 5,000, Enterprise 1,000.

- Autocomplete Requests (Essentials): 0-100K 2.83; 100K-500K 2.27; 500K-1M 1.70; 1M-5M 0.85; 5M+ 0.21. Autocomplete Session Usage: unlimited free cap, no listed charge (used when a session ends in a Place Details call).
- Place Details Essentials: 5.00 / 4.00 / 3.00 / 1.50 / 0.38 (same tiers). Place Details Essentials (IDs Only): unlimited free.
- Routes Compute Routes Essentials: 5.00 / 4.00 / 3.00 / 1.50 / 0.38.
  Page has no SKU named "basic fields"; Essentials is the equivalent. Usage is aggregated monthly across projects on the billing account. Prices are in USD; EUR billing may differ.
  **Source(s):** https://developers.google.com/maps/billing-and-pricing/pricing
  **Seen on:** 2026-12-15
  **Confidence:** High (fetched from the official page; the summary was produced by a fetch model, so spot-check the numbers before budgeting).

## 8. PBefG "Vermittler" (not legal advice)

**Finding:** The 2021 PBefG reform defines Vermittlung in § 1 Abs. 3 as activity of operators of Mobilitaetsplattformen whose main business purpose is concluding a contract for a transport that needs a permit under § 2, where the operator is not itself the carrier; § 2 Abs. 1b states a Vermittler needs no permit; § 1 Abs. 1a treats a transport as covered where arranging and performing are organisationally and contractually controlled. Data duty: § 3a (Bereitstellung von Mobilitaetsdaten) obliges Unternehmer and Vermittler to provide mobility data (operator, service areas, fares, booking options, real-time availability) via the National Access Point. Non-legal summary: an app that only compares options and deep-links out, with no contract formation, booking or payment, does not plausibly have as its main purpose the conclusion of the transport contract, so it likely falls outside "Vermittlung"; the risk grows if Fahr24 later adds in-app booking, payment, or commission-based steering of the contract, or if a regulator reads "Vermittlung" broadly. Mietwagen minimum-fare rules (§ 51a) bind carriers/municipal orders, not a comparison tool as such. I did not find authoritative guidance on pure comparison apps. Get a German Verkehrsrecht lawyer's opinion before launch.
**Source(s):** https://www.gesetze-im-internet.de/pbefg/__1.html ; https://www.gesetze-im-internet.de/pbefg/__2.html ; https://www.gesetze-im-internet.de/pbefg/__3a.html ; https://www.gesetze-im-internet.de/pbefg/__51a.html
**Seen on:** 2026-12-15
**Confidence:** Medium on statute content (read via fetch tool summaries), Low on applicability (interpretation).

## Implications for Fahr24 MVP

- Uber: deep link out is documented; do not call price/ETA APIs without an Uber agreement (approval-gated, and ToU appears to bar comparison/aggregation).
- Treat Uber `client_id` as an open question; test links without it, but do not rely on behavior; register a developer app if needed.
- Bolt and FREENOW: no verified official deep link or API; MVP should open the app / store page only, or show them as "estimate only, open app manually", pending outreach.
- Prices for Uber/Bolt/FREENOW must be labelled as estimates; no scraped or undocumented-API prices.
- Taxi estimates from official tariffs are feasible: Berlin (4.30; 2.80/2.60/2.10; waiting 39/h) and Munich (5.90; about 2.70/km to 7 km; 39/h). Put tariffs in versioned config with effective dates.
- Verify the Munich over-7-km rate, Berlin surcharges and BER fare against the official ordinances before shipping; show a "tariff estimate" disclaimer.
- Google Maps: use autocomplete sessions ending in Place Details (IDs-only/Essentials) and Routes Essentials; free caps are 10K/SKU/month; add caching and request budgets.
- Legal: keep MVP strictly comparison + deep link (no booking/payment/commission steering) and get a lawyer's opinion on § 1 Abs. 3 / § 3a PBefG.
- Start partnership outreach to Uber, Bolt and FREENOW in parallel; design the provider adapter layer so official integrations can be added later.
