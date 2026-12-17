import { describe, it, expect } from "vitest";
import { hashString, mulberry32, seededPick, seededInt } from "@/lib/rng";

describe("deterministic RNG (basis of tarot/installation/horoscope)", () => {
  it("same seed -> same sequence", () => {
    const a = mulberry32(hashString("2026-12-17|tarot"));
    const b = mulberry32(hashString("2026-12-17|tarot"));
    for (let i = 0; i < 5; i++) {
      expect(a()).toBe(b());
    }
  });

  it("different seeds -> different first values", () => {
    const a = mulberry32(hashString("seed-A"));
    const b = mulberry32(hashString("seed-B"));
    expect(a()).not.toBe(b());
  });

  it("values stay in [0, 1)", () => {
    const r = mulberry32(12345);
    for (let i = 0; i < 100; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("seededPick is deterministic and returns array element", () => {
    const arr = ["a", "b", "c"];
    expect(seededPick("x", arr)).toBe(seededPick("x", arr));
    for (const s of ["x", "y", "z", "w"]) {
      expect(arr).toContain(seededPick(s, arr));
    }
  });

  it("seededInt stays in [min, max] and is deterministic", () => {
    expect(seededInt("s", 1, 99)).toBe(seededInt("s", 1, 99));
    for (let i = 0; i < 50; i++) {
      const v = seededInt(`k${i}`, 1, 99);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(99);
    }
  });
});
