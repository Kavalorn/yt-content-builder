import type { JobSummary } from "@/shared/api";

/**
 * Коли відео потрапить на очі глядачам.
 *
 * Дата публікації складається з трьох різних джерел, і жодне з них не є нею
 * саме по собі: `publishAt` — обіцянка YouTube на майбутнє, `publishedAt` —
 * момент вивантаження в минулому, а для того, що ще йде конвеєром, дати немає
 * взагалі — є прогноз залишку роботи.
 *
 * Календар мусить показувати всі три, але не змішувати: заплановане на четвер
 * і «за нашими прикидками теж у четвер» — різні за надійністю речі, і людина,
 * яка планує канал, має бачити, що з цього обіцянка, а що припущення.
 */

export type SlotKind =
  /** Уже на очах: вийшло тоді-то. */
  | "published"
  /** Призначено годину — YouTube перемкне сам. */
  | "scheduled"
  /**
   * Годину виставили в картці, але відео ще не на каналі.
   *
   * Окремо від `scheduled` навмисно, і різниця тут не в дрібниці: там годину
   * тримає YouTube і перемкне її сам, а тут її тримаємо ми — і тримається вона
   * рівно доти, доки конвеєр устигне. Дата та сама, надійність різна, і
   * календар, який малює їх однаково, обіцяє те, чого ніхто не обіцяв.
   */
  | "planned"
  /** Ще робиться; дата — наша оцінка, а не домовленість. */
  | "forecast";

export type Slot = {
  at: number;
  kind: SlotKind;
  /** Прогноз — не дата. Малювати його як дату означало б збрехати. */
  exact: boolean;
};

const time = (iso: string | null): number | null => {
  if (!iso) return null;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? ts : null;
};

export function slotOf(job: JobSummary, now = Date.now()): Slot | null {
  const planned = time(job.publish.scheduledAt);

  // Призначена година, яка ще попереду. Чия вона — YouTube чи поки лише наша —
  // видно з того, чи доїхало відео на канал.
  if (planned !== null && planned > now) {
    return { at: planned, kind: job.publish.videoId ? "scheduled" : "planned", exact: true };
  }

  if (job.publish.publishedAt) {
    // Відкладене відео стало публічним у призначену годину, а не тоді, коли
    // його залили: для календаря публікацій важлива саме перша дата.
    const at = planned !== null ? Math.max(planned, job.publish.publishedAt) : job.publish.publishedAt;
    return { at, kind: "published", exact: true };
  }

  const live =
    job.status === "scheduled" || job.status === "pending" || job.status === "running" || job.status === "waiting";
  // Запланована почне не раніше своєї години — від неї й рахується.
  const from = Math.max(now, job.startAt ?? 0);
  if (live && job.leftSec) return { at: from + job.leftSec * 1000, kind: "forecast", exact: false };

  return null;
}

/** Задача з датою — рівно те, що календар уміє намалювати. */
export type Planned = { job: JobSummary; slot: Slot };

export function planned(jobs: JobSummary[], now = Date.now()): Planned[] {
  return jobs
    .map((job) => ({ job, slot: slotOf(job, now) }))
    .filter((p): p is Planned => p.slot !== null)
    .sort((a, b) => a.slot.at - b.slot.at);
}

/** Ключ доби в місцевому часі: календар малюється в тому ж часі, що й живуть. */
export const dayKey = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};
