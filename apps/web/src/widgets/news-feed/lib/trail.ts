import { BLAZING, WARM } from "@/entities/trend";

/**
 * Геометрія графіка «Хід» — спільна для маленького в стрічці й великого в
 * діалозі, щоб обидва читались однаково: ті самі шкали, ті самі смуги, ті
 * самі кольори виміряного й здогаданого.
 *
 * Шкали — частки від 0 до 1; кожен графік кладе їх на свої пікселі.
 */

/** Вісь часу однакова в усіх рядках: від публікації до двох діб — далі збирач графік не тягне. */
export const HORIZON_HOURS = 48;
/** Стеля шкали балів, теж однакової для всіх: вище на Hacker News буває рідко. */
export const CEILING = 2500;

/**
 * Час — під коренем: доля історії вирішується в перші години, і на рівній
 * шкалі весь зліт стискався б у риску біля лівого краю. Точки `StoryTrail`
 * узяті так само, тож на цій осі вони рівномірні.
 */
export const timeShare = (hours: number) =>
  Math.sqrt(Math.min(Math.max(hours, 0), HORIZON_HOURS) / HORIZON_HOURS);

/**
 * Бали — під квадратним коренем. Логарифм розтягував низ і стискав верх: 300 і
 * 2000 стояли за п'ять пікселів одне від одного, хоч різниця між ними — те,
 * заради чого дивляться; кубічного кореня теж виявилось замало. Квадратний
 * розводить їх на половину висоти, а платить низом: перші десятки балів
 * лежать біля дна.
 */
export const scoreShare = (score: number) => Math.sqrt(Math.min(Math.max(score, 0), CEILING) / CEILING);

/** Скільки годин від публікації в точці `i` з `n` на графіку довжиною `span` годин. */
export const hoursAt = (span: number, i: number, n: number) => span * (i / Math.max(n - 1, 1)) ** 2;

export type Level = "high" | "mid" | "low";

/**
 * Мало, середньо чи високо — тими самими межами, що й множник «×»: удвічі
 * більше за типовий бал джерела вже варте погляду, удесятеро — подія.
 */
export const levelOf = (score: number, median: number): Level =>
  score >= median * BLAZING ? "high" : score >= median * WARM ? "mid" : "low";

export const LEVEL_WORD: Record<Level, string> = { high: "високо", mid: "середньо", low: "мало" };

/**
 * Смуги рівнів згори вниз: з якого бала кожна починається, до якого тягнеться
 * і якого вона кольору. Не суцільна заливка, а світіння, що згасає донизу
 * (`glow` — сила біля верху): прозорий жовтий і зелений суцільно на темному
 * тлі брудніли до оливкового й болотного. Високо — неон панелі, середньо —
 * кремове золото, мало — сланець.
 */
export const levels = (median: number): { key: Level; from: number; to: number; tone: string; glow: number }[] => [
  { key: "high", from: median * BLAZING, to: Infinity, tone: "text-primary", glow: 0.18 },
  { key: "mid", from: median * WARM, to: median * BLAZING, tone: "text-amber-200", glow: 0.11 },
  { key: "low", from: 0, to: median * WARM, tone: "text-slate-400", glow: 0.07 },
];

/**
 * Смуга, де зараз крапка, світиться сильніше, решта притухає — рівень видно
 * боковим зором, ще до того, як очі дійдуть до лінії.
 */
export const glowOf = (glow: number, current: boolean) => glow * (current ? 1.8 : 0.4);

/** Місце на головній — яскравістю: перше яскраве, тридцяте ледь видно. */
export const rankOpacity = (rank: number) => 1 - ((Math.min(rank, 30) - 1) / 29) * 0.7;

/**
 * Шматок лінії: виміряне поспіль або здогад. Збирач бачить історію не завжди
 * — сервер стояв, комп спав, історія старша за збирач, — і розривами такі
 * місця рвали криву на риски. Тому проміжок між замірами — навпростець, але
 * позначений як здогад; так само від нуля в мить публікації до першого заміру.
 */
export type TrailRun = { guess: boolean; part: { i: number; v: number }[] };

/** Відрізки поспіль одного роду — одним шматком: на стику двох заливок одного кольору проступав би шов. */
export function trailRuns(points: readonly (number | null)[]): TrailRun[] {
  const line = points.flatMap((v, i) => (v === null ? [] : [{ i, v }]));
  if (line.length === 0) return [];
  if (line[0]!.i > 0) line.unshift({ i: 0, v: 0 });
  const runs: TrailRun[] = [];
  line.slice(1).forEach((p, k) => {
    const prev = line[k]!;
    const guess = p.i - prev.i > 1 || points[prev.i] === null;
    const run = runs.at(-1);
    if (run?.guess === guess) run.part.push(p);
    else runs.push({ guess, part: [prev, p] });
  });
  return runs;
}

/** Найближча до `i` точка із заміром: на розриві курсор перескакує до краю лінії. */
export function nearestKnown(points: readonly (number | null)[], i: number): number | null {
  for (let d = 0; d < points.length; d++) {
    if (points[i - d] != null) return i - d;
    if (points[i + d] != null) return i + d;
  }
  return null;
}

/** `40 хв`, `2 год 15 хв`, `18 год` — хвилини важать лише в перші години. */
export function sincePublished(hours: number): string {
  const minutes = Math.round(hours * 60);
  if (minutes < 60) return `${minutes} хв`;
  const rest = minutes % 60;
  return hours >= 6 || rest === 0 ? `${Math.round(hours)} год` : `${Math.floor(minutes / 60)} год ${rest} хв`;
}

/** Типове на мить `hours` — між сусідніми точками типової лінії на повних двох добах; на розриві не знаємо. */
export function typicalAt(typical: readonly (number | null)[], hours: number): number | null {
  const u = timeShare(hours) * (typical.length - 1);
  const a = typical[Math.floor(u)] ?? null;
  const b = typical[Math.ceil(u)] ?? null;
  return a === null || b === null ? null : a + (b - a) * (u - Math.floor(u));
}

/** Лінія через відомі точки; порожня точка її рве. */
export function polyline(points: readonly ([number, number] | null)[]): string {
  let d = "";
  let open = false;
  for (const p of points) {
    if (p === null) {
      open = false;
      continue;
    }
    d += `${open ? "L" : "M"}${p[0]} ${p[1]} `;
    open = true;
  }
  return d;
}
