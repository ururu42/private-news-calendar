/** Работа с датами (локальный часовой пояс, ключ "YYYY-MM-DD"). */

export function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(): string {
  return toKey(new Date());
}

export function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

export const MONTHS = [
  "январь", "февраль", "март", "апрель", "май", "июнь",
  "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь",
];

export const MONTHS_GEN = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

export const WEEKDAYS_SHORT = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

export const WEEKDAYS_FULL = [
  "понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье",
];

/** "17 декабря 2026" */
export function formatHuman(key: string): string {
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

/** "среда" */
export function weekdayOf(key: string): string {
  const js = fromKey(key).getDay(); // 0 = воскресенье
  return WEEKDAYS_FULL[(js + 6) % 7];
}

/** Полных лет на момент `at`. */
export function ageFromBirth(birthKey: string, at: Date = new Date()): number {
  const b = fromKey(birthKey);
  let age = at.getFullYear() - b.getFullYear();
  const mDiff = at.getMonth() - b.getMonth();
  if (mDiff < 0 || (mDiff === 0 && at.getDate() < b.getDate())) age--;
  return age;
}

/** Дней до ближайшего дня рождения (0 — сегодня). */
export function daysUntilBirthday(birthKey: string, at: Date = new Date()): number {
  const b = fromKey(birthKey);
  let next = new Date(at.getFullYear(), b.getMonth(), b.getDate());
  if (toKey(next) !== toKey(at) && next.getTime() < at.getTime()) {
    next = new Date(at.getFullYear() + 1, b.getMonth(), b.getDate());
  }
  return Math.round((next.getTime() - at.getTime()) / 86400000);
}

function plural(n: number, one: string, few: string, many: string): string {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
  return many;
}

/** "5 дней", "2 года" */
export function pluralDays(n: number): string {
  return `${n} ${plural(n, "день", "дня", "дней")}`;
}
export function pluralYears(n: number): string {
  return `${n} ${plural(n, "год", "года", "лет")}`;
}

/** Относительное время: "только что", "12 мин назад", "3 ч назад", "17 дек". */
export function relativeTime(ts: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return "только что";
  if (diffMin < 60) return `${diffMin} мин назад`;
  const hours = Math.round(diffMin / 60);
  if (hours < 24) return `${hours} ч назад`;
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()].slice(0, 3)}.`;
}
