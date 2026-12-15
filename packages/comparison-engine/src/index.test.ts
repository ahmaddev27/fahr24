import { describe, it, expect } from "vitest";
import type { Fare, Quote } from "@fahr24/contracts";
import {
  comparisonAmountCents,
  sortByPickupEta,
  sortByPrice,
  sortQuotes,
} from "./index";

function fare(kind: Fare["kind"], min: number, max: number): Fare {
  return { currency: "EUR", kind, minAmountCents: min, maxAmountCents: max };
}

function quote(id: string, f: Fare | null, eta: number | null = null): Quote {
  return {
    quoteId: id,
    providerId: "p",
    productId: id,
    productName: id,
    availability: "AVAILABLE",
    fare: f,
    pickupEtaMinutes: eta,
    tripDurationSeconds: null,
    source: "TAXI_TARIFF",
    retrievedAt: "2026-12-15T10:00:00.000Z",
    expiresAt: null,
    disclaimer: null,
    bookingUrl: null,
  } as Quote;
}

const ids = (qs: Quote[]) => qs.map((q) => q.quoteId);

describe("comparisonAmountCents", () => {
  it("uses the amount for FIXED", () => {
    expect(comparisonAmountCents(quote("a", fare("FIXED", 1500, 1500)))).toBe(1500);
  });
  it("uses the midpoint for RANGE", () => {
    expect(comparisonAmountCents(quote("a", fare("RANGE", 1000, 2000)))).toBe(1500);
  });
  it("uses the midpoint for ESTIMATE", () => {
    expect(comparisonAmountCents(quote("a", fare("ESTIMATE", 1200, 1800)))).toBe(1500);
  });
  it("returns null without a fare", () => {
    expect(comparisonAmountCents(quote("a", null))).toBeNull();
  });
});

describe("sortByPrice", () => {
  it("orders ascending across fare kinds", () => {
    const qs = [
      quote("range", fare("RANGE", 2000, 3000)),
      quote("fixed", fare("FIXED", 1000, 1000)),
      quote("est", fare("ESTIMATE", 1400, 1800)),
    ];
    expect(ids(sortByPrice(qs))).toEqual(["fixed", "est", "range"]);
  });
  it("puts null-fare quotes after priced ones, keeping their order", () => {
    const qs = [
      quote("n1", null),
      quote("b", fare("FIXED", 900, 900)),
      quote("n2", null),
      quote("a", fare("FIXED", 500, 500)),
    ];
    expect(ids(sortByPrice(qs))).toEqual(["a", "b", "n1", "n2"]);
  });
  it("is stable for equal keys and does not mutate input", () => {
    const qs = [
      quote("x", fare("FIXED", 700, 700)),
      quote("y", fare("RANGE", 600, 800)),
      quote("z", fare("FIXED", 700, 700)),
    ];
    expect(ids(sortByPrice(qs))).toEqual(["x", "y", "z"]);
    expect(ids(qs)).toEqual(["x", "y", "z"]);
  });
});

describe("sortByPickupEta", () => {
  it("orders ascending with null ETAs last, stable", () => {
    const qs = [
      quote("n1", null, null),
      quote("c", null, 9),
      quote("a", null, 2),
      quote("n2", null, null),
      quote("b", null, 2),
    ];
    expect(ids(sortByPickupEta(qs))).toEqual(["a", "b", "c", "n1", "n2"]);
  });
});

describe("sortQuotes", () => {
  it("dispatches by key", () => {
    const qs = [
      quote("slow", fare("FIXED", 100, 100), 10),
      quote("fast", fare("FIXED", 200, 200), 1),
    ];
    expect(ids(sortQuotes(qs, "price"))).toEqual(["slow", "fast"]);
    expect(ids(sortQuotes(qs, "pickupEta"))).toEqual(["fast", "slow"]);
  });
});
