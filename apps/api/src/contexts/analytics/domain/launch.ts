import type { AnalyticsLaunch } from "@ycb/contracts";
import { addDays, daysBetween } from "./days";

/**
 * Старт відео: як воно набирало перші дні — проти того, як це зазвичай буває
 * на цьому каналі.
 *
 * Порівнюється саме старт, а не підсумок. Підсумок завжди виграє в старого
 * відео — у нього просто було більше часу, — а старт у всіх відео однаковий за
 * довжиною. І саме за перші дні YouTube вирішує, кому показувати відео далі:
 * слабкий старт рідко надолужується.
 */

/** Перегляди відео по днях його історії. `publishDay` — день YouTube, коли воно вийшло. */
export type VideoDaily = { id: string; publishDay: string; views: Map<string, number> };

/**
 * Скільки днів відео вже прожило в даних.
 *
 * Лише до `through` — останнього дня, за який у Google є числа: дні після
 * нього ще не пораховані, і взяти їх за нулі означало б записати відео в
 * провал, якого не було.
 */
export const ageInData = (video: VideoDaily, through: string): number =>
  Math.max(0, daysBetween(video.publishDay, through) + 1);

/** Перегляди від дня виходу: [день 0, день 1, …] — не більше `max` днів. */
export function byAge(video: VideoDaily, through: string, max: number): number[] {
  const n = Math.min(max, ageInData(video, through));
  const out: number[] = [];
  for (let i = 0; i < n; i += 1) out.push(video.views.get(addDays(video.publishDay, i)) ?? 0);
  return out;
}

export function cumulative(values: number[]): number[] {
  let sum = 0;
  return values.map((v) => (sum += v));
}

/** Квантиль відсортованого ряду з лінійною інтерполяцією — так його рахують таблиці. */
export function quantile(sorted: number[], q: number): number | null {
  if (sorted.length === 0) return null;
  const at = (sorted.length - 1) * q;
  const low = Math.floor(at);
  const high = Math.ceil(at);
  return sorted[low]! + (sorted[high]! - sorted[low]!) * (at - low);
}

/**
 * З ким рівняти старт: десять відео, що вийшли перед цим.
 *
 * Не з усіма відео каналу: канал змінюється, і кавер десятирічної давнини з
 * двома сотнями переглядів — не планка для відео, яке робить конвеєр сьогодні;
 * з ним будь-яке нове виглядало б «у двісті разів краще». Десять попередніх —
 * те, з чим рівняє й сам YouTube Studio. Найперші відео каналу, яким рівнятись
 * ні з ким, беруть наступні за ними.
 */
export const PEERS = 10;

export function peersOf(target: VideoDaily, all: VideoDaily[], n = PEERS): VideoDaily[] {
  const others = all.filter((v) => v.id !== target.id);
  const before = others
    .filter((v) => v.publishDay <= target.publishDay)
    .sort((a, b) => b.publishDay.localeCompare(a.publishDay))
    .slice(0, n);
  if (before.length >= n) return before;

  const after = others
    .filter((v) => v.publishDay > target.publishDay)
    .sort((a, b) => a.publishDay.localeCompare(b.publishDay))
    .slice(0, n - before.length);
  return [...before, ...after];
}

/**
 * Менше за стільки відео — «типового» немає.
 *
 * Із двох відео медіана — це просто одне з них, і смуга між квартилями
 * стягується в лінію. Краще чесно не показати, ніж показати випадковість як
 * норму.
 */
export const MIN_SAMPLE = 3;

/** Скільки днів старту показувати: чотири тижні — довше старт уже не старт. */
export const LAUNCH_DAYS = 28;

/**
 * З яких відео складається «типове» і на скільки днів його видно.
 *
 * Набір — один на весь відрізок: ті попередні відео, що прожили його цілком.
 * Якби на кожен день брати всіх, хто до нього дожив, молодші відео випадали б
 * із вибірки по дорозі, і медіана накопичених переглядів могла б падати —
 * крива, якої не буває.
 *
 * Відрізок — найдовший (до `max` днів), який прожила щонайменше половина
 * попередніх відео, і не менше `MIN_SAMPLE` із них. Половина — щоб на каналі,
 * який виходить щодня, «типове» не звузилось до трьох найстаріших відео,
 * забувши про сім свіжіших.
 */
function launchSet(others: VideoDaily[], through: string, max: number) {
  const need = Math.max(MIN_SAMPLE, Math.ceil(others.length / 2));
  const ages = others.map((o) => ageInData(o, through)).sort((a, b) => b - a);
  const horizon = Math.min(max, ages[need - 1] ?? 0);
  const set = horizon > 0 ? others.filter((o) => ageInData(o, through) >= horizon) : [];
  return { horizon, curves: set.map((o) => cumulative(byAge(o, through, horizon))) };
}

/**
 * Старт по днях: накопичені перегляди цього відео й смуга типового.
 *
 * Лінія самого відео триває, скільки воно прожило; ряд — `max` днів, щоб було
 * видно, куди типове доходить далі й чи встигає це.
 */
export function launchOf(
  target: VideoDaily,
  others: VideoDaily[],
  through: string,
  max = LAUNCH_DAYS,
): AnalyticsLaunch {
  const own = cumulative(byAge(target, through, max));
  const { horizon, curves } = launchSet(others, through, max);

  const days = Array.from({ length: max }, (_, day) => {
    const peers = day < horizon ? curves.map((curve) => curve[day]!).sort((a, b) => a - b) : [];
    const enough = peers.length >= MIN_SAMPLE;
    return {
      day,
      views: own[day] ?? null,
      p25: enough ? quantile(peers, 0.25) : null,
      p50: enough ? quantile(peers, 0.5) : null,
      p75: enough ? quantile(peers, 0.75) : null,
    };
  });

  return { days, sample: curves.length };
}

/**
 * Старт одним числом: перегляди за перші `k` днів проти типового за ті самі дні.
 *
 * Типове — з того самого набору, що й смуга на графіку старту: «0,4× від
 * типового» в реченні й під кривою мусять бути тим самим числом, а не двома
 * різними медіанами двох різних вибірок.
 *
 * Молодше за `k` днів відео рівняється за стільки днів, скільки прожило: інакше
 * вчорашнє відео завжди програвало б тижневому. `null` — відео ще немає в
 * даних.
 */
export function launchScore(
  target: VideoDaily,
  others: VideoDaily[],
  through: string,
  k = 7,
): { days: number; views: number; typical: number | null; ratio: number | null } | null {
  const age = ageInData(target, through);
  if (age === 0) return null;

  const days = Math.min(k, age);
  const views = byAge(target, through, days).reduce((a, b) => a + b, 0);

  const { horizon, curves } = launchSet(others, through, LAUNCH_DAYS);
  const typical =
    days <= horizon && curves.length >= MIN_SAMPLE
      ? quantile(curves.map((curve) => curve[days - 1]!).sort((a, b) => a - b), 0.5)
      : null;

  return { days, views, typical, ratio: typical ? views / typical : null };
}
