"use client";

import { useMemo, useState } from "react";
import { Tile } from "./ui";
import { useAppState, saveProfile } from "@/lib/store";
import { INTERESTS } from "@/lib/sources";
import { getZodiac } from "@/lib/zodiac";
import {
  ageFromBirth,
  daysUntilBirthday,
  formatHuman,
  pluralDays,
  pluralYears,
  fromKey,
} from "@/lib/dates";

/**
 * Валидация даты рождения.
 * Возвращает текст ошибки или null, если дата корректна.
 */
export function validateBirthDate(key: string): string | null {
  if (!key) return "Укажите дату рождения.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return "Дата введена не полностью.";
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return "Такой даты не существует (например, 30 февраля).";
  }
  if (dt.getTime() > Date.now()) {
    return "Дата рождения не может быть в будущем.";
  }
  const age = ageFromBirth(key);
  if (age > 120) {
    return "Проверьте год: возраст получился больше 120 лет.";
  }
  return null;
}

export default function ProfileTile() {
  const state = useAppState();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const profile = state.profile;

  const zodiac = useMemo(
    () => (profile?.birthDate ? getZodiac(profile.birthDate) : null),
    [profile?.birthDate]
  );

  function startEdit() {
    setName(profile?.name ?? "");
    setBirthDate(profile?.birthDate ?? "");
    setInterests(profile?.interests ?? []);
    setError(null);
    setEditing(true);
  }

  function submit() {
    const err = validateBirthDate(birthDate);
    if (err) {
      setError(err);
      return;
    }
    saveProfile({
      name: name.trim().slice(0, 40),
      birthDate,
      interests,
    });
    setEditing(false);
  }

  function toggleInterest(id: string) {
    setInterests((cur) => (cur.includes(id) ? cur.filter((i) => i !== id) : [...cur, id]));
  }

  return (
    <Tile
      title="Профиль"
      emoji="👤"
      accent="violet"
      badge={
        profile ? (
          <button className="btn btn--sm" onClick={startEdit}>
            ✎ Изменить
          </button>
        ) : (
          "заполните"
        )
      }
      className="tile-profile"
    >
      {!editing && !profile ? (
        <div>
          <p className="horo-hint" style={{ marginTop: 0 }}>
            Расскажите немного о себе: дата рождения нужна для возраста, знака зодиака и
            развлекательных элементов. Интересы влияют на подборку новостей.
          </p>
          <button className="btn btn--primary" style={{ marginTop: 12 }} onClick={startEdit}>
            Создать профиль
          </button>
        </div>
      ) : !editing ? (
        <div className="profile-view">
          <div className="profile-hero">
            <div className="profile-avatar">{zodiac?.emoji ?? "☉"}</div>
            <div>
              <div className="profile-name">{profile!.name || "Гость"}</div>
              <div className="profile-sub">
                {zodiac ? `${zodiac.name} ${zodiac.emoji} · ${zodiac.range}` : "—"}
              </div>
            </div>
          </div>

          <div className="profile-facts">
            <div className="fact">
              <div className="fact-k">Возраст</div>
              <div className="fact-v">{pluralYears(ageFromBirth(profile!.birthDate))}</div>
            </div>
            <div className="fact">
              <div className="fact-k">До дня рождения</div>
              <div className="fact-v">{pluralDays(daysUntilBirthday(profile!.birthDate))}</div>
            </div>
            <div className="fact">
              <div className="fact-k">Дата рождения</div>
              <div className="fact-v" style={{ fontSize: 12.5 }}>
                {formatHuman(profile!.birthDate)}
              </div>
            </div>
            <div className="fact">
              <div className="fact-k">Элемент</div>
              <div className="fact-v">{zodiac?.element ?? "—"}</div>
            </div>
          </div>

          <div>
            <div className="fact-k" style={{ margin: "4px 0 7px" }}>
              Интересы (влияют на новости)
            </div>
            <div className="profile-interests">
              {profile!.interests.length === 0 ? (
                <span className="interests-empty">не выбраны — подборка работает по свежести</span>
              ) : (
                profile!.interests.map((id) => {
                  const it = INTERESTS.find((x) => x.id === id);
                  return (
                    <span key={id} className="chip is-on">
                      {it?.emoji} {it?.label ?? id}
                    </span>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        <div>
          <label className="field-label" htmlFor="pf-name">
            Имя (необязательно)
          </label>
          <input
            id="pf-name"
            className="input"
            value={name}
            maxLength={40}
            placeholder="Как к вам обращаться?"
            onChange={(e) => setName(e.target.value)}
          />

          <label className="field-label" htmlFor="pf-birth">
            Дата рождения
          </label>
          <input
            id="pf-birth"
            className="input"
            type="date"
            value={birthDate}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => {
              setBirthDate(e.target.value);
              setError(null);
            }}
          />
          {error && <div className="error-text">⚠ {error}</div>}

          <label className="field-label">Интересы для подбора новостей</label>
          <div className="profile-interests">
            {INTERESTS.map((it) => (
              <button
                key={it.id}
                type="button"
                className={`chip ${interests.includes(it.id) ? "is-on" : ""}`}
                onClick={() => toggleInterest(it.id)}
              >
                {it.emoji} {it.label}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button className="btn btn--primary" onClick={submit}>
              Сохранить
            </button>
            <button className="btn btn--ghost" onClick={() => setEditing(false)}>
              Отмена
            </button>
          </div>
        </div>
      )}
    </Tile>
  );
}
