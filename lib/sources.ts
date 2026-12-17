/**
 * Настройки источников новостей (RSS) и интересов пользователя.
 * Все фиды публичные, без API-ключей.
 */

export interface NewsSource {
  id: string;
  name: string;
  url: string;
  /** основная категория источника (interest id) */
  baseInterest: string;
  /** сколько свежих элементов брать из фида */
  limit: number;
}

export const NEWS_SOURCES: NewsSource[] = [
  { id: "lenta", name: "Lenta.ru", url: "https://lenta.ru/rss/news", baseInterest: "society", limit: 15 },
  { id: "tass", name: "ТАСС", url: "https://tass.ru/rss/v2.xml", baseInterest: "politics", limit: 15 },
  { id: "ria", name: "РИА Новости", url: "https://ria.ru/export/rss2/archive/index.xml", baseInterest: "society", limit: 15 },
  { id: "interfax", name: "Интерфакс", url: "https://www.interfax.ru/rss", baseInterest: "economy", limit: 15 },
  { id: "rbc", name: "РБК", url: "https://rssexport.rbc.ru/rbcnews/news/30/full.rss", baseInterest: "economy", limit: 15 },
  { id: "habr", name: "Хабр", url: "https://habr.com/ru/rss/news/", baseInterest: "tech", limit: 15 },
  { id: "nplus1", name: "N+1", url: "https://nplus1.ru/rss/news", baseInterest: "science", limit: 15 },
];

export interface Interest {
  id: string;
  label: string;
  emoji: string;
  /** ключевые слова для дополнительной классификации заголовков */
  keywords: string[];
}

export const INTERESTS: Interest[] = [
  {
    id: "politics",
    label: "Политика",
    emoji: "🏛️",
    keywords: ["президент", "парламент", "законодатель", "санкци", "выборы", "государств", "власть", "министр", "дипломат", "мэр", "посол", "федеральн"],
  },
  {
    id: "economy",
    label: "Экономика",
    emoji: "💰",
    keywords: ["рубл", "инфляц", "бирж", "цб", "ключевая ставк", "налог", "бюджет", "акции", "курс ", "доллар", "евро", "инвестор", "рынок", "компан", "зарплат", "бизнес", "торговл"],
  },
  {
    id: "tech",
    label: "Технологии",
    emoji: "💻",
    keywords: ["искусственн", "нейросет", "ai", "программ", "смартфон", "чип", "гаджет", "стартап", "технолог", "робот", "электромобил", "android", "ios", "apple", "интернет"],
  },
  {
    id: "science",
    label: "Наука",
    emoji: "🔬",
    keywords: ["исследовател", "учёны", "учёные", "эксперимент", "космос", "марс", "научн", "открыли", "открытие", "лаборатор", "физи", "генетик", "климат"],
  },
  {
    id: "culture",
    label: "Культура",
    emoji: "🎭",
    keywords: ["кино", "фестивал", "концерт", "музей", "фильм", "спектакль", "выставк", "писател", "автор", "опера", "балет", "книг"],
  },
  {
    id: "sports",
    label: "Спорт",
    emoji: "⚽",
    keywords: ["футбол", "чемпион", "матч", "турнир", "олимпиад", "соревнован", "команда", "игрок", "тренировк", "стадион", "бокс", "хокке", "теннис", "гонк", "фигурн"],
  },
  {
    id: "society",
    label: "Общество",
    emoji: "🏙️",
    keywords: ["человек", "горожан", "школа", "вуз", "питание", "здоров", "медицин", "врач", "погод", "праздник", "традици", "семь", "жизнь"],
  },
];

export const INTEREST_LABEL: Record<string, string> = Object.fromEntries(
  INTERESTS.map((i) => [i.id, i.label])
);
