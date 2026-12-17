"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Tile, EmptyState, ErrorState, Skeleton } from "./ui";
import { useAppState, toggleMark, resetAdaptation } from "@/lib/store";
import {
  rankNews,
  feedbackSummary,
  WEIGHTS,
  type ScoredItem,
} from "@/lib/ranking";
import type { NewsItem, NewsResponse, SourceStatus } from "@/lib/news";
import { INTEREST_LABEL } from "@/lib/sources";
import { relativeTime } from "@/lib/dates";

interface MarkedItem extends ScoredItem {
  mark?: "like" | "dislike";
}

export default function NewsTile() {
  const state = useAppState();
  const interests = useMemo(() => state.profile?.interests ?? [], [state.profile]);

  const [data, setData] = useState<NewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/news${force ? "?refresh=1" : ""}`);
      if (!res.ok) throw new Error(`Сервер ответил HTTP ${res.status}`);
      const json = (await res.json()) as NewsResponse;
      const alive = json.sources.filter((s) => s.ok).length;
      if (json.items.length === 0 && alive === 0) {
        throw new Error("Все источники новостей недоступны");
      }
      setData(json);
      setNow(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить новости");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* ---------- Ранжирование ---------- */
  const ranked: MarkedItem[] = useMemo(() => {
    if (!data) return [];
    const items = rankNews(data.items, interests, state.marks, now);
    return items.map((s) => {
      const mark = state.marks.find((m) => m.newsId === s.item.id)?.decision;
      return { ...s, mark };
    });
  }, [data, interests, state.marks, now]);

  // «Сигнатура» порядка — для анимации при пересортировке
  const orderSignature = ranked.map((r) => r.item.id).join("|");

  const badSources: SourceStatus[] = useMemo(
    () => (data ? data.sources.filter((s) => !s.ok) : []),
    [data]
  );

  const feedback = useMemo(() => feedbackSummary(state.marks), [state.marks]);

  const updatedLabel = data
    ? new Date(data.fetchedAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <Tile
      title="Новости"
      emoji="📰"
      accent="amber"
      badge={<span className="tile-badge tile-badge--real">реальные, из RSS-лент</span>}
      className="tile-news"
    >
      {loading && !data ? (
        <div className="news-list">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Skeleton height={16} width="75%" />
              <Skeleton height={12} width="40%" />
              <Skeleton height={11} width="60%" />
            </div>
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState
          text={`Источник новостей недоступен: ${error}. Проверьте подключение и попробуйте ещё раз.`}
          onRetry={() => load(true)}
        />
      ) : data ? (
        <div>
          <div className="news-toolbar">
            <span className="news-meta">
              {data.items.length} статей · обновлено в {updatedLabel}
              {data.fromCache ? " (кэш 15 мин)" : ""}
            </span>
            <span style={{ flex: 1 }} />
            <button className="btn btn--sm" onClick={() => load(true)} disabled={loading}>
              {loading ? "⟳ Загружаю…" : "⟳ Обновить"}
            </button>
          </div>

          {badSources.length > 0 && (
            <div className="news-banner">
              <span style={{ fontSize: 11.5, color: "var(--faint)", alignSelf: "center" }}>
                ⚠ Недоступные источники:
              </span>
              {badSources.map((s) => (
                <span key={s.id} className="banner-chip">
                  {s.name}: {s.error ?? "ошибка"}
                </span>
              ))}
            </div>
          )}

          {interests.length === 0 && ranked.length > 0 && (
            <div className="news-banner">
              <span className="banner-chip">
                Интересы не выбраны — подборка без персонализации (по свежести). Выберите
                интересы в профиле.
              </span>
            </div>
          )}

          {ranked.length === 0 ? (
            <EmptyState
              icon="📭"
              text="Новостей пока нет"
              sub="Источники не отдали статей за последние 72 часа — обновите чуть позже."
            />
          ) : (
            <div className="news-list" key={orderSignature}>
              {ranked.map((r) => (
                <NewsCard
                  key={r.item.id}
                  item={r.item}
                  score={r.score}
                  reasons={r.reasons}
                  interestHit={r.interestHit}
                  userInterests={interests}
                  mark={r.mark}
                  onMark={(decision) =>
                    toggleMark({
                      newsId: r.item.id,
                      title: r.item.title,
                      sourceId: r.item.sourceId,
                      interests: r.item.matchedInterests,
                      decision,
                    })
                  }
                />
              ))}
            </div>
          )}

          {/* Панель прозрачности: что повлияло на порядок */}
          <details className="influence">
            <summary>Что повлияло на порядок подборки</summary>
            <div className="influence-body">
              <h4>Ваши интересы (вес {WEIGHTS.interest})</h4>
              {interests.length === 0 ? (
                <ul>
                  <li>не выбраны — фактор не действует</li>
                </ul>
              ) : (
                <ul>
                  {interests.map((id) => (
                    <li key={id}>{INTEREST_LABEL[id] ?? id}</li>
                  ))}
                </ul>
              )}

              <h4>Отметки «интересно / не интересно» (по источникам)</h4>
              {feedback.bySource.length === 0 ? (
                <ul>
                  <li>пока нет отметок</li>
                </ul>
              ) : (
                <ul>
                  {feedback.bySource.map((g) => (
                    <li key={g.key}>
                      {g.label}: 👍 ×{g.like} (до +{(Math.min(g.like, WEIGHTS.likeCap) * WEIGHTS.likePerMark).toFixed(1)})
                      {g.dislike > 0 && <> · 👎 ×{g.dislike} (до −{(Math.min(g.dislike, WEIGHTS.dislikeCap) * WEIGHTS.dislikePerMark).toFixed(1)})</>}
                    </li>
                  ))}
                </ul>
              )}

              {feedback.byInterest.length > 0 && (
                <>
                  <h4>…и по категориям</h4>
                  <ul>
                    {feedback.byInterest.map((g) => (
                      <li key={g.key}>
                        {g.label}: 👍 ×{g.like} / 👎 ×{g.dislike}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <h4>Начальные параметры скоринга</h4>
              <div className="influence-weights">
                <div className="weight-chip">
                  совпадение с интересами: <b>+{WEIGHTS.interest}</b>
                </div>
                <div className="weight-chip">
                  свежесть: <b>до +{WEIGHTS.freshnessMax}</b> (спад за {WEIGHTS.freshnessDecayHours} ч)
                </div>
                <div className="weight-chip">
                  «интересно»: <b>+{WEIGHTS.likePerMark}</b> / отметка, кап +
                  {(WEIGHTS.likeCap * WEIGHTS.likePerMark).toFixed(1)}
                </div>
                <div className="weight-chip">
                  «не интересно»: <b>−{WEIGHTS.dislikePerMark}</b> / отметка, кап −
                  {(WEIGHTS.dislikeCap * WEIGHTS.dislikePerMark).toFixed(1)}
                </div>
                <div className="weight-chip">
                  показываем: <b>top-{WEIGHTS.topN}</b>
                </div>
              </div>

              {state.marks.length > 0 && (
                <div className="influence-reset">
                  <button className="btn btn--danger-ghost" onClick={resetAdaptation}>
                    Сбросить адаптацию ({state.marks.length} отм.)
                  </button>
                  <span style={{ marginLeft: 10, fontSize: 11.5, color: "var(--faint)" }}>
                    Удаляет все отметки «интересно / не интересно», подборка возвращается к
                    исходным параметрам.
                  </span>
                </div>
              )}
            </div>
          </details>
        </div>
      ) : null}
    </Tile>
  );
}

/* ---------- Карточка новости ---------- */

function NewsCard({
  item,
  score,
  reasons,
  interestHit,
  userInterests,
  mark,
  onMark,
}: {
  item: NewsItem;
  score: number;
  reasons: string[];
  interestHit: boolean;
  userInterests: string[];
  mark?: "like" | "dislike";
  onMark: (decision: "like" | "dislike") => void;
}) {
  const tags = item.matchedInterests.slice(0, 3);

  return (
    <article className={`news-item ${interestHit ? "is-interest-hit" : ""}`}>
      <a
        className="news-title"
        href={item.link}
        target="_blank"
        rel="noopener noreferrer"
      >
        {item.title} <span className="ext">↗</span>
      </a>
      <div className="news-meta-row">
        <span className="news-source">{item.sourceName}</span>
        <span>{relativeTime(item.publishedAt)}</span>
        {tags.map((t) => (
          <span key={t} className={`news-tag ${userInterests.includes(t) ? "hit" : ""}`}>
            {INTEREST_LABEL[t] ?? t}
          </span>
        ))}
        <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--faint)" }}>
          score {score.toFixed(2)}
        </span>
      </div>
      <div className="news-reason">{reasons.join(" · ")}</div>
      <div className="news-actions">
        <button
          className={`mark-btn ${mark === "like" ? "is-active-like" : ""}`}
          onClick={() => onMark("like")}
          title="Подсказать системе, что такие новости интересны"
        >
          👍 Интересно
        </button>
        <button
          className={`mark-btn ${mark === "dislike" ? "is-active-dislike" : ""}`}
          onClick={() => onMark("dislike")}
          title="Подсказать системе, что такие новости не интересны"
        >
          👎 Не интересно
        </button>
        {mark && <span style={{ fontSize: 11.5, color: "var(--faint)", alignSelf: "center" }}>отметка учтена в скоринге</span>}
      </div>
    </article>
  );
}
