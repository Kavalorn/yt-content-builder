/** Найдалі, на скільки задачу можна відкласти: далі — це вже одруківка в даті, а не план. */
export const START_MAX_AHEAD_MS = 30 * 86_400_000;

export type StartResult = { ok: true; value: number | null } | { ok: false; error: string };

/**
 * Коли нова задача стане в чергу.
 *
 * Відкладають заради ліміту: п'ятигодинне вікно Claude вичерпано, і задача,
 * поставлена одразу, впала б на першому ж кроці. Тому сама задача заводиться
 * зараз — назва, канал і джерела перевіряються, поки людина біля форми, — а
 * в чергу стає о призначеній годині.
 */
export class JobStart {
  /**
   * `null` — одразу: часу не дали або він уже минув. Минулий час — не помилка:
   * форму могли тримати відкритою довше, ніж до обраної години, і тоді саме
   * «вже» людина й мала на увазі.
   */
  static parse(raw: unknown, now: number): StartResult {
    if (raw === undefined || raw === null) return { ok: true, value: null };
    const at = typeof raw === "number" ? raw : NaN;
    if (!Number.isFinite(at)) return { ok: false, error: "час старту — мілісекунди Unix" };
    if (at <= now) return { ok: true, value: null };
    if (at - now > START_MAX_AHEAD_MS) return { ok: false, error: "старт можна відкласти не далі ніж на 30 днів" };
    return { ok: true, value: Math.round(at) };
  }
}
