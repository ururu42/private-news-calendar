/**
 * Серверный агрегатор новостей (lib/news) с ЗАМЕЩЁННЫМ fetch:
 * - нормализация RSS (заголовок/ссылка/время/описание/категории);
 * - фильтрация старых (>72ч) и битых (без ссылки) элементов;
 * - статусы источников: ok / error (HTTP 503, сетевые ошибки);
 * - кэш в памяти и обход через force=true.
 * Живой сети в тестах нет — фиды фиксированные.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createHash } from "crypto";

const RSS_LENTA = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Lenta Test</title>
    <item>
      <title>Тестовая новость про футбольный чемпионат</title>
      <link>https://example.com/a</link>
      <pubDate>Wed, 17 Dec 2026 12:00:00 GMT</pubDate>
      <description><![CDATA[Описание с <b>HTML-тегом</b>]]></description>
    </item>
    <item>
      <title>Слишком старая новость (9 дней)</title>
      <link>https://example.com/old</link>
      <pubDate>Tue, 08 Dec 2026 12:00:00 GMT</pubDate>
      <description>старая</description>
    </item>
    <item>
      <title>Новость без ссылки</title>
      <pubDate>Wed, 17 Dec 2026 11:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

const RSS_RBC = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>RBC Test</title>
    <item>
      <title>Рубль и инфляция: свежий взгляд</title>
      <link>https://example.com/rbc-1</link>
      <pubDate>Wed, 17 Dec 2026 11:30:00 GMT</pubDate>
      <description>экономика и рынок</description>
    </item>
  </channel>
</rss>`;

let fetchCalls: string[] = [];

beforeEach(() => {
  fetchCalls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const u = String(url);
      fetchCalls.push(u);
      if (u.includes("lenta.ru")) return { ok: true, status: 200, text: async () => RSS_LENTA };
      if (u.includes("rbc.ru")) return { ok: true, status: 200, text: async () => RSS_RBC };
      if (u.includes("interfax")) return { ok: false, status: 503, text: async () => "unavailable" };
      throw new Error("network down");
    })
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function freshNews() {
  const mod = await import("@/lib/news");
  mod.clearNewsCache();
  return mod;
}

describe("news aggregation (mocked fetch)", () => {
  it("нормализует статьи и помечает недоступные источники", async () => {
    const { getNews } = await freshNews();
    const { items, sources } = await getNews();

    const lenta = sources.find((s) => s.id === "lenta")!;
    expect(lenta.ok).toBe(true);
    expect(lenta.items).toBe(1); // старая (>72ч) и без ссылки отфильтрованы

    const rbc = sources.find((s) => s.id === "rbc")!;
    expect(rbc.ok).toBe(true);
    expect(rbc.items).toBe(1);

    const interfax = sources.find((s) => s.id === "interfax")!;
    expect(interfax.ok).toBe(false);
    expect(interfax.error).toBe("HTTP 503");

    const tass = sources.find((s) => s.id === "tass")!;
    expect(tass.ok).toBe(false);
    expect(tass.error).toBe("network down");

    expect(items).toHaveLength(2);
    expect(sources).toHaveLength(7);
  });

  it("поля статьи: заголовок, ссылка, источник, время, категории, id", async () => {
    const { getNews } = await freshNews();
    const { items } = await getNews();
    const a = items.find((i) => i.link === "https://example.com/a")!;
    expect(a).toBeTruthy();
    expect(a.title).toBe("Тестовая новость про футбольный чемпионат");
    expect(a.sourceId).toBe("lenta");
    expect(a.sourceName).toBe("Lenta.ru");
    expect(a.publishedAt).toBe(Date.parse("Wed, 17 Dec 2026 12:00:00 GMT"));
    expect(a.baseInterest).toBe("society");
    // «футбольный» / «чемпионат» -> спорт; базовая категория источника тоже на месте
    expect(a.matchedInterests).toContain("society");
    expect(a.matchedInterests).toContain("sports");
    // HTML-теги из описания вычищены
    expect(a.description).toBe("Описание с HTML-тегом");
    // стабильный id = sha1(ссылка), 16 hex
    expect(a.id).toBe(createHash("sha1").update("https://example.com/a").digest("hex").slice(0, 16));
  });

  it("старины старше 72 часов отброшены", async () => {
    const { getNews } = await freshNews();
    const { items } = await getNews();
    expect(items.some((i) => i.link === "https://example.com/old")).toBe(false);
  });

  it("кэш: повторный запрос не обращается к источникам", async () => {
    const { getNews } = await freshNews();
    const first = await getNews();
    expect(first.fromCache).toBe(false);
    expect(fetchCalls.length).toBe(7); // по одному на каждый фид

    const second = await getNews();
    expect(second.fromCache).toBe(true);
    expect(fetchCalls.length).toBe(7); // новых запросов нет
    expect(second.items).toEqual(first.items);
  });

  it("force=true обходит кэш (кнопка «Обновить»)", async () => {
    const { getNews } = await freshNews();
    await getNews();
    const before = fetchCalls.length;
    const forced = await getNews(true);
    expect(fetchCalls.length).toBe(before + 7);
    expect(forced.fromCache).toBe(false);
  });
});
