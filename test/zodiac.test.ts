import { describe, it, expect } from "vitest";
import { getZodiac, ZODIAC_SIGNS } from "@/lib/zodiac";

describe("zodiac sign boundaries", () => {
  // [дата, ожидаемый знак] — по парам на границах + по краям года
  const cases: Array<[string, string]> = [
    ["1990-01-01", "capricorn"],
    ["1990-01-19", "capricorn"],
    ["1990-01-20", "aquarius"],
    ["1990-02-18", "aquarius"],
    ["1990-02-19", "pisces"],
    ["1990-03-20", "pisces"],
    ["1990-03-21", "aries"],
    ["1990-04-19", "aries"],
    ["1990-04-20", "taurus"],
    ["1990-05-20", "taurus"],
    ["1990-05-21", "gemini"],
    ["1990-06-20", "gemini"],
    ["1990-06-21", "cancer"],
    ["1990-07-22", "cancer"],
    ["1990-07-23", "leo"],
    ["1990-08-22", "leo"],
    ["1990-08-23", "virgo"],
    ["1990-09-22", "virgo"],
    ["1990-09-23", "libra"],
    ["1990-10-22", "libra"],
    ["1990-10-23", "scorpio"],
    ["1990-11-21", "scorpio"],
    ["1990-11-22", "sagittarius"],
    ["1990-12-21", "sagittarius"],
    ["1990-12-22", "capricorn"],
    ["1990-12-31", "capricorn"],
  ];

  for (const [dateKey, id] of cases) {
    it(`${dateKey} -> ${id}`, () => {
      expect(getZodiac(dateKey).id).toBe(id);
    });
  }

  it("12 signs with non-empty name/emoji", () => {
    expect(ZODIAC_SIGNS).toHaveLength(12);
    for (const s of ZODIAC_SIGNS) {
      expect(s.name.length).toBeGreaterThan(0);
      expect(s.emoji.length).toBeGreaterThan(0);
    }
  });
});
