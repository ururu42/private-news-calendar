/** Детерминированный (seeded) генератор случайных чисел.
 *  Используется для «установки дня» и карт Таро: одинаковый день всегда
 *  даёт одинаковый результат — это часть правила повтора. */

export function hashString(str: string): number {
  let h = 2166136261; // FNV-1a
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededPick<T>(seed: string, arr: T[]): T {
  const rnd = mulberry32(hashString(seed));
  return arr[Math.floor(rnd() * arr.length)];
}

export function seededInt(seed: string, min: number, max: number): number {
  const rnd = mulberry32(hashString(seed));
  return min + Math.floor(rnd() * (max - min + 1));
}
