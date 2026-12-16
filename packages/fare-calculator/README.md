# @fahr24/fare-calculator

Pure function `calculateFareRange(tariff, { distanceMeters, durationSeconds })` returning a
MIN-MAX taxi fare in integer EUR cents. It computes from a given `TaxiTariffVersion`
(ADR-0008); it never fetches or guesses tariffs. The caller attaches `source` and
`retrievedAt` (F24-207). Tests use synthetic tariffs only (city `testville`).

## Formula

```
distanceCost(m) = round( sum over tiers( metersInTier * centsPerKm ) / 1000 )
always          = sum of surcharges with appliesWhen "always"

MIN = max( minimumFareCents, baseFareCents + distanceCost(distanceMeters) + always )

inflatedMeters  = round( distanceMeters * (10000 + distanceUncertaintyBps) / 10000 )
waitingCost     = round( durationSeconds * maxWaitingShareBps * waitingCentsPerHour / (10000 * 3600) )
MAX = max( MIN, baseFareCents + distanceCost(inflatedMeters) + always + waitingCost )
```

- A tier covers (previous `uptoMeters`, `uptoMeters`]; the last tier is open-ended.
- `night`, `airport` and `manual` surcharges are not applied (they need request context).
- Rounding is round-half-up on non-negative integers, applied once per term. No fractional or
  negative cents. `maxCents >= minCents >= minimumFareCents`.
- Non-integer or negative route metrics throw `RangeError`.

## FareRange

`FareRange` is local to this package (`minCents`, `maxCents`, `currency`, `breakdown`). The API
shape is the existing contracts `Fare` (kind `RANGE`, `minAmountCents`/`maxAmountCents`); F24-207
maps one to the other, so no new contract type is needed.
