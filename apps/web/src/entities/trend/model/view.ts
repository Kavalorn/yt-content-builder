import type { SortDir, TrendSort, TrendVideo } from "@/shared/api";

/**
 * Похідні від контракту речі, які потрібні кільком віджетам одразу.
 *
 * Головна з них — межі «наскільки це незвично». Числа тут не з дослідження, а
 * з призначення: вони вирішують лише те, якого кольору буде значок, і
 * зсовувати їх можна вільно. Але лежати вони мусять в одному місці, інакше
 * три види дошки почнуть фарбувати те саме число по-різному.
 */

/**
 * Удвічі більше за типове для каналу — уже варте погляду. Учетверо — рідкість.
 * Удесятеро — подія: такі відео мусять вирізнятись і серед рідкісних.
 */
export const WARM = 2;
export const HOT = 4;
export const BLAZING = 10;
/** Де вогник уже найгарячіший: далі колір не змінюється. */
export const HOTTEST = 50;

export type Tone = "blazing" | "hot" | "warm" | "plain" | "unknown";

export const toneOf = (outlier: number | null): Tone => {
  if (outlier === null) return "unknown";
  if (outlier >= BLAZING) return "blazing";
  if (outlier >= HOT) return "hot";
  if (outlier >= WARM) return "warm";
  return "plain";
};

/** Сходинки, на яких множник має вогник. */
export const isFiery = (tone: Tone): boolean => tone === "hot" || tone === "blazing";

/*
 * Колір множника — одна шкала одного тону, і що більше число, то яскравіше.
 *
 * Раніше «удвічі» було золотим, а «учетверо» — зеленим, і золото на темному
 * тлі світиться майже вдвічі сильніше: 7,7:1 проти 3,4:1. Око бачило навпаки
 * — слабший множник кричав голосніше. До того ж обидва кольори — статуси
 * («вільна», «почали» у стрічці новин), і множник поруч зі статусом читався
 * як ще один статус.
 *
 * Тепер це неон застосунку трьома сходинками: тьмяніший тон, яскравий тон,
 * неонова вивіска — повний контур і світіння навколо. Кожна наступна
 * помітніша за попередню і світлістю, і площею кольору; перевірено як
 * порядкову шкалу (один тон, світлість росте щонайменше на 0,06 на крок), а
 * текст на кожній — не менше 4,5:1.
 *
 * Верхня сходинка свідомо не суцільна заливка: темний текст на світлому
 * неоні виглядав як натиснута кнопка, а не як число, і випадав із решти
 * шкали, де текст скрізь світлий на темному.
 */

/** Колір множника в рядку — на тлі картки. */
export const TONE_CLASS: Record<Tone, string> = {
  blazing: "bg-primary/25 text-primary border-primary shadow-glow text-shadow-glow font-semibold",
  hot: "bg-primary/18 text-primary border-primary/45",
  warm: "bg-primary-dim/12 text-primary-dim border-primary-dim/30",
  plain: "text-muted-foreground",
  unknown: "text-muted-foreground border-dashed",
};

/**
 * Колір множника поверх мініатюри. Тло щільне: прозорий значок на яскравому
 * кадрі не прочитати. Звичайне — приглушене біле, щоб і тут кольоровий тон
 * був помітніший за нього. Верхня сходинка — з товстішим зовнішнім контуром:
 * на строкатому кадрі світіння губиться, а рамка — ні.
 */
export const TONE_SOLID: Record<Tone, string> = {
  blazing: "bg-black/85 text-primary ring-2 ring-primary shadow-glow text-shadow-glow",
  hot: "bg-black/80 text-primary ring-1 ring-primary/60 ring-inset",
  warm: "bg-black/75 text-primary-dim",
  plain: "bg-black/75 text-white/80",
  unknown: "bg-black/75 text-white/60",
};

/**
 * Порядки дошки. `dir` — природний напрям: з нього порядок починається, коли
 * його обирають; перемикач напряму лише перевертає.
 */
export const SORTS: { value: TrendSort; label: string; hint: string; dir: SortDir }[] = [
  { value: "heat", label: "Незвичне", hint: "множник із поправкою на вік — свіже вище", dir: "desc" },
  {
    value: "outlier",
    label: "Множник",
    hint: "у скільки разів більше за типове відео каналу, без поправки на вік",
    dir: "desc",
  },
  {
    value: "growth",
    label: "Розганяється",
    hint: "переглядів за годину між двома обходами",
    dir: "desc",
  },
  { value: "views", label: "Перегляди", hint: "просто найбільші числа", dir: "desc" },
  { value: "fresh", label: "Дата", hint: "за датою виходу", dir: "desc" },
  {
    value: "channel",
    label: "Канал",
    hint: "групами за назвою каналу, у групі — найбільший множник спершу",
    dir: "asc",
  },
  { value: "duration", label: "Тривалість", hint: "довжина відео", dir: "desc" },
  {
    value: "engagement",
    label: "Лайки",
    hint: "лайків на сто переглядів — чи зайшло, а не просто відкрилось",
    dir: "desc",
  },
];

export const sortDir = (sort: TrendSort): SortDir =>
  SORTS.find((s) => s.value === sort)?.dir ?? "desc";

/** Скорочено — щоб рядок керування не розповзався; повна назва в підказці. */
export const WINDOWS: { value: string; label: string; title: string }[] = [
  { value: "3", label: "3д", title: "3 дні" },
  { value: "7", label: "7д", title: "тиждень" },
  { value: "14", label: "14д", title: "2 тижні" },
  { value: "30", label: "30д", title: "місяць" },
  { value: "0", label: "усе", title: "увесь час — відео лежать два роки" },
];

/**
 * Чи набирає воно зараз швидше, ніж за життя загалом.
 *
 * Півтори — не магія, а поріг «помітно»: різниця в десять відсотків між двома
 * замірами лежить у межах похибки самого замірювання.
 */
export const isAccelerating = (video: TrendVideo): boolean => (video.rising ?? 0) >= 1.5;
