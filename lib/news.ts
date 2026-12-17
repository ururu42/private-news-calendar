/**
 * Серверный сбор новостей из RSS-фидов.
 * Исполняется только на сервере (route handler /api/news).
 *
 * Логика:
 *  - фиды запрашиваются параллельно, таймаут 8 секунд на фид;
 *  - парсим RSS 2.0 через fast-xml-parser;
 *  - результат кэшируется в памяти на 15 минут (перезапрос по таймеру);
 *  - каждый источник возвращает статус: ok / error(причина) —
 *    фронтенд показывает недоступные источники пользователю.
 */
import { createHash } from "crypto";
import { XMLParser } from "fast-xml-parser";
import { INTERESTS, NEWS_SOURCES } from "./sources";

export interface NewsItem {
  id: string;
  title: string;
  link: string;
  description: string;
  sourceId: string;
  sourceName: string;
  /** unix ms */
  publishedAt: number;
  /** основная категория источника */
  baseInterest: string;
  /** категории, выделенные по ключевым словам в заголовке/описании */
  matchedInterests: string[];
}

export interface SourceStatus {
  id: string;
  name: string;
  ok: boolean;
  error?: string;
  items: number;
}

export interface NewsResponse {
  items: NewsItem[];
  sources: SourceStatus[];
  fetchedAt: number;
  fromCache: boolean;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 минут
const FETCH_TIMEOUT_MS = 8000;
const MAX_AGE_HOURS = 72; // старше — отбрасываем

let cache: NewsResponse | null = null;

const parser = new XMLParser({
  ignoreAttributes: false,
  cdataPropName: "__cdata",
  trimValues: true,
});

function stableId(link: string): string {
  return createHash("sha1").update(link).digest("hex").slice(0, 16);
}

function textOf(node: unknown): string {
  if (node == null) return "";
  if (typeof node === "string") return node.trim();
  if (Array.isArray(node)) return textOf(node[0]);
  if (typeof node === "object") {
    const obj = node as Record<string, unknown>;
    if (typeof obj.__cdata === "string") return obj.__cdata.trim();
    if (typeof obj["#text"] === "string") return (obj["#text"] as string).trim();
  }
  return "";
}

/** Ключевая классификация: какие интересы «задевает» текст статьи. */
function matchInterests(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const interest of INTERESTS) {
    if (interest.keywords.some((kw) => lower.includes(kw))) {
      found.add(interest.id);
    }
  }
  return [...found];
}

async function fetchFeed(sourceId: string): Promise<{ items: NewsItem[]; error?: string }> {
  const source = NEWS_SOURCES.find((s) => s.id === sourceId)!;
  try {
    const res = await fetch(source.url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { "User-Agent": "Mozilla/5.0 (personal-calendar-dashboard; +local)" },
      redirect: "follow",
    });
    if (!res.ok) {
      return { items: [], error: `HTTP ${res.status}` };
    }
    const xml = await res.text();
    const doc = parser.parse(xml);
    let itemNodes: unknown[] = [];
    const channel = doc?.rss?.channel;
    if (channel) {
      itemNodes = Array.isArray(channel.item) ? channel.item : channel.item ? [channel.item] : [];
    } else {
      // Atom-фолбэк
      const feed = doc?.feed;
      if (feed) {
        itemNodes = Array.isArray(feed.entry) ? feed.entry : feed.entry ? [feed.entry] : [];
      }
    }

    const now = Date.now();
    const items: NewsItem[] = [];
    for (const raw of itemNodes.slice(0, source.limit)) {
      const it = raw as Record<string, unknown>;
      const title = textOf(it.title);
      const link = textOf(it.link);
      const description = textOf(it.description || it.summary || it.content);
      if (!title || !link) continue;

      let publishedAt = 0;
      const pub = textOf(it.pubDate || it.published || it.updated);
      if (pub) {
        const parsed = Date.parse(pub);
        if (!Number.isNaN(parsed)) publishedAt = parsed;
      }
      if (!publishedAt || now - publishedAt > MAX_AGE_HOURS * 3600 * 1000) {
        // слишком старое или без даты — не показываем
        continue;
      }

      const baseInterest = source.baseInterest;
      const matched = matchInterests(`${title} ${description.slice(0, 300)}`);
      items.push({
        id: stableId(link),
        title,
        link,
        description: description
          .replace(/<[^>]+>/g, " ") // вычищаем HTML-теги
          .replace(/\s+/g, " ") // схлопываем пробелы
          .trim()
          .slice(0, 220),
        sourceId: source.id,
        sourceName: source.name,
        publishedAt,
        baseInterest,
        matchedInterests: matched.includes(baseInterest) ? matched : [baseInterest, ...matched],
      });
    }
    items.sort((a, b) => b.publishedAt - a.publishedAt);
    return { items };
  } catch (err) {
    const msg = err instanceof Error ? (err.name === "TimeoutError" ? "таймаут" : err.message) : "неизвестная ошибка";
    return { items: [], error: msg };
  }
}

export async function getNews(force = false): Promise<NewsResponse> {
  if (!force && cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return { ...cache, fromCache: true };
  }

  const ids = NEWS_SOURCES.map((s) => s.id);
  const results = await Promise.all(ids.map((id) => fetchFeed(id)));

  const sources: SourceStatus[] = [];
  const items: NewsItem[] = [];
  results.forEach((r, i) => {
    const source = NEWS_SOURCES[i];
    sources.push({
      id: source.id,
      name: source.name,
      ok: !r.error,
      error: r.error,
      items: r.items.length,
    });
    items.push(...r.items);
  });

  items.sort((a, b) => b.publishedAt - a.publishedAt);

  cache = { items, sources, fetchedAt: Date.now(), fromCache: false };
  return { ...cache };
}

export function clearNewsCache(): void {
  cache = null;
}
