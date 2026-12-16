import { describe, it, expect } from "vitest";
import { resolveCity } from "./city-resolver";
import { CITY_BOUNDARIES } from "./city-boundaries";

describe("resolveCity", () => {
  it("resolves Alexanderplatz to berlin", () => {
    expect(resolveCity({ lat: 52.5219, lng: 13.4132 })).toBe("berlin");
  });

  it("resolves Marienplatz to muenchen", () => {
    expect(resolveCity({ lat: 48.1374, lng: 11.5755 })).toBe("muenchen");
  });

  it("returns null (not an error) outside both cities", () => {
    expect(resolveCity({ lat: 53.5511, lng: 9.9937 })).toBeNull();
  });

  it("returns null for non-finite coordinates", () => {
    expect(resolveCity({ lat: Number.NaN, lng: 13.4 })).toBeNull();
  });

  it("treats a point exactly on an edge as inside", () => {
    expect(resolveCity({ lat: 52.34, lng: 13.3 })).toBe("berlin");
  });

  it("treats a polygon vertex as inside", () => {
    expect(resolveCity({ lat: 52.42, lng: 13.76 })).toBe("berlin");
  });

  it("returns null just outside the Berlin south edge", () => {
    expect(resolveCity({ lat: 52.3399, lng: 13.3 })).toBeNull();
  });

  it("returns null just outside the Muenchen east edge", () => {
    expect(resolveCity({ lat: 48.15, lng: 11.7201 })).toBeNull();
  });

  it("returns inside just within the Muenchen east edge", () => {
    expect(resolveCity({ lat: 48.15, lng: 11.7199 })).toBe("muenchen");
  });

  it("carries source metadata for every boundary", () => {
    for (const b of CITY_BOUNDARIES) {
      expect(b.sourceUrl).toMatch(/^https:\/\//);
      expect(b.retrievedAt).toBe("2026-12-16");
    }
  });
});
