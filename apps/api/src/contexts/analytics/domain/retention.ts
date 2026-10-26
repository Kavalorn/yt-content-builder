/** Утримання: що з кривої варто сказати словами. */

/** Точка кривої: `at` — частка відео (0…1), `watch` — частка глядачів у цю мить. */
export type RetentionPoint = { at: number; watch: number; relative: number | null };

export type Chapter = { at: number; title: string };

/**
 * Скільки від початку не рахується за «провал».
 *
 * На початку глядачі йдуть завжди й з будь-якого відео — це ціна показу, а не
 * вада відео. Провал цікавий там, де вступ уже позаду.
 */
const SKIP_RATIO = 0.05;

/** Менше цієї втрати — шум, а не провал: на малому каналі крива тремтить. */
const MIN_LOSS = 0.02;

export class RetentionCurve {
  /**
   * Скільки глядачів дивиться в мить `sec`, 0…1+.
   *
   * Між точками — пряма: точок сто, і на восьмихвилинному відео між сусідніми
   * менше п'яти секунд. `null` — кривої немає або відео коротше за цю мить.
   */
  static watchAt(points: RetentionPoint[], sec: number, durationSec: number): number | null {
    if (points.length === 0 || durationSec <= 0 || sec > durationSec) return null;
    const x = sec / durationSec;

    const first = points[0]!;
    if (x <= first.at) return first.watch;

    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1]!;
      const b = points[i]!;
      if (x <= b.at) {
        const t = b.at === a.at ? 0 : (x - a.at) / (b.at - a.at);
        return a.watch + (b.watch - a.watch) * t;
      }
    }
    return points.at(-1)!.watch;
  }

  /** Розділ, у якому лежить мить. `null` — розділів немає або мить до першого. */
  static chapterAt(chapters: Chapter[], sec: number): string | null {
    let found: string | null = null;
    for (const c of chapters) {
      if (c.at <= sec) found = c.title;
      else break;
    }
    return found;
  }

  /**
   * Скільки глядачів пішло за кожен розділ — частка тих, хто почав дивитись.
   *
   * Розділи наших відео — це блоки сценарію, тож так видно, який акт тримає, а
   * який губить. Перший рахується від усіх, хто почав: найбільше йдуть саме у
   * вступі, і саме це число ми хочемо бачити. `null` — крива туди не дістає.
   */
  static chapterLosses(points: RetentionPoint[], durationSec: number, chapters: Chapter[]): (number | null)[] {
    return chapters.map((c, i) => {
      const start = i === 0 && c.at === 0 ? 1 : RetentionCurve.watchAt(points, c.at, durationSec);
      const end = RetentionCurve.watchAt(points, chapters[i + 1]?.at ?? durationSec, durationSec);
      return start === null || end === null ? null : start - end;
    });
  }

  /**
   * Де глядачі йдуть найшвидше.
   *
   * Найбільші втрати між сусідніми точками — не поруч одна з одною: три сусідні
   * точки одного обриву — це один обрив, а не три.
   */
  static dropsOf(
    points: RetentionPoint[],
    durationSec: number,
    chapters: Chapter[],
    count = 3,
  ): { at: number; loss: number; chapter: string | null }[] {
    const steps = points
      .map((p, i) => ({ i, at: p.at, loss: i === 0 ? 0 : points[i - 1]!.watch - p.watch }))
      .filter((s) => s.i > 0 && s.at > SKIP_RATIO && s.loss >= MIN_LOSS)
      .sort((a, b) => b.loss - a.loss);

    const picked: typeof steps = [];
    for (const step of steps) {
      if (picked.some((p) => Math.abs(p.i - step.i) <= 2)) continue;
      picked.push(step);
      if (picked.length === count) break;
    }

    return picked.map((s) => {
      // Мить обриву — початок кроку, де глядачі пішли: саме її шукатимуть у відео.
      const at = Math.round(points[s.i - 1]!.at * durationSec);
      return { at, loss: s.loss, chapter: RetentionCurve.chapterAt(chapters, at) };
    });
  }

  /**
   * На якій частці відео утримання вище, ніж у схожих за тривалістю відео YouTube.
   *
   * Google дає для кожної точки місце серед схожих: 0 — гірше за всі, 0,5 —
   * посередині, 1 — краще за всі. `null` — такого порівняння Google не дав.
   */
  static aboveTypical(points: RetentionPoint[]): number | null {
    const known = points.filter((p) => p.relative !== null);
    if (known.length === 0) return null;
    return known.filter((p) => p.relative! > 0.5).length / known.length;
  }
}
