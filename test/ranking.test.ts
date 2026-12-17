import { describe, it, expect } from "vitest";
import { scoreItem, rankNews, feedbackSummary, WEIGHTS } from "@/lib/ranking";
import type { Mark } from "@/lib/ranking";
import type { NewsItem } from "@/lib/news";

const NOW = Date.parse("2026-12-17T12:00:00Z");

function item(over: Partial<NewsItem> = {}): NewsItem {
  return {
    id: "id-test",
    title: "тест",
    link: "https://example.com/x",
    description: "",
    sourceId: "src-a",
    sourceName: "Source A",
    publishedAt: NOW,
    baseInterest: "society",
    matchedInterests: ["society"],
    ...over,
  };
}

function mark(over: Partial<Mark> = {}): Mark {
  return {
    id: "m-test",
    newsId: "n",
    title: "t",
    sourceId: "src-a",
    interests: ["society"],
    decision: "like",
    ts: 0,
    ...over,
  };
}

describe("scoreItem: базовая формула", () => {
  it("без интересов и отметок score == свежести (~1.0 у свежей)", () => {
    const { score } = scoreItem(item(), [], [], NOW);
    expect(score).toBeCloseTo(1.0, 5);
  });

  it("свежесть спадает по exp(-часы/12)", () => {
    const { score } = scoreItem(item({ publishedAt: NOW - 12 * 3600000 }), [], [], NOW);
    expect(score).toBeCloseTo(Math.exp(-1), 5);
    const { score: s24 } = scoreItem(item({ publishedAt: NOW - 24 * 3600000 }), [], [], NOW);
    expect(s24).toBeCloseTo(Math.exp(-2), 5);
  });

  it("совпадение с интересами даёт +2.0 и строку причины", () => {
    const i = item({ matchedInterests: ["tech"] });
    const { score, reasons, interestHit } = scoreItem(i, ["tech"], [], NOW);
    expect(interestHit).toBe(true);
    expect(score).toBeCloseTo(WEIGHTS.interest + 1.0, 5);
    expect(reasons.join(" ")).toContain("подходит к вашим интересам");
  });

  it("несовпадающие интересы не дают бонус", () => {
    const i = item({ matchedInterests: ["sports"] });
    const { score, interestHit } = scoreItem(i, ["tech"], [], NOW);
    expect(interestHit).toBe(false);
    expect(score).toBeCloseTo(1.0, 5);
  });
});

describe("scoreItem: фидбэк («интересно» / «не интересно»)", () => {
  it("👍 того же источника: +0.5", () => {
    const i = item();
    const base = scoreItem(i, ["society"], [], NOW).score;
    const { score } = scoreItem(i, ["society"], [mark({ sourceId: "src-a" })], NOW);
    expect(score - base).toBeCloseTo(0.5, 5);
  });

  it("👍 по общей категории (другой источник): тоже +0.5", () => {
    const i = item({ sourceId: "src-b", sourceName: "Source B" });
    const base = scoreItem(i, ["society"], [], NOW).score;
    const { score } = scoreItem(i, ["society"], [mark({ sourceId: "src-x", interests: ["society"] })], NOW);
    expect(score - base).toBeCloseTo(0.5, 5);
  });

  it("одна отметка, совпадающая и по источнику, и по категории, считается ОДИН раз", () => {
    const i = item({ sourceId: "src-a", matchedInterests: ["society"] });
    const base = scoreItem(i, ["society"], [], NOW).score;
    const { score } = scoreItem(
      i,
      ["society"],
      [mark({ sourceId: "src-a", interests: ["society"] })],
      NOW
    );
    expect(score - base).toBeCloseTo(0.5, 5); // а не +1.0
  });

  it("кап «интересно»: 4 отметки = +2.0, пятая не добавляет", () => {
    const i = item();
    const base = scoreItem(i, ["society"], [], NOW).score;
    const mk = (n: number) =>
      Array.from({ length: n }, (_, k) => mark({ sourceId: "src-a", id: `l${k}` }));
    expect(scoreItem(i, ["society"], mk(4), NOW).score - base).toBeCloseTo(2.0, 5);
    expect(scoreItem(i, ["society"], mk(5), NOW).score - base).toBeCloseTo(2.0, 5);
  });

  it("кап «не интересно»: 3 отметки = -4.5, четвёртая не добавляет", () => {
    const i = item();
    const base = scoreItem(i, ["society"], [], NOW).score;
    const mk = (n: number) =>
      Array.from({ length: n }, (_, k) => mark({ sourceId: "src-a", decision: "dislike" as const, id: `d${k}` }));
    expect(scoreItem(i, ["society"], mk(1), NOW).score - base).toBeCloseTo(-1.5, 5);
    expect(scoreItem(i, ["society"], mk(3), NOW).score - base).toBeCloseTo(-4.5, 5);
    expect(scoreItem(i, ["society"], mk(5), NOW).score - base).toBeCloseTo(-4.5, 5);
  });

  it("причины упоминают бонус и штраф", () => {
    const i = item();
    const { reasons: plus } = scoreItem(i, ["society"], [mark({ sourceId: "src-a" })], NOW);
    expect(plus.join(" ")).toContain("«интересно»");
    const { reasons: minus } = scoreItem(
      i,
      ["society"],
      [mark({ sourceId: "src-a", decision: "dislike" })],
      NOW
    );
    expect(minus.join(" ")).toContain("не интересно");
  });

  it("отметка по чужому источнику и чужим категориям не влияет", () => {
    const i = item({ sourceId: "src-a", matchedInterests: ["society"] });
    const base = scoreItem(i, ["society"], [], NOW).score;
    const { score } = scoreItem(i, ["society"], [mark({ sourceId: "src-x", interests: ["tech"] })], NOW);
    expect(score).toBeCloseTo(base, 5);
  });
});

describe("rankNews", () => {
  it("возвращает top-N (8) из длинной ленты", () => {
    const items = Array.from({ length: 20 }, (_, k) =>
      item({ id: `i${k}`, publishedAt: NOW - k * 60000 })
    );
    expect(rankNews(items, [], [], NOW)).toHaveLength(WEIGHTS.topN);
  });

  it("новость по интересу поднимается выше несовпадающей", () => {
    const stale = item({ id: "stale", publishedAt: NOW - 10 * 3600000 });
    const match = item({ id: "match", publishedAt: NOW - 10 * 3600000, matchedInterests: ["tech"] });
    const ranked = rankNews([stale, match], ["tech"], [], NOW);
    expect(ranked[0].item.id).toBe("match");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("отметка «интересно» пересортировывает список", () => {
    const a = item({ id: "a", publishedAt: NOW }); // ~1.0
    const b = item({
      id: "b",
      publishedAt: NOW - 3 * 3600000, // ~0.779
      sourceId: "habr",
      sourceName: "Хабр",
      matchedInterests: ["tech"],
    });
    const before = rankNews([a, b], [], [], NOW).map((r) => r.item.id);
    const after = rankNews(
      [a, b],
      [],
      [mark({ sourceId: "habr", interests: ["tech"] })],
      NOW
    ).map((r) => r.item.id);
    expect(before).toEqual(["a", "b"]);
    expect(after).toEqual(["b", "a"]);
  });

  it("при равных скоринах — новее выше", () => {
    const older = item({ id: "older", publishedAt: NOW - 30 * 60000 });
    const newer = item({ id: "newer", publishedAt: NOW - 5 * 60000 });
    const ranked = rankNews([older, newer], [], [], NOW);
    expect(ranked[0].item.id).toBe("newer");
  });
});

describe("feedbackSummary (панель «что повлияло на порядок»)", () => {
  it("группирует отметки по источникам и по категориям", () => {
    const marks = [
      mark({ id: "1", sourceId: "habr", interests: ["tech"] }),
      mark({ id: "2", sourceId: "habr", interests: ["tech"], decision: "dislike" }),
      mark({ id: "3", sourceId: "ria", interests: ["society"], decision: "dislike" }),
    ];
    const s = feedbackSummary(marks);
    const habr = s.bySource.find((g) => g.key === "habr")!;
    expect(habr.like).toBe(1);
    expect(habr.dislike).toBe(1);
    const ria = s.bySource.find((g) => g.key === "ria")!;
    expect(ria.dislike).toBe(1);
    const tech = s.byInterest.find((g) => g.key === "tech")!;
    expect(tech.like).toBe(1);
    expect(tech.dislike).toBe(1);
  });

  it("пустые отметки -> пустые группы", () => {
    const s = feedbackSummary([]);
    expect(s.bySource).toHaveLength(0);
    expect(s.byInterest).toHaveLength(0);
  });
});
