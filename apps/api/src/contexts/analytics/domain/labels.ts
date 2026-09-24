/**
 * Назви того, що Google віддає кодами.
 *
 * `RELATED_VIDEO`, `SUBSCRIBER`, `age25-34` — це службові мітки API, а не
 * слова. Перекладаються вони тут, поруч із даними, а не в інтерфейсі: той
 * самий код приходить і в розклад каналу, і в розклад відео, і назва в обох
 * має бути однаковою.
 *
 * Невідомий код лишається кодом, а не зникає: Google додає нові джерела без
 * попередження, і рядок «IMMERSIVE_LIVE» чесніший за мовчки загублені
 * перегляди.
 */

const TRAFFIC: Record<string, string> = {
  YT_SEARCH: "Пошук YouTube",
  RELATED_VIDEO: "Рекомендовані відео",
  SUBSCRIBER: "Головна й підписки",
  YT_CHANNEL: "Сторінки каналів",
  EXT_URL: "Зовнішні сайти",
  NO_LINK_OTHER: "Напряму або невідомо",
  NO_LINK_EMBEDDED: "Вбудований плеєр",
  PLAYLIST: "Плейлисти",
  YT_PLAYLIST_PAGE: "Сторінки плейлистів",
  YT_OTHER_PAGE: "Інші сторінки YouTube",
  NOTIFICATION: "Сповіщення",
  END_SCREEN: "Кінцеві заставки",
  ANNOTATION: "Картки й анотації",
  CAMPAIGN_CARD: "Картки кампаній",
  SHORTS: "Стрічка Shorts",
  SHORTS_CONTENT_LINKS: "Посилання з Shorts",
  HASHTAGS: "Хештеги",
  ADVERTISING: "Реклама",
  PROMOTED: "Просування YouTube",
  LIVE_REDIRECT: "Переспрямування з трансляцій",
  IMMERSIVE_LIVE: "Стрічка трансляцій",
  VIDEO_REMIXES: "Ремікси",
  SOUND_PAGE: "Сторінки звуків",
  PRODUCT_PAGE: "Сторінки товарів",
};

const DEVICES: Record<string, string> = {
  MOBILE: "Телефон",
  DESKTOP: "Комп'ютер",
  TV: "Телевізор",
  TABLET: "Планшет",
  GAME_CONSOLE: "Ігрова консоль",
  AUTOMOTIVE: "Автомобіль",
  WEARABLE: "Годинник",
  UNKNOWN_PLATFORM: "Невідомо",
};

const GENDERS: Record<string, string> = {
  female: "Жінки",
  male: "Чоловіки",
  user_specified: "Вказали інше",
};

const SUBSCRIBED: Record<string, string> = {
  SUBSCRIBED: "Підписані",
  UNSUBSCRIBED: "Не підписані",
};

export const trafficLabel = (key: string): string => TRAFFIC[key] ?? key;
export const deviceLabel = (key: string): string => DEVICES[key] ?? key;
export const genderLabel = (key: string): string => GENDERS[key] ?? key;
export const subscribedLabel = (key: string): string => SUBSCRIBED[key] ?? key;

/** `age25-34` → `25–34`, `age65-` → `65+`. */
export function ageLabel(key: string): string {
  const match = /^age(\d+)-(\d*)$/.exec(key);
  if (!match) return key;
  return match[2] ? `${match[1]}–${match[2]}` : `${match[1]}+`;
}

let regions: Intl.DisplayNames | null = null;

/**
 * Країна за кодом — українською, як її називає сам рушій.
 *
 * `ZZ` — Google так позначає перегляди, країну яких не визначив.
 */
export function countryLabel(code: string): string {
  if (code === "ZZ") return "Невідомо";
  try {
    regions ??= new Intl.DisplayNames(["uk"], { type: "region" });
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}
