import { describe, it, expect } from "vitest";
import { dailyInstallation, horoscopeFor } from "@/lib/horoscope";
import { TAROT_CARDS, cardById } from "@/lib/tarot";

describe("dailyInstallation (entertainment element)", () => {
  it("deterministic per date", () => {
    expect(dailyInstallation("2026-12-17")).toEqual(dailyInstallation("2026-12-17"));
  });

  it("lucky number in 1..99", () => {
    for (const d of ["2026-12-01", "2026-12-17", "2027-01-01"]) {
      const n = dailyInstallation(d).luckyNumber;
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(99);
    }
  });

  it("non-empty phrase and advice", () => {
    const i = dailyInstallation("2026-12-17");
    expect(i.phrase.length).toBeGreaterThan(5);
    expect(i.advice.length).toBeGreaterThan(5);
  });
});

describe("horoscopeFor (entertainment element)", () => {
  it("deterministic per (sign, date)", () => {
    expect(horoscopeFor("gemini", "2026-12-17")).toBe(horoscopeFor("gemini", "2026-12-17"));
  });

  it("different sign -> (almost surely) different text", () => {
    expect(horoscopeFor("aries", "2026-12-17")).not.toBe(horoscopeFor("leo", "2026-12-17"));
  });

  it("consists of 2-3 sentences", () => {
    for (const sign of ["aries", "taurus", "gemini", "leo", "scorpio"]) {
      const text = horoscopeFor(sign, "2026-12-17");
      const sentences = text.split(". ").length;
      expect(sentences).toBeGreaterThanOrEqual(2);
      expect(sentences).toBeLessThanOrEqual(3);
      expect(text.endsWith(".")).toBe(true);
    }
  });
});

describe("tarot deck", () => {
  it("22 unique major arcana, numbers 0..21", () => {
    expect(TAROT_CARDS).toHaveLength(22);
    const ids = new Set(TAROT_CARDS.map((c) => c.id));
    expect(ids.size).toBe(22);
    const nums = TAROT_CARDS.map((c) => c.number).sort((a, b) => a - b);
    expect(nums).toEqual(Array.from({ length: 22 }, (_, i) => i));
  });

  it("every card has name/keyword/meaning", () => {
    for (const c of TAROT_CARDS) {
      expect(c.name.length).toBeGreaterThan(0);
      expect(c.keyword.length).toBeGreaterThan(0);
      expect(c.meaning.length).toBeGreaterThan(10);
    }
  });

  it("cardById: known id and fallback", () => {
    expect(cardById("chariot").name).toBe("Колесница");
    expect(cardById("nonexistent").id).toBe(TAROT_CARDS[0].id);
  });
});
