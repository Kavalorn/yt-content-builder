import type { JobStatus, Lane, QueueSlot } from "@/shared/api";

const LABELS: Record<JobStatus, string> = {
  pending: "у черзі",
  running: "працює",
  waiting: "чекає на вас",
  done: "готово",
  failed: "помилка",
  cancelled: "скасовано",
};

export const jobStatusLabel = (status: JobStatus) => LABELS[status] ?? status;

/** Задачу ще можна зупинити. */
export const isLive = (status: JobStatus) => status === "running" || status === "pending";

/**
 * Як називається черга, у якій стоїть задача.
 *
 * Смуга названа не кроком, а очікуванням: «черга рендеру» одразу каже, що
 * попереду години чужого відео, тоді як «у черзі» на трьох задачах поспіль не
 * каже нічого — а смуг тепер три, і в кожній це різний час.
 */
const LANE_LABELS: Record<Lane, string> = {
  main: "у черзі",
  render: "у черзі на рендер",
  tail: "у черзі на публікацію",
};

export const laneLabel = (lane: Lane) => LANE_LABELS[lane];

/** Рядок «у черзі на рендер · 2-й»; `null` — задача нікуди не стоїть. */
export function queueLabel(slot: QueueSlot | null | undefined): string | null {
  if (!slot || slot.place === 0) return null;
  return `${LANE_LABELS[slot.lane]} · ${slot.place}-й`;
}
