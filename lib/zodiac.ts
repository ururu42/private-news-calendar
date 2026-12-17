/** Знаки зодиака (тропические границы). */

export interface ZodiacSign {
  id: string;
  name: string;
  emoji: string;
  element: string;
  range: string;
}

export const ZODIAC_SIGNS: ZodiacSign[] = [
  { id: "aries", name: "Овен", emoji: "♈", element: "огонь", range: "21 марта — 19 апреля" },
  { id: "taurus", name: "Телец", emoji: "♉", element: "земля", range: "20 апреля — 20 мая" },
  { id: "gemini", name: "Близнецы", emoji: "♊", element: "воздух", range: "21 мая — 20 июня" },
  { id: "cancer", name: "Рак", emoji: "♋", element: "вода", range: "21 июня — 22 июля" },
  { id: "leo", name: "Лев", emoji: "♌", element: "огонь", range: "23 июля — 22 августа" },
  { id: "virgo", name: "Дева", emoji: "♍", element: "земля", range: "23 августа — 22 сентября" },
  { id: "libra", name: "Весы", emoji: "♎", element: "воздух", range: "23 сентября — 22 октября" },
  { id: "scorpio", name: "Скорпион", emoji: "♏", element: "вода", range: "23 октября — 21 ноября" },
  { id: "sagittarius", name: "Стрелец", emoji: "♐", element: "огонь", range: "22 ноября — 21 декабря" },
  { id: "capricorn", name: "Козерог", emoji: "♑", element: "земля", range: "22 декабря — 19 января" },
  { id: "aquarius", name: "Водолей", emoji: "♒", element: "воздух", range: "20 января — 18 февраля" },
  { id: "pisces", name: "Рыбы", emoji: "♓", element: "вода", range: "19 февраля — 20 марта" },
];

/**
 * Границы знаков: [месяц, день, знак начиная с этой даты].
 * Даты до первой границы (1–19 января) и после последней (22–31 декабря) — Козерог.
 */
const BOUNDARIES: Array<[number, number, string]> = [
  [1, 20, "aquarius"],
  [2, 19, "pisces"],
  [3, 21, "aries"],
  [4, 20, "taurus"],
  [5, 21, "gemini"],
  [6, 21, "cancer"],
  [7, 23, "leo"],
  [8, 23, "virgo"],
  [9, 23, "libra"],
  [10, 23, "scorpio"],
  [11, 22, "sagittarius"],
  [12, 22, "capricorn"],
];

/** Знак зодиака по дате рождения "YYYY-MM-DD". */
export function getZodiac(birthKey: string): ZodiacSign {
  const [, m, d] = birthKey.split("-").map(Number);
  let signId = "capricorn";
  for (const [bMonth, bDay, id] of BOUNDARIES) {
    if (m > bMonth || (m === bMonth && d >= bDay)) {
      signId = id;
    } else {
      break;
    }
  }
  return ZODIAC_SIGNS.find((s) => s.id === signId)!;
}
