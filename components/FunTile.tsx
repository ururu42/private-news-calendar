"use client";

import { useEffect, useRef, useState } from "react";
import { Tile } from "./ui";
import { useAppState, setTarotCard, setDiceRoll } from "@/lib/store";
import { dailyInstallation, horoscopeFor } from "@/lib/horoscope";
import { TAROT_CARDS, cardById } from "@/lib/tarot";
import { getZodiac } from "@/lib/zodiac";
import { seededPick } from "@/lib/rng";
import { formatHuman } from "@/lib/dates";

const DICE_FACES = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

export default function FunTile() {
  const state = useAppState();
  const dateKey = state.selectedDate;

  /* ---------- Установка дня и гороскоп (детерминированы по дате) ---------- */
  const installation = dailyInstallation(dateKey);
  const zodiac = state.profile?.birthDate ? getZodiac(state.profile.birthDate) : null;
  const horoscope = zodiac ? horoscopeFor(zodiac.id, dateKey) : null;

  /* ---------- Таро ----------
   * Правило: карта уникальна для каждого дня (сид = выбранный день).
   * Результат появляется ТОЛЬКО после действия пользователя (клик). */
  const [revealed, setRevealed] = useState(false);
  const tarotCardId = state.tarotByDate[dateKey] ?? seededPick(`${dateKey}|tarot`, TAROT_CARDS.map((c) => c.id));
  const tarotCard = cardById(tarotCardId);
  const alreadyDrawn = Boolean(state.tarotByDate[dateKey]);

  // При смене дня сбрасываем «открытость» карты
  useEffect(() => {
    setRevealed(false);
  }, [dateKey]);

  function drawTarot() {
    setRevealed(true);
    setTarotCard(dateKey, tarotCardId); // сохраняем: день уже «извлечён»
  }

  /* ---------- Кубик ----------
   * Результат появляется только после клика. Каждый бросок новый
   * (случайный); повторные броски свободны, последний результат сохраняется. */
  const [rolling, setRolling] = useState(false);
  const rollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function rollDice() {
    if (rolling) return;
    setRolling(true);
    const value = 1 + Math.floor(Math.random() * 6);
    rollTimer.current = setTimeout(() => {
      setDiceRoll(value);
      setRolling(false);
    }, 700);
  }

  useEffect(() => {
    return () => {
      if (rollTimer.current) clearTimeout(rollTimer.current);
    };
  }, []);

  const lastRoll = state.dice;
  const lastRollTime = lastRoll
    ? new Date(lastRoll.ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <Tile
      title="Развлечения"
      emoji="🔮"
      accent="pink"
      badge={<span className="tile-badge tile-badge--fun">развлекательный элемент</span>}
      className="tile-fun"
    >
      {/* Установка дня */}
      <div className="fun-section">
        <h3 className="fun-h">Установка дня · {formatHuman(dateKey)}</h3>
        <p className="install-text">«{installation.phrase}»</p>
        <p className="install-advice">💡 {installation.advice}</p>
        <span className="lucky">
          число дня: <b>{installation.luckyNumber}</b>
        </span>
      </div>

      {/* Гороскоп */}
      <div className="fun-section">
        <h3 className="fun-h">
          Гороскоп {zodiac ? `· ${zodiac.name} ${zodiac.emoji}` : ""} · {formatHuman(dateKey)}
        </h3>
        {horoscope ? (
          <p className="horo-text">{horoscope}</p>
        ) : (
          <p className="horo-hint">
            Введите дату рождения в профиле, и я определю ваш знак зодиака для гороскопа.
          </p>
        )}
      </div>

      {/* Таро */}
      <div className="fun-section">
        <h3 className="fun-h">Карта Таро на {formatHuman(dateKey)}</h3>
        <div className="tarot-wrap">
          <div className="tarot-scene">
            <div className={`tarot-card ${revealed ? "flipped" : ""}`}>
              <div className="tarot-face tarot-back">✦</div>
              <div className="tarot-face tarot-front">
                <div className="tarot-num">{tarotCard.number === 0 ? "0 · XXII" : String(tarotCard.number)}</div>
                <div className="tarot-name">{tarotCard.name}</div>
                <div className="tarot-keyword">{tarotCard.keyword}</div>
                <div className="tarot-meaning">{tarotCard.meaning}</div>
              </div>
            </div>
          </div>
          <div className="tarot-side">
            <button className="btn btn--primary" onClick={drawTarot} disabled={revealed}>
              {revealed ? "Карта открыта" : alreadyDrawn ? "Показать карту дня" : "Вытянуть карту"}
            </button>
            <p>
              {revealed
                ? alreadyDrawn
                  ? "Это карта выбранного дня — она не меняется."
                  : "Карта записана для выбранного дня."
                : alreadyDrawn
                  ? "Этот день уже «извлечён» — повторное вытягивание даст ту же карту."
                  : "Карта появится после вашего действия."}
            </p>
            <p>
              <b>Правило повтора:</b> карта детерминирована выбранным днём (сид = дата).
              Повторный клик в тот же день показывает ту же карту; новую карту даёт другой день.
            </p>
          </div>
        </div>
      </div>

      {/* Кубик */}
      <div className="fun-section">
        <h3 className="fun-h">Виртуальный кубик</h3>
        <div className="dice-wrap">
          <div className={`dice ${rolling ? "spinning" : ""}`}>
            {rolling ? "⚄" : lastRoll ? DICE_FACES[lastRoll.value - 1] : "🎲"}
          </div>
          <div>
            <button className="btn btn--primary" onClick={rollDice} disabled={rolling}>
              {rolling ? "Катится…" : "Бросить кубик"}
            </button>
            <p className="dice-info">
              {lastRoll ? (
                <>
                  Последний бросок: <b>{lastRoll.value}</b> ({lastRollTime})
                </>
              ) : (
                "Результат появится после броска."
              )}
            </p>
            <p className="dice-rule">
              Каждый бросок — новый случайный результат, повторные броски свободны.
              Результат не сохраняется «на день» — только последний бросок.
            </p>
          </div>
        </div>
      </div>

      <div className="cal-hint">
        Все элементы выше — развлекательные: они не предсказывают будущее и не являются
        рекомендациями.
      </div>
    </Tile>
  );
}
