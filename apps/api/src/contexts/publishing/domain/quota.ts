/**
 * Квота YouTube Data API рахується, а не питається: Google залишку не віддає.
 * Доба тихоокеанська — квота обнуляється опівночі в Каліфорнії.
 */
export const QUOTA_COSTS = {
  "videos.insert": 1600,
  "videos.update": 50,
  "thumbnails.set": 50,
  "captions.insert": 400,
  "videos.list": 1,
  "channels.list": 1,
  "playlistItems.list": 1,
  "search.list": 100,
} as const;

export type QuotaOp = keyof typeof QUOTA_COSTS;

/** Позначка «Google сказав, що квоти більше немає». Ціни не має — запит не виконався. */
export const EXHAUSTED = "quotaExceeded";

/** Що людина побачить у списку витрат замість назв ендпоінтів. */
export const QUOTA_LABELS: Record<string, string> = {
  "videos.insert": "вивантаження відео",
  "videos.update": "перенесення дати виходу",
  "thumbnails.set": "мініатюра",
  "captions.insert": "субтитри",
  "videos.list": "стан відео на каналі",
  "channels.list": "назва каналу",
  "playlistItems.list": "свіжі відео каналу",
  "search.list": "пошук по YouTube",
  [EXHAUSTED]: "Google відмовив: квоту вичерпано",
};

const ZONE = "America/Los_Angeles";
// `en-CA` дає рівно `YYYY-MM-DD`.
const DAY_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

export class QuotaDay {
  static of(ts: number = Date.now()): string {
    return DAY_FORMAT.format(ts);
  }

  /**
   * Перша мить наступної доби — пошуком по календарю, а не «північ плюс 24»:
   * двічі на рік тихоокеанська доба триває 23 або 25 годин.
   */
  static nextReset(from: number = Date.now()): number {
    const today = QuotaDay.of(from);
    let lo = from;
    let hi = from + 26 * 3_600_000;
    while (hi - lo > 1) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (QuotaDay.of(mid) === today) lo = mid;
      else hi = mid;
    }
    return hi;
  }
}
