import type { TrendSort, TrendVideo } from "@/shared/api";

/**
 * Похідні від контракту речі, які потрібні кільком віджетам одразу.
 *
 * Головна з них — межі «наскільки це незвично». Числа тут не з дослідження, а
 * з призначення: вони вирішують лише те, якого кольору буде значок, і
 * зсовувати їх можна вільно. Але лежати вони мусять в одному місці, інакше
 * дошка й список фраз почнуть фарбувати те саме число по-різному.
 */

/** Удвічі більше за типове для каналу — уже варте погляду. Учетверо — рідкість. */
export const WARM = 2;
export const HOT = 4;

export type Tone = "hot" | "warm" | "plain" | "unknown";

export const toneOf = (outlier: number | null): Tone => {
  if (outlier === null) return "unknown";
  if (outlier >= HOT) return "hot";
  if (outlier >= WARM) return "warm";
  return "plain";
};

export const TONE_CLASS: Record<Tone, string> = {
  hot: "bg-success/15 text-success border-success/30",
  warm: "bg-warning/15 text-warning border-warning/30",
  plain: "text-muted-foreground",
  unknown: "text-muted-foreground border-dashed",
};

export const SORTS: { value: TrendSort; label: string; hint: string }[] = [
  { value: "heat", label: "Незвичне", hint: "відхилення від медіани каналу з поправкою на вік" },
  { value: "growth", label: "Розганяється", hint: "переглядів за годину між двома обходами" },
  { value: "views", label: "Перегляди", hint: "просто найбільші числа" },
  { value: "fresh", label: "Свіже", hint: "за датою виходу" },
];

export const WINDOWS: { value: string; label: string }[] = [
  { value: "3", label: "3 дні" },
  { value: "7", label: "тиждень" },
  { value: "14", label: "2 тижні" },
  { value: "30", label: "місяць" },
];

/**
 * Чи набирає воно зараз швидше, ніж за життя загалом.
 *
 * Півтори — не магія, а поріг «помітно»: різниця в десять відсотків між двома
 * замірами лежить у межах похибки самого замірювання.
 */
export const isAccelerating = (video: TrendVideo): boolean => (video.rising ?? 0) >= 1.5;

/** Посилання на пошук цієї фрази по YouTube — щоб глянути на неї чужими очима. */
export const searchUrl = (query: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
