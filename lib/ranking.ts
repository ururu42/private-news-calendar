/**
 * Скоринг и адаптация подборки новостей.
 *
 * ФОРМУЛА ОЧКА (начальные параметры — см. README):
 *   score = 2.0·(совпадение с интересами пользователя)
 *         + 1.0·exp(−возраст_часов / 12)          // бонус свежести
 *         + 0.5·(число отметок «интересно», кап 4)
 *         − 1.5·(число отметок «не интересно», кап 3)
 *
 * Отметки считаются по тому же ИСТОЧНИКУ или по тем же КАТЕГОРИЯМ,
 * что и у данной новости — так адаптация переживает обновление ленты.
 */
import type { NewsItem } from "./news";
import { INTEREST_LABEL } from "./sources";
import { relativeTime } from "./dates";

export interface Mark {
  id: string;
  newsId: string;
  title: string;
  sourceId: string;
  interests: string[];
  decision: "like" | "dislike";
  ts: number;
}

export const WEIGHTS = {
  interest: 2.0,
  freshnessMax: 1.0,
  freshnessDecayHours: 12, // exp(-hours/12)
  likePerMark: 0.5,
  likeCap: 4,
  dislikePerMark: 1.5,
  dislikeCap: 3,
  topN: 8,
} as const;

export interface ScoredItem {
  item: NewsItem;
  score: number;
  reasons: string[];
  interestHit: boolean;
}

function markMatches(mark: Mark, item: NewsItem): boolean {
  if (mark.sourceId === item.sourceId) return true;
  return mark.interests.some((i) => item.matchedInterests.includes(i));
}

export function scoreItem(
  item: NewsItem,
  interests: string[],
  marks: Mark[],
  now: number
): ScoredItem {
  const reasons: string[] = [];
  let score = 0;

  // 1) интересы пользователя
  const hit = item.matchedInterests.filter((i) => interests.includes(i));
  const interestHit = hit.length > 0;
  if (interestHit) {
    score += WEIGHTS.interest;
    const labels = hit.map((i) => `«${INTEREST_LABEL[i] ?? i}»`).join(", ");
    reasons.push(`подходит к вашим интересам: ${labels}`);
  }

  // 2) свежесть
  const ageHours = Math.max(0, (now - item.publishedAt) / 3600000);
  const fresh = WEIGHTS.freshnessMax * Math.exp(-ageHours / WEIGHTS.freshnessDecayHours);
  score += fresh;
  if (fresh >= 0.5) reasons.push(`свежая (${relativeTime(item.publishedAt)})`);

  // 3) фидбэк пользователя
  const likes = marks.filter((m) => m.decision === "like" && markMatches(m, item)).length;
  const dislikes = marks.filter((m) => m.decision === "dislike" && markMatches(m, item)).length;
  const plus = Math.min(likes, WEIGHTS.likeCap) * WEIGHTS.likePerMark;
  const minus = Math.min(dislikes, WEIGHTS.dislikeCap) * WEIGHTS.dislikePerMark;
  score += plus - minus;
  if (plus > 0) reasons.push(`вы отмечали похожее как «интересно» (+${plus.toFixed(1)})`);
  if (minus > 0) reasons.push(`вы отмечали похожее как «не интересно» (−${minus.toFixed(1)})`);

  if (reasons.length === 0) reasons.push("по свежести и широте охвата источников");

  return { item, score, reasons, interestHit };
}

/**
 * Ранжирует ленту и режет top-N.
 * Если интересов не выбрано — просто свежие (интересы не влияют).
 */
export function rankNews(
  items: NewsItem[],
  interests: string[],
  marks: Mark[],
  now: number
): ScoredItem[] {
  const scored = items.map((item) => scoreItem(item, interests, marks, now));
  scored.sort((a, b) => b.score - a.score || b.item.publishedAt - a.item.publishedAt);
  return scored.slice(0, WEIGHTS.topN);
}

export interface FeedbackGroup {
  key: string;
  label: string;
  like: number;
  dislike: number;
}

/**
 * Сводка по отметкам для панели «что повлияло на порядок»:
 * по источникам и по категориям отдельно.
 */
export function feedbackSummary(marks: Mark[]): { bySource: FeedbackGroup[]; byInterest: FeedbackGroup[] } {
  const sources = new Map<string, FeedbackGroup>();
  const interests = new Map<string, FeedbackGroup>();

  for (const m of marks) {
    const s = sources.get(m.sourceId) ?? { key: m.sourceId, label: m.sourceId, like: 0, dislike: 0 };
    s[m.decision === "like" ? "like" : "dislike"]++;
    sources.set(m.sourceId, s);

    for (const i of m.interests) {
      const g = interests.get(i) ?? { key: i, label: INTEREST_LABEL[i] ?? i, like: 0, dislike: 0 };
      g[m.decision === "like" ? "like" : "dislike"]++;
      interests.set(i, g);
    }
  }

  const active = (g: FeedbackGroup) => g.like + g.dislike > 0;
  return {
    bySource: [...sources.values()].filter(active).sort((a, b) => b.like + b.dislike - (a.like + a.dislike)),
    byInterest: [...interests.values()].filter(active).sort((a, b) => b.like + b.dislike - (a.like + a.dislike)),
  };
}
