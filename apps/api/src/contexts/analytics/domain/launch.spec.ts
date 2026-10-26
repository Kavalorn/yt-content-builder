import { describe, expect, it } from "vitest";
import { AnalyticsDays } from "./days";
import { LaunchComparison, type VideoDaily } from "./launch";
import { RetentionCurve, type RetentionPoint } from "./retention";

/**
 * Старт і утримання — два числа, за якими найчастіше судять про відео.
 *
 * І обидва легко порахувати нечесно: порівняти вчорашнє відео з тижневим за
 * сумою переглядів — і нове завжди програє; назвати провалом перші секунди,
 * звідки йдуть із будь-якого відео, — і кожне відео виглядатиме погано.
 */

/** Відео, що вийшло `publish` і набирало `perDay` щодня. */
function video(id: string, publish: string, perDay: number[]): VideoDaily {
  return {
    id,
    publishDay: publish,
    views: new Map(perDay.map((v, i) => [AnalyticsDays.add(publish, i), v])),
  };
}

describe("старт", () => {
  const through = "2026-03-15";
  const peers = [
    video("a", "2026-01-01", [100, 50, 30, 20, 10, 10, 10, 5]),
    video("b", "2026-01-10", [200, 100, 50, 25, 10, 10, 10, 5]),
    video("c", "2026-02-01", [50, 25, 10, 5, 5, 5, 5, 5]),
  ];

  it("перегляди відраховуються від дня виходу", () => {
    expect(LaunchComparison.byAge(peers[0]!, through, 3)).toEqual([100, 50, 30]);
    expect(LaunchComparison.cumulative([100, 50, 30])).toEqual([100, 150, 180]);
  });

  it("дні після останнього дня з числами — не нулі, а ще не пораховане", () => {
    const fresh = video("new", "2026-03-14", [40, 30, 99]);
    expect(LaunchComparison.byAge(fresh, through, 7)).toEqual([40, 30]);
  });

  it("квантилі — з інтерполяцією, як у таблицях", () => {
    expect(LaunchComparison.quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(LaunchComparison.quantile([10], 0.75)).toBe(10);
    expect(LaunchComparison.quantile([], 0.5)).toBeNull();
  });

  /*
   * Відео вийшло позавчора: воно рівняється з іншими за їхні перші два дні,
   * а не за тиждень, — інакше будь-яке свіже відео було б «гіршим за типове».
   */
  it("молоде відео рівняється за стільки днів, скільки прожило", () => {
    const young = video("y", "2026-03-14", [300, 150]);
    const score = LaunchComparison.launchScore(young, peers, through, 7)!;
    expect(score.days).toBe(2);
    expect(score.views).toBe(450);
    // Перші два дні інших: 150, 300, 75 — медіана 150.
    expect(score.typical).toBe(150);
    expect(score.ratio).toBe(3);
  });

  it("з двох відео «типового» немає", () => {
    const score = LaunchComparison.launchScore(peers[0]!, peers.slice(1, 2), through, 7)!;
    expect(score.typical).toBeNull();
    expect(score.ratio).toBeNull();
  });

  /*
   * Кавер десятирічної давнини з двома сотнями переглядів — не планка для
   * сьогоднішнього відео: рівняємо з десятьма попередніми, як і Studio.
   */
  it("рівняє з десятьма попередніми, а найперші — з наступними", () => {
    const line = Array.from({ length: 14 }, (_, i) => video(`v${i}`, AnalyticsDays.add("2026-01-01", i * 3), [10]));
    const latest = line.at(-1)!;
    expect(LaunchComparison.peersOf(latest, line).map((v) => v.id)).toEqual(
      Array.from({ length: 10 }, (_, i) => `v${12 - i}`),
    );
    expect(LaunchComparison.peersOf(line[0]!, line).map((v) => v.id)).toEqual(
      Array.from({ length: 10 }, (_, i) => `v${i + 1}`),
    );
    expect(LaunchComparison.peersOf(line[2]!, line).map((v) => v.id).slice(0, 2)).toEqual(["v1", "v0"]);
  });

  it("відео, якого ще немає в даних, не рахується взагалі", () => {
    expect(LaunchComparison.launchScore(video("z", "2026-03-20", []), peers, through)).toBeNull();
  });

  /*
   * Молодші відео не випадають із вибірки посеред кривої: інакше медіана
   * накопичених переглядів падала б — такої кривої не буває.
   */
  it("типове — з одних і тих самих відео, тож накопичене не падає", () => {
    const mixed = [
      video("old1", "2026-01-01", Array(30).fill(10)),
      video("old2", "2026-01-02", Array(30).fill(20)),
      video("old3", "2026-01-03", Array(30).fill(30)),
      video("young", "2026-03-10", [5000, 5000, 5000, 5000, 5000, 5000]),
    ];
    const launch = LaunchComparison.launchOf(video("t", "2026-03-14", [1, 1]), mixed, through, 28);
    const p50 = launch.days.map((d) => d.p50).filter((v): v is number => v !== null);
    expect(p50).toHaveLength(28);
    expect(p50.every((v, i) => i === 0 || v >= p50[i - 1]!)).toBe(true);
    // Молоде відео прожило лише шість днів — у смугу на 28 днів воно не входить.
    expect(launch.sample).toBe(3);
  });

  /*
   * «0,4× від типового» у реченні й медіана під кривою — одне число: якщо
   * рахувати їх з різних вибірок, речення каже «гірше», а графік — «краще».
   */
  it("типове в числі й типове на кривій — одне й те саме", () => {
    const line = [
      ...Array.from({ length: 4 }, (_, i) => video(`old${i}`, AnalyticsDays.add("2026-01-01", i), Array(40).fill(10 * (i + 1)))),
      ...Array.from({ length: 6 }, (_, i) => video(`new${i}`, AnalyticsDays.add("2026-03-02", i), Array(20).fill(5000))),
    ];
    const target = video("t", "2026-03-14", [300, 150]);
    const score = LaunchComparison.launchScore(target, line, through)!;
    const curve = LaunchComparison.launchOf(target, line, through);
    expect(score.typical).toBe(curve.days[score.days - 1]!.p50);
  });

  it("смуга типового йде далі за вік відео, а його власна лінія — ні", () => {
    const young = video("y", "2026-03-14", [300, 150]);
    const launch = LaunchComparison.launchOf(young, peers, through, 5);
    expect(launch.days).toHaveLength(5);
    expect(launch.days.map((d) => d.views)).toEqual([300, 450, null, null, null]);
    expect(launch.days[4]!.p50).not.toBeNull();
    expect(launch.sample).toBe(3);
  });
});

describe("утримання", () => {
  // Десятихвилинне відео: сто точок, утримання падає рівно, крім обриву на 50 %.
  const points: RetentionPoint[] = Array.from({ length: 100 }, (_, i) => {
    const at = (i + 1) / 100;
    const watch = 1 - at * 0.5 - (at > 0.5 ? 0.2 : 0);
    return { at, watch, relative: at < 0.3 ? 0.7 : 0.4 };
  });

  it("скільки лишилось через 30 секунд — між точками по прямій", () => {
    // 30 с із 600 — це 5 %: 1 − 0,05 × 0,5.
    expect(RetentionCurve.watchAt(points, 30, 600)).toBeCloseTo(0.975);
  });

  it("мить за кінцем відео — невідома", () => {
    expect(RetentionCurve.watchAt(points, 30, 20)).toBeNull();
    expect(RetentionCurve.watchAt([], 30, 600)).toBeNull();
  });

  it("обрив знаходиться там, де він є, і з назвою розділу", () => {
    const chapters = [
      { at: 0, title: "Вступ" },
      { at: 240, title: "Проблема" },
      { at: 290, title: "Рішення" },
    ];
    const [drop] = RetentionCurve.dropsOf(points, 600, chapters);
    expect(drop!.at).toBe(300);
    expect(drop!.loss).toBeCloseTo(0.205);
    expect(drop!.chapter).toBe("Рішення");
  });

  /*
   * Перші секунди — завжди найкрутіший спуск, з будь-якого відео. Назвати це
   * провалом означало б щоразу казати те саме й нічого.
   */
  it("початок відео провалом не вважається", () => {
    const steep: RetentionPoint[] = [
      { at: 0.01, watch: 1, relative: null },
      { at: 0.02, watch: 0.6, relative: null },
      { at: 0.03, watch: 0.58, relative: null },
    ];
    expect(RetentionCurve.dropsOf(steep, 600, [])).toEqual([]);
  });

  it("сусідні точки одного обриву — один обрив", () => {
    const cliff: RetentionPoint[] = [0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.8, 0.7, 0.6, 0.6].map((watch, i) => ({
      at: (i + 1) / 10,
      watch,
      relative: null,
    }));
    expect(RetentionCurve.dropsOf(cliff, 100, [])).toHaveLength(1);
  });

  it("частка кривої, де відео тримає краще за схожі", () => {
    expect(RetentionCurve.aboveTypical(points)).toBeCloseTo(0.29);
    expect(RetentionCurve.aboveTypical([{ at: 0.5, watch: 0.5, relative: null }])).toBeNull();
  });

  it("втрата за розділ — від усіх, хто почав, і до початку наступного", () => {
    const chapters = [
      { at: 0, title: "Вступ" },
      { at: 240, title: "Проблема" },
      { at: 290, title: "Рішення" },
    ];
    const [intro, problem, solution] = RetentionCurve.chapterLosses(points, 600, chapters);
    // До 240 с (40 %): 1 − 0,8. Далі 0,8 → ~0,76 на 290 с, а обрив на 50 % — уже в «Рішенні».
    expect(intro).toBeCloseTo(0.2);
    expect(problem).toBeCloseTo(0.8 - RetentionCurve.watchAt(points, 290, 600)!);
    expect(solution).toBeCloseTo(RetentionCurve.watchAt(points, 290, 600)! - points.at(-1)!.watch);
    // Крива коротша за відео — кінця розділу не знаємо.
    expect(RetentionCurve.chapterLosses(points, 600, [{ at: 0, title: "A" }, { at: 700, title: "B" }])[1]).toBeNull();
  });

  it("розділ — останній, що почався до цієї миті", () => {
    const chapters = [
      { at: 0, title: "A" },
      { at: 60, title: "B" },
    ];
    expect(RetentionCurve.chapterAt(chapters, 59)).toBe("A");
    expect(RetentionCurve.chapterAt(chapters, 60)).toBe("B");
    expect(RetentionCurve.chapterAt([], 10)).toBeNull();
  });
});
