/**
 * Действия стора (in-memory). Без localStorage — проверяется сама логика
 * изменений состояния: привычки, отметки, сбросы.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

beforeEach(() => {
  delete (globalThis as unknown as Record<string, unknown>).window; // без window persist() no-op
  vi.resetModules(); // свежий экземпляр модуля для каждого теста
});

async function freshStore() {
  return import("@/lib/store");
}

describe("store actions (in-memory)", () => {
  it("addHabit: имя + цвет + пустые отметки", async () => {
    const store = await freshStore();
    store.addHabit("Пробежка 3 км");
    const h = store.getState().habits[0];
    expect(h.name).toBe("Пробежка 3 км");
    expect(h.color).toBeTruthy();
    expect(h.checks).toEqual({});
  });

  it("toggleHabitCheck: добавляет и снимает отметку ЗА ВЫБРАННЫЙ ДЕНЬ", async () => {
    const store = await freshStore();
    store.addHabit("X");
    const id = store.getState().habits[0].id;
    store.toggleHabitCheck(id, "2026-12-17");
    expect(store.getState().habits[0].checks["2026-12-17"]).toBeTypeOf("number");
    store.toggleHabitCheck(id, "2026-12-17");
    expect(store.getState().habits[0].checks["2026-12-17"]).toBeUndefined();
  });

  it("отметки разных дней независимы (требование ТЗ: «отметка относится к дню»)", async () => {
    const store = await freshStore();
    store.addHabit("X");
    const id = store.getState().habits[0].id;
    store.toggleHabitCheck(id, "2026-12-15");
    store.toggleHabitCheck(id, "2026-12-17");
    expect(Object.keys(store.getState().habits[0].checks).sort()).toEqual([
      "2026-12-15",
      "2026-12-17",
    ]);
    store.toggleHabitCheck(id, "2026-12-15"); // снимаем 15-е
    expect(Object.keys(store.getState().habits[0].checks)).toEqual(["2026-12-17"]);
  });

  it("removeHabit удаляет привычку", async () => {
    const store = await freshStore();
    store.addHabit("A");
    store.addHabit("B");
    const idA = store.getState().habits[0].id;
    store.removeHabit(idA);
    expect(store.getState().habits.map((h) => h.name)).toEqual(["B"]);
  });

  it("toggleMark: повторная отметка той же новости снимает её", async () => {
    const store = await freshStore();
    const m = {
      newsId: "n1",
      title: "t",
      sourceId: "habr",
      interests: ["tech"],
      decision: "like" as const,
    };
    store.toggleMark(m);
    expect(store.getState().marks).toHaveLength(1);
    store.toggleMark(m);
    expect(store.getState().marks).toHaveLength(0);
  });

  it("resetAdaptation: чистит только отметки, профиль и привычки остаются", async () => {
    const store = await freshStore();
    store.saveProfile({ name: "Катя", birthDate: "1990-05-21", interests: ["tech"] });
    store.addHabit("X");
    store.toggleMark({ newsId: "n1", title: "t", sourceId: "habr", interests: ["tech"], decision: "like" });
    store.resetAdaptation();
    const s = store.getState();
    expect(s.marks).toHaveLength(0);
    expect(s.profile?.name).toBe("Катя");
    expect(s.habits).toHaveLength(1);
  });

  it("resetAll: возврат к значениям по умолчанию", async () => {
    const store = await freshStore();
    store.saveProfile({ name: "Катя", birthDate: "1990-05-21", interests: [] });
    store.addHabit("X");
    store.resetAll();
    const s = store.getState();
    expect(s.profile).toBeNull();
    expect(s.habits).toHaveLength(0);
    expect(s.marks).toHaveLength(0);
    expect(s.tarotByDate).toEqual({});
    expect(s.dice).toBeNull();
  });

  it("selectDate / setTarotCard / setDiceRoll", async () => {
    const store = await freshStore();
    store.selectDate("2026-12-15");
    expect(store.getState().selectedDate).toBe("2026-12-15");
    store.selectDate("2026-12-15"); // повторный выбор того же дня — no-op
    store.setTarotCard("2026-12-15", "chariot");
    expect(store.getState().tarotByDate["2026-12-15"]).toBe("chariot");
    store.setDiceRoll(5);
    expect(store.getState().dice?.value).toBe(5);
    expect(store.getState().dice?.ts).toBeTypeOf("number");
  });
});
