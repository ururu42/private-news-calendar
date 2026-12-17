import { describe, it, expect } from "vitest";
import {
  toKey,
  fromKey,
  addDays,
  ageFromBirth,
  daysUntilBirthday,
  pluralDays,
  pluralYears,
  relativeTime,
  weekdayOf,
  formatHuman,
} from "@/lib/dates";

describe("date keys", () => {
  it("toKey/fromKey roundtrip (local dates)", () => {
    const d = new Date(2026, 11, 17);
    expect(toKey(d)).toBe("2026-12-17");
    const back = fromKey("2026-12-17");
    expect([back.getFullYear(), back.getMonth(), back.getDate()]).toEqual([2026, 11, 17]);
  });

  it("addDays crosses month/year boundaries", () => {
    expect(toKey(addDays(new Date(2026, 11, 31), 1))).toBe("2027-01-01");
    expect(toKey(addDays(new Date(2026, 11, 17), -6))).toBe("2026-12-11");
  });
});

describe("ageFromBirth", () => {
  it("full years before the birthday", () => {
    expect(ageFromBirth("1990-05-21", new Date(2026, 11, 17))).toBe(36);
    expect(ageFromBirth("1990-05-21", new Date(2027, 4, 20))).toBe(36); // день до
  });
  it("full years on the birthday", () => {
    expect(ageFromBirth("1990-05-21", new Date(2027, 4, 21))).toBe(37);
  });
  it("newborn has age 0", () => {
    expect(ageFromBirth("2026-12-17", new Date(2026, 11, 17))).toBe(0);
  });
});

describe("daysUntilBirthday (calendar convention)", () => {
  it("birthday today -> 0", () => {
    expect(daysUntilBirthday("1990-12-17", new Date(2026, 11, 17))).toBe(0);
  });
  it("independent of time of day (regression: был off-by-one)", () => {
    // 17 дек -> 21 мая = 155 календарных дней
    const atMorning = new Date(2026, 11, 17, 0, 1, 0);
    const atNight = new Date(2026, 11, 17, 23, 59, 0);
    expect(daysUntilBirthday("1990-05-21", atMorning)).toBe(155);
    expect(daysUntilBirthday("1990-05-21", atNight)).toBe(155);
  });
  it("birthday tomorrow -> 1", () => {
    expect(daysUntilBirthday("1990-12-18", new Date(2026, 11, 17))).toBe(1);
  });
});

describe("pluralization", () => {
  it("days", () => {
    expect(pluralDays(1)).toBe("1 день");
    expect(pluralDays(2)).toBe("2 дня");
    expect(pluralDays(5)).toBe("5 дней");
    expect(pluralDays(11)).toBe("11 дней");
    expect(pluralDays(21)).toBe("21 день");
    expect(pluralDays(22)).toBe("22 дня");
  });
  it("years", () => {
    expect(pluralYears(1)).toBe("1 год");
    expect(pluralYears(3)).toBe("3 года");
    expect(pluralYears(5)).toBe("5 лет");
    expect(pluralYears(21)).toBe("21 год");
  });
});

describe("weekdayOf / formatHuman", () => {
  it("known dates", () => {
    expect(weekdayOf("2026-12-17")).toBe("четверг");
    expect(weekdayOf("2026-12-20")).toBe("воскресенье");
    expect(formatHuman("2026-12-17")).toBe("17 декабря 2026");
  });
});

describe("relativeTime", () => {
  const now = Date.now();
  it("buckets", () => {
    expect(relativeTime(now - 30 * 1000)).toBe("только что");
    expect(relativeTime(now - 5 * 60000)).toBe("5 мин назад");
    expect(relativeTime(now - 2 * 3600000)).toBe("2 ч назад");
  });
  it("future timestamps don't break", () => {
    expect(relativeTime(now + 100000)).toBe("только что");
  });
});
