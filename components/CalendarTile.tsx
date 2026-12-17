"use client";

import { useMemo, useState } from "react";
import { Tile } from "./ui";
import { useAppState, selectDate } from "@/lib/store";
import {
  MONTHS,
  WEEKDAYS_SHORT,
  addDays,
  formatHuman,
  fromKey,
  toKey,
  todayKey,
  weekdayOf,
} from "@/lib/dates";

interface ViewMonth {
  year: number;
  month: number; // 0-based
}

export default function CalendarTile() {
  const state = useAppState();
  const selected = state.selectedDate;
  const today = todayKey();

  const [view, setView] = useState<ViewMonth>(() => {
    const d = fromKey(selected);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const cells = useMemo(() => {
    const first = new Date(view.year, view.month, 1);
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    // Неделя начинается с понедельника
    const offset = (first.getDay() + 6) % 7;

    const result: Array<{ key: string; day: number; weekend: boolean } | null> = [];
    for (let i = 0; i < offset; i++) result.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = toKey(new Date(view.year, view.month, d));
      const jsDay = new Date(view.year, view.month, d).getDay();
      result.push({ key, day: d, weekend: jsDay === 0 || jsDay === 6 });
    }
    while (result.length % 7 !== 0) result.push(null);
    return result;
  }, [view]);

  /** Дни, в которые есть хотя бы одна отмеченная привычка */
  const habitDays = useMemo(() => {
    const set = new Set<string>();
    for (const h of state.habits) {
      for (const k of Object.keys(h.checks)) set.add(k);
    }
    return set;
  }, [state.habits]);

  function shiftMonth(delta: number) {
    setView((v) => {
      const d = new Date(v.year, v.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  function goToday() {
    const t = new Date();
    setView({ year: t.getFullYear(), month: t.getMonth() });
    selectDate(todayKey());
  }

  return (
    <Tile
      title="Календарь"
      emoji="📅"
      accent="cyan"
      badge={formatHuman(selected)}
      className="tile-calendar"
    >
      <div className="cal-head">
        <div className="cal-title">
          {MONTHS[view.month]} {view.year}
        </div>
        <div className="cal-nav">
          <button className="btn btn--sm btn--ghost" onClick={() => shiftMonth(-1)} aria-label="Предыдущий месяц">
            ‹
          </button>
          <button className="btn btn--sm" onClick={goToday}>
            Сегодня
          </button>
          <button className="btn btn--sm btn--ghost" onClick={() => shiftMonth(1)} aria-label="Следующий месяц">
            ›
          </button>
        </div>
      </div>

      <div className="cal-grid">
        {WEEKDAYS_SHORT.map((w) => (
          <div key={w} className="cal-dow">
            {w}
          </div>
        ))}
        {cells.map((c, i) =>
          c === null ? (
            <div key={`pad-${i}`} />
          ) : (
            <button
              key={c.key}
              className={[
                "cal-cell",
                c.weekend ? "is-weekend" : "",
                c.key === today ? "is-today" : "",
                c.key === selected ? "is-selected" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => selectDate(c.key)}
              title={c.key === today ? "сегодня" : "выбрать день"}
            >
              {c.day}
              {habitDays.has(c.key) && <span className="cal-dot" />}
            </button>
          )
        )}
      </div>

      <div className="cal-selected-note">
        Выбран день: <b>{formatHuman(selected)}</b> ({weekdayOf(selected)}). Отметки привычек,
        установка и гороскоп привязаны к нему.
      </div>
      <div className="cal-hint">• зелёная точка — в этот день отмечены привычки</div>
      <div className="cal-hint" style={{ marginTop: -4 }}>
        • клик по дню переключает контекст всех плиток
      </div>
    </Tile>
  );
}
