import {
  getState,
  getStep,
  listJobs,
  patchState,
  setStepArtifacts,
  publishStateChange,
  type JobState,
} from "../../production/public-api";
import { readTokens, videoStatuses } from "../infrastructure/youtube/youtube-api";
import { logger } from "../../../platform/logging";

/**
 * Догнати YouTube там, де він перемкнув відео без нас.
 *
 * Відкладена публікація влаштована так, що ми свідомо кладемо на канал
 * ПРИХОВАНЕ відео з датою виходу: `publishAt` існує лише для `private`. У
 * призначену годину YouTube робить його публічним сам — і нікого про це не
 * повідомляє. Наш `publishStatus` записано один раз, у мить вивантаження, тож
 * без цього модуля він назавжди лишається словом «приватно» про відео, яке вже
 * тиждень дивляться.
 *
 * ПИТАЄМО ЛИШЕ ПРО ТЕ, ЩО МОГЛО ЗМІНИТИСЬ. Кандидат — відео, чия година вже
 * настала, а в нас воно досі не публічне. Щойно стан прочитано, кандидат зникає
 * назавжди, і наступні виклики не коштують нічого: список сам себе вичерпує.
 * Тому синхронізацію можна чіпляти до читання списку задач, не боячись, що
 * кожне оновлення екрана з'їдатиме квоту.
 *
 * `publishAt` НЕ СТИРАЄМО, хоч на каналі його вже й немає. Для нас це єдина
 * згадка про те, коли відео вийшло насправді: момент вивантаження (`publishedAt`)
 * може випереджати вихід на тижні, і календар публікацій, стерши дату, показав
 * би ролик не в тому дні, коли його побачили люди.
 */

/** Мінімум між зверненнями до Google, поки кандидати ще лишаються. */
const MIN_GAP_MS = 60_000;

let lastRun = 0;

type Overdue = { jobId: string; videoId: string; state: JobState };

/**
 * Відео, чия обіцяна година минула, а приватність у нас — досі не публічна.
 *
 * Читається з бази, без мережі: якщо кандидатів немає (звичайний випадок),
 * синхронізація не коштує навіть запиту.
 */
function overdue(now: number): Overdue[] {
  const due: Overdue[] = [];

  for (const job of listJobs()) {
    const state = JSON.parse(job.state_json) as JobState;
    if (!state.publishVideoId || !state.publishAt) continue;
    if (state.publishStatus === "public") continue;

    const at = Date.parse(state.publishAt);
    if (!Number.isFinite(at) || at > now) continue;

    due.push({ jobId: job.id, videoId: state.publishVideoId, state });
  }

  return due;
}

/**
 * Перечитати стан прострочених відео й записати справжню приватність.
 *
 * Повертає, скільком задачам це щось змінило. Помилки не ковтає — вирішувати,
 * чи вони фатальні, має той, хто викликав: для читання списку задач невдалий
 * похід у Google означає лише «показуємо, що знали», а не зламаний екран.
 */
export async function syncPublished(options: { force?: boolean } = {}): Promise<number> {
  // Без підключеного каналу питати нема кого й нічим.
  if (!readTokens()) return 0;

  const now = Date.now();
  const due = overdue(now);
  if (!due.length) return 0;

  // Затримка між спробами потрібна рівно для одного випадку: YouTube перемикає
  // відео не в ту саму секунду, і кілька хвилин після призначеної години воно
  // ще приватне. Без паузи кожне оновлення списку в цьому вікні било б у Google.
  if (!options.force && now - lastRun < MIN_GAP_MS) return 0;
  lastRun = now;

  const fresh = await videoStatuses(due.map((d) => d.videoId));

  let changed = 0;
  for (const { jobId, videoId } of due) {
    const real = fresh.get(videoId);
    // Відео на каналі немає — його прибрали руками. Затирати свій запис
    // здогадкою не можна: краще застаріле, ніж вигадане.
    if (!real) continue;

    const state = getState(jobId);
    if (real.privacyStatus === state.publishStatus) continue;

    patchState(jobId, { publishStatus: real.privacyStatus });

    // Панель публікації малює приватність з артефактів кроку, а не зі стану,
    // тож правити треба обидва — інакше список і картка розійдуться.
    const step = getStep(jobId, "publish");
    if (step) {
      const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
      setStepArtifacts(jobId, "publish", { ...artifacts, privacyStatus: real.privacyStatus });
    }

    publishStateChange(jobId);
    changed += 1;
  }

  return changed;
}

/**
 * Те саме, але для тих, кому важливіше віддати відповідь, ніж мати її свіжою.
 *
 * Читання списку задач не має падати через те, що Google не відповів.
 */
export async function syncPublishedQuietly(): Promise<void> {
  try {
    await syncPublished();
  } catch (error) {
    logger.error(`не вдалося перечитати стан відео на каналі: ${String(error)}`, undefined, "Publishing");
  }
}
