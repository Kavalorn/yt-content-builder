import { closeInterruptedSteps, listJobs, setJobStatus } from "./db";
import { publish, publishStateChange } from "./events";
import { runJob } from "./pipeline/run";
import { singleton } from "./singleton";

/**
 * Один воркер на весь сервер.
 *
 * Не тому, що так простіше, а тому, що видеокарта одна: озвучка тримає 4 ГБ,
 * ACE-Step пікує на 4.6 ГБ, а всього на 3060 Ti їх вісім. Два завдання паралельно
 * означали б OOM посеред години генерації, тож черга суворо послідовна.
 *
 * «Один» тут — один на ПРОЦЕС, а не на примірник модуля: гаряче перезавантаження
 * дало б другу чергу з порожнім «зараз працює», і послідовність, заради якої все
 * це написано, трималась би лише до першої правки коду.
 */

const q = singleton("queue", () => ({
  ids: [] as string[],
  controllers: new Map<string, AbortController>(),
  current: null as string | null,
  pumping: false,
}));

export function currentJob(): string | null {
  return q.current;
}

export function queued(): string[] {
  return [...q.ids];
}

/** Задача вже в роботі або чекає своєї черги — другий раз ставити нікуди. */
export const inFlight = (jobId: string): boolean =>
  q.current === jobId || q.ids.includes(jobId);

export function enqueue(jobId: string) {
  if (inFlight(jobId)) return;
  q.ids.push(jobId);
  setJobStatus(jobId, "pending");
  publishStateChange(jobId);
  void pump();
}

export function cancel(jobId: string) {
  const idx = q.ids.indexOf(jobId);
  if (idx >= 0) q.ids.splice(idx, 1);

  const controller = q.controllers.get(jobId);
  if (controller) {
    controller.abort();
    return;
  }

  setJobStatus(jobId, "cancelled");
  publishStateChange(jobId);
}

async function pump() {
  if (q.pumping) return;
  q.pumping = true;

  try {
    while (q.ids.length > 0) {
      const jobId = q.ids.shift()!;
      const controller = new AbortController();

      q.current = jobId;
      q.controllers.set(jobId, controller);

      try {
        await runJob(jobId, controller.signal);
      } catch (err) {
        // Сюди падає тільки те, чого runJob не спіймав сам — тобто справжня
        // несподіванка. Задача має лишитись у видимому «failed», а не зависнути.
        const message = (err as Error).message ?? String(err);
        publish(jobId, null, `непередбачена помилка: ${message}`, "error");
        setJobStatus(jobId, "failed", message);
        publishStateChange(jobId);
      } finally {
        q.controllers.delete(jobId);
        q.current = null;
      }
    }
  } finally {
    q.pumping = false;
  }
}

/**
 * Після перезапуску сервера задачі, які були в роботі, лишились у статусі
 * `running` — процесів під ними вже немає. Повертаємо їх у чергу: кроки самі
 * розберуться, що вже зроблено, за артефактами на диску.
 *
 * Гаряче перезавантаження — не перезапуск: воно теж заводить сюди, але крок під
 * задачею при цьому живий. Тому те, що вже в роботі, пропускаємо мовчки — і без
 * другого прогону, і без рядка «сервер перезапустився» на кожну правку коду.
 */
export function resumeInterrupted() {
  // Спершу дорахувати те, що вбитий процес не встиг записати, — інакше час
  // перерваного кроку зникне, а лічильник у картці піде з нуля.
  closeInterruptedSteps();

  for (const job of listJobs()) {
    if (job.status !== "running" && job.status !== "pending") continue;
    if (inFlight(job.id)) continue;
    publish(job.id, null, "сервер перезапустився — продовжую з першого незавершеного кроку");
    enqueue(job.id);
  }
}
