import type { StepKey, StepStatus, ThumbMode } from "@/shared/api";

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
  "publish",
] as const;

export const STEP_TITLES: Record<StepKey, string> = {
  script: "Сценарій",
  voice: "Озвучка",
  music: "Музична підкладка",
  assets: "Розкладка ассетів",
  scenes: "Сцени Remotion",
  render: "Рендер",
  thumb: "Мініатюра",
  publish: "Публікація",
};

/**
 * Ті самі кроки одним словом.
 *
 * Потрібні там, де на назву є десяток символів: значок у шапці й заголовок
 * вкладки, який Хром обрізає на середині. «Музична підкладка» там перетворює
 * рядок на трикрапку, тому поруч із повними іменами живуть короткі — але
 * поруч, а не замість: у списку кроків задачі повне ім'я точніше.
 */
export const STEP_SHORT: Record<StepKey, string> = {
  script: "Сценарій",
  voice: "Озвучка",
  music: "Музика",
  assets: "Ассети",
  scenes: "Сцени",
  render: "Рендер",
  thumb: "Мініатюра",
  publish: "Публікація",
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

/**
 * Кроки, які в режимі «підтвердити» питають ДО роботи.
 *
 * Список має збігатися з `GATED_STEPS` на сервері: там він вирішує, коли
 * спинити конвеєр, тут — коли намалювати кнопку запуску.
 */
export const GATED_STEPS: readonly StepKey[] = ["render"] as const;

/**
 * Крок стоїть перед роботою й чекає дозволу її почати.
 *
 * Відрізняється від паузи після роботи тим, що показувати нічого: результату
 * ще немає, є тільки ціна запуску.
 */
export const isStartGate = (step: {
  key: StepKey;
  status: StepStatus;
  started_ok: number;
}): boolean =>
  step.status === "awaiting_input" && step.started_ok === 0 && GATED_STEPS.includes(step.key);

/** Крок стоїть і чекає людину. */
export const isBlocked = (status: StepStatus) =>
  status === "waiting" || status === "awaiting_input";

/**
 * Крок ще в черзі, але робити з ним уже є що.
 *
 * Таких два, і обидва з тієї самої причини: те, що в них заповнюють, ні від
 * чого в конвеєрі не залежить. Мініатюра — картинка й промпт до неї; картка
 * публікації — назва, опис, теги й година виходу. І те, і те буває готове ще
 * до того, як почалась озвучка.
 *
 * Це не косметика: приглушений рядок означає «сюди зараз не можна», а сюди —
 * можна, і плутати ці два стани не варто.
 */
export const isOpenEarly = (
  _job: { thumb_mode: ThumbMode },
  step: { key: StepKey; status: StepStatus },
): boolean => (step.key === "thumb" || step.key === "publish") && step.status === "pending";

/** Чим підписати такий крок: у кожного своє «що тут уже можна». */
export const EARLY_HINT: Partial<Record<StepKey, string>> = {
  thumb: "у черзі — промпт чи картинку можна дати вже",
  publish: "у черзі — картку можна заповнити вже",
};
