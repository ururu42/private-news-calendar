/**
 * Клиентская часть состояния приложения: профиль, привычки, отметки новостей,
 * выбранный день, Таро и кубик.
 *
 * ХРАНИЛИЩЕ: localStorage, ключ `katya.v1` (см. STORAGE_KEY).
 * Сброс: кнопка «Сбросить адаптацию» в плитке новостей (только отметки)
 * или полный сброс через console: localStorage.removeItem("katya.v1").
 */
"use client";

import { useSyncExternalStore } from "react";
import { todayKey } from "./dates";
import type { Mark } from "./ranking";

export interface Profile {
  name: string;
  birthDate: string; // YYYY-MM-DD
  interests: string[];
}

export interface Habit {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  /** dateKey ("YYYY-MM-DD") -> unix ms отметки */
  checks: Record<string, number>;
}

export interface DiceRoll {
  value: number; // 1..6
  ts: number;
}

export interface AppState {
  version: 1;
  profile: Profile | null;
  habits: Habit[];
  marks: Mark[];
  selectedDate: string;
  tarotByDate: Record<string, string>;
  dice: DiceRoll | null;
}

export const STORAGE_KEY = "katya.v1";

const HABIT_COLORS = ["#46d19a", "#4cc3e8", "#f5b04c", "#ef6da0", "#8b7cf6", "#f57d4c", "#6aa5f8"];

function defaultState(): AppState {
  return {
    version: 1,
    profile: null,
    habits: [],
    marks: [],
    selectedDate: todayKey(),
    tarotByDate: {},
    dice: null,
  };
}

function load(): AppState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as AppState;
    if (parsed.version !== 1) return defaultState();
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

let state: AppState = defaultState();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // квота localStorage — не критично для прототипа
  }
}

export function getState(): AppState {
  return state;
}

export function setState(updater: (s: AppState) => AppState): void {
  state = updater(state);
  persist();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/* ---------- Действия ---------- */

export function saveProfile(profile: Profile): void {
  setState((s) => ({ ...s, profile }));
}

export function addHabit(name: string): void {
  setState((s) => ({
    ...s,
    habits: [
      ...s.habits,
      {
        id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `h${Date.now()}`,
        name: name.trim(),
        color: HABIT_COLORS[s.habits.length % HABIT_COLORS.length],
        createdAt: Date.now(),
        checks: {},
      },
    ],
  }));
}

export function removeHabit(id: string): void {
  setState((s) => ({ ...s, habits: s.habits.filter((h) => h.id !== id) }));
}

export function toggleHabitCheck(habitId: string, dateKey: string): void {
  setState((s) => ({
    ...s,
    habits: s.habits.map((h) => {
      if (h.id !== habitId) return h;
      const checks = { ...h.checks };
      if (checks[dateKey]) {
        delete checks[dateKey];
      } else {
        checks[dateKey] = Date.now();
      }
      return { ...h, checks };
    }),
  }));
}

export function selectDate(dateKey: string): void {
  setState((s) => (s.selectedDate === dateKey ? s : { ...s, selectedDate: dateKey }));
}

export function setTarotCard(dateKey: string, cardId: string): void {
  setState((s) => ({ ...s, tarotByDate: { ...s.tarotByDate, [dateKey]: cardId } }));
}

export function setDiceRoll(value: number): void {
  setState((s) => ({ ...s, dice: { value, ts: Date.now() } }));
}

/** Отметка «интересно» / «не интересно». Повторный клик снимает отметку. */
export function toggleMark(mark: Omit<Mark, "id" | "ts">): void {
  setState((s) => {
    const existing = s.marks.find((m) => m.newsId === mark.newsId);
    if (existing) {
      return { ...s, marks: s.marks.filter((m) => m.id !== existing.id) };
    }
    return {
      ...s,
      marks: [
        ...s.marks,
        { ...mark, id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `m${Date.now()}`, ts: Date.now() },
      ],
    };
  });
}

/** Сброс параметров адаптации: отметки «интересно/не интересно» удаляются. */
export function resetAdaptation(): void {
  setState((s) => ({ ...s, marks: [] }));
}

/** Полный сброс состояния (профиль, привычки, отметки, Таро, кубик). */
export function resetAll(): void {
  state = defaultState();
  persist();
  listeners.forEach((l) => l());
}
