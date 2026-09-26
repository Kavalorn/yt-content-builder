/**
 * Контекст виробництва — ядро: задача та її шлях від назви до відео на каналі.
 *
 * Вісім кроків, черга зі смугами, журнал, прогноз часу, прибирання за собою.
 * Решта контекстів або постачають йому вміння (моделі, важкі рушії,
 * бібліотека), або живуть із його результату (публікація).
 *
 * Назовні віддається рівно те, що потрібно сусідам: підняти перервані задачі
 * на старті, стати в чергу, написати в журнал. Таблиці задач, кроків і подій
 * лишаються приватними — до них ходять тільки звідси.
 */

export {
  cancel,
  cancelChore,
  choreInFlight,
  choreSlot,
  enqueue,
  enqueueChore,
  inFlight,
  isRunning,
  currentJob,
  queued,
  resumeInterrupted,
  slotOf,
  stopStep,
} from "./application/queue";

/**
 * Догін кроків у задачах, створених до появи нового ключа.
 *
 * Стоїть поруч із `resumeInterrupted`, бо це теж робота старту: одноразове
 * вирівнювання бази під нинішній список кроків.
 */
export { backfillSteps } from "./infrastructure/persistence/jobs.repository";

export { publish, publishStateChange, publishLive, subscribe } from "./application/journal";

export { STOPPED_BY_HAND } from "./application/pipeline/run";

export { estimate, estimateJob, type Estimate, type StepStat } from "./application/estimate";

/**
 * Розбір артефактів прогону.
 *
 * Це домен виробництва: формати `timeline.csv` і `.toon` народились тут і
 * тримаються на домовленості «один блок сценарію = один чанк озвучки = один
 * акт». Картка публікації читає ті самі файли, щоб скласти розділи опису, —
 * тому розбір віддається назовні, а не переписується вдруге.
 */
export { parseTimelineCsv, type Act } from "./domain/parse/timings";
export { parseToon } from "./domain/parse/toon";
export { splitSources, type Source } from "./domain/parse/sources";

export {
  addCost,
  setStepArtifacts,
  getJob,
  getState,
  getStep,
  jobKnowsSession,
  listJobs,
  listSteps,
  patchState,
  resolveProfile,
  ensureSession,
  trackUsage,
  retargetTrack,
  type Job,
  type JobState,
  type JobStep,
  type SessionPhase,
} from "./infrastructure/persistence/jobs.repository";

/**
 * Відео й канали.
 *
 * Канали живуть у публікації, а відео — тут; цими двома функціями публікація
 * питає, скільки відео в кожного каналу, і віддає каналу задачі, заведені,
 * поки жодного каналу ще не було.
 */
export { adoptUnbound, jobsPerChannel } from "./infrastructure/persistence/jobs.repository";

/**
 * Відео-аппи.
 *
 * Аппу обирає канал, а живе вона тут: сцени, озвучка й рендер лежать у її
 * теці, і лише виробництво знає, як ця тека влаштована. Публікація питає,
 * чи годиться тека каналу в аппи, картка — з якої теки кликати модель.
 */
export {
  appOfJob,
  appProblem,
  knownAppRoots,
} from "./application/video-apps";

export { ProductionModule } from "./production.module";
export { ProductionPortsModule } from "./production-ports.module";
