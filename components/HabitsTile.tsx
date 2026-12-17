"use client";

import { useMemo, useState } from "react";
import { Tile, EmptyState } from "./ui";
import {
  useAppState,
  addHabit,
  removeHabit,
  toggleHabitCheck,
} from "@/lib/store";
import {
  addDays,
  formatHuman,
  fromKey,
  pluralDays,
  toKey,
  todayKey,
} from "@/lib/dates";

/** Серия подряд идущих дней с отметками (до текущего дня включительно). */
function streakOf(checks: Record<string, number>): number {
  let streak = 0;
  let d = new Date();
  // Если сегодня ещё не отмечено — начинаем со вчерашнего (серия «жива»)
  if (!checks[toKey(d)]) d = addDays(d, -1);
  while (checks[toKey(d)]) {
    streak++;
    d = addDays(d, -1);
  }
  return streak;
}

export default function HabitsTile() {
  const state = useAppState();
  const selected = state.selectedDate;
  const [newName, setNewName] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const selDate = fromKey(selected);

  function submit() {
    const name = newName.trim();
    if (!name) return;
    addHabit(name);
    setNewName("");
  }

  return (
    <Tile
      title="Привычки"
      emoji="✅"
      accent="green"
      badge={`за ${formatHuman(selected)}`}
      className="tile-habits"
    >
      <div className="habit-add">
        <input
          id="habit-name"
          className="input"
          placeholder="Новая привычка, например «Пробежка 3 км»"
          value={newName}
          maxLength={60}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        <button className="btn btn--primary" onClick={submit} disabled={!newName.trim()}>
          + Добавить
        </button>
      </div>

      {state.habits.length === 0 ? (
        <EmptyState
          icon="🌱"
          text="Пока нет ни одной привычки"
          sub="Создайте первую выше — отметки привязываются к выбранному дню и сохраняются после перезагрузки."
        />
      ) : (
        <div className="habit-list">
          {state.habits.map((h) => {
            const checked = Boolean(h.checks[selected]);
            const streak = streakOf(h.checks);
            const total = Object.keys(h.checks).length;

            // последние 7 дней относительно выбранного дня
            const week = Array.from({ length: 7 }, (_, i) =>
              toKey(addDays(selDate, i - 6))
            );

            const historyDates = Object.keys(h.checks)
              .sort()
              .slice(-10)
              .reverse();

            return (
              <div key={h.id}>
                <div className="habit-row">
                  <span className="habit-color" style={{ background: h.color }} />
                  <span
                    className="habit-name"
                    style={{ cursor: "pointer" }}
                    title="нажмите, чтобы открыть историю"
                    onClick={() => setExpanded(expanded === h.id ? null : h.id)}
                  >
                    {h.name}
                  </span>
                  <div className="habit-week" title="последние 7 дней выбранного">
                    {week.map((k) => (
                      <span key={k} className={h.checks[k] ? "on" : ""} title={k} />
                    ))}
                  </div>
                  <button
                    className={`check-btn ${checked ? "on" : ""}`}
                    aria-pressed={checked}
                    aria-label={`Отметить «${h.name}» за ${formatHuman(selected)}`}
                    title={checked ? "снять отметку" : "отметить за выбранный день"}
                    onClick={() => toggleHabitCheck(h.id, selected)}
                  >
                    ✓
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`Удалить «${h.name}»`}
                    title="удалить привычку"
                    onClick={() => removeHabit(h.id)}
                  >
                    ✕
                  </button>
                </div>

                {expanded === h.id && (
                  <div className="habit-history">
                    <span>История:</span> {total > 0 ? `${total} отметок всего` : "пока без отметок"}
                    {streak > 0 && (
                      <>
                        {" · "}
                        <span className="streak">🔥 серия {pluralDays(streak)} подряд</span>
                      </>
                    )}
                    {historyDates.length > 0 && (
                      <ul>
                        {historyDates.map((k) => (
                          <li key={k}>{formatHuman(k)}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="cal-hint" style={{ marginTop: 10 }}>
        Отметка относится к выбранному дню. Переключите день в календаре — увидите те отметки,
        что были сделаны именно тогда.
      </div>
    </Tile>
  );
}
