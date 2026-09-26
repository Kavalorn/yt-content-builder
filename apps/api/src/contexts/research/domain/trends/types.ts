/** Що домену треба знати про канал і відео. */

export type Channel = {
  id: string;
  title: string;
  /** Типова кількість переглядів каналу. `null` — бази для порівняння ще немає. */
  median: number | null;
};

export type Video = {
  id: string;
  title: string;
  thumb: string | null;
  publishedAt: number;
  durationSec: number;
  views: number;
  likes: number | null;
  comments: number | null;
  /** Коли ми бачили це відео востаннє. */
  seenAt: number;
  /** Скільки переглядів було на попередньому обході; `null` — обхід був один. */
  prevViews: number | null;
  prevSeen: number | null;
  /** Прибране з дошки рукою. Зберігається як 0/1, бо так лежить у базі. */
  hidden: number;
};
