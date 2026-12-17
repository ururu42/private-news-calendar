/**
 * Интеракция стора с localStorage: персистентность изменений и
 * ВОССТАНОВЛЕНИЕ состояния при «перезагрузке страницы» (свежая загрузка модуля).
 * Последний тест — regression на баг, найденный при ручной проверке:
 * `load()` был объявлен, но не вызывался при инициализации модуля,
 * поэтому после reload всё состояние терялось.
 */
import { describe, it, expect, vi } from "vitest";

function makeLocalStorage() {
  let data: Record<string, string> = {};
  return {
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = String(v);
    },
    removeItem: (k: string) => {
      delete data[k];
    },
    clear: () => {
      data = {};
    },
  };
}

const ls = makeLocalStorage();
(globalThis as unknown as Record<string, unknown>).window = { localStorage: ls };

describe("store <-> localStorage (katya.v1)", () => {
  it("изменения состояния сохраняются в localStorage", async () => {
    const store = await import("@/lib/store");
    store.saveProfile({ name: "Тест", birthDate: "1990-05-21", interests: ["tech"] });
    store.addHabit("Пробежка");
    const raw = ls.getItem("katya.v1");
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!);
    expect(parsed.profile.name).toBe("Тест");
    expect(parsed.habits).toHaveLength(1);
  });

  it("REGRESSION: при новой загрузке модуля состояние читается из localStorage", async () => {
    vi.resetModules();
    const store2 = await import("@/lib/store");
    expect(store2.getState().profile?.name).toBe("Тест");
    expect(store2.getState().profile?.birthDate).toBe("1990-05-21");
    expect(store2.getState().habits).toHaveLength(1);
  });

  it("повреждённый localStorage -> значения по умолчанию (не падает)", async () => {
    ls.setItem("katya.v1", "{not json");
    vi.resetModules();
    const store3 = await import("@/lib/store");
    expect(store3.getState().profile).toBeNull();
    expect(store3.getState().habits).toHaveLength(0);
  });

  it("неизвестная версия схемы -> значения по умолчанию", async () => {
    ls.setItem(
      "katya.v1",
      JSON.stringify({ version: 99, profile: { name: "X", birthDate: "1990-01-01", interests: [] } })
    );
    vi.resetModules();
    const store4 = await import("@/lib/store");
    expect(store4.getState().profile).toBeNull();
  });
});
