import type { StepKey, StepStatus } from "@/shared/api";

/**
 * Кроки пайплайну.
 *
 * Порядок і назви — знання про предметну область, а не про верстку, тож вони
 * лежать тут, а не в компонентах, які їх малюють.
 */

export const STEP_ORDER: readonly StepKey[] = [
  "script",
  "voice",
  "music",
  "assets",
  "scenes",
  "render",
  "thumb",
] as const;

export const STEP_TITLES: Record<StepKey, string> = {
  script: "Сценарій",
  voice: "Озвучка",
  music: "Музична підкладка",
  assets: "Розкладка ассетів",
  scenes: "Сцени Remotion",
  render: "Рендер",
  thumb: "Мініатюра",
};

const STATUS_LABELS: Record<StepStatus, string> = {
  pending: "у черзі",
  running: "працює",
  waiting: "чекає підтвердження",
  awaiting_input: "чекає на вибір",
  done: "готово",
  failed: "помилка",
  skipped: "пропущено",
};

export const stepStatusLabel = (status: StepStatus) => STATUS_LABELS[status] ?? status;

/** Крок відпрацював і показує результат — байдуже, з паузою чи без. */
export const hasResult = (status: StepStatus) => status === "waiting" || status === "done";

/** Крок стоїть і чекає людину. */
export const isBlocked = (status: StepStatus) =>
  status === "waiting" || status === "awaiting_input";
