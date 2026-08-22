import { closeInterruptedSteps, listJobs, setJobStatus } from "./db";
import { publish, publishStateChange } from "./events";
import { runJob } from "./pipeline/run";

/**
 * Один воркер на весь сервер.
 *
 * Не тому, що так простіше, а тому, що видеокарта одна: озвучка тримає 4 ГБ,
 * ACE-Step пікує на 4.6 ГБ, а всього на 3060 Ti їх вісім. Два завдання паралельно
 * означали б OOM посеред години генерації, тож черга суворо послідовна.
 */

const queue: string[] = [];
const controllers = new Map<string, AbortController>();
let current: string | null = null;
let pumping = false;

export function currentJob(): string | null {
  return current;
}

export function queued(): string[] {
  return [...queue];
}

export function enqueue(jobId: string) {
  if (current === jobId || queue.includes(jobId)) return;
  queue.push(jobId);
  setJobStatus(jobId, "pending");
  publishStateChange(jobId);
  void pump();
}

export function cancel(jobId: string) {
  const idx = queue.indexOf(jobId);
  if (idx >= 0) queue.splice(idx, 1);

  const controller = controllers.get(jobId);
  if (controller) {
    controller.abort();
    return;
  }

  setJobStatus(jobId, "cancelled");
  publishStateChange(jobId);
}

async function pump() {
  if (pumping) return;
  pumping = true;

  try {
    while (queue.length > 0) {
      const jobId = queue.shift()!;
      const controller = new AbortController();

      current = jobId;
      controllers.set(jobId, controller);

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
        controllers.delete(jobId);
        current = null;
      }
    }
  } finally {
    pumping = false;
  }
}

/**
 * Після перезапуску сервера задачі, які були в роботі, лишились у статусі
 * `running` — процесів під ними вже немає. Повертаємо їх у чергу: кроки самі
 * розберуться, що вже зроблено, за артефактами на диску.
 */
export function resumeInterrupted() {
  // Спершу дорахувати те, що вбитий процес не встиг записати, — інакше час
  // перерваного кроку зникне, а лічильник у картці піде з нуля.
  closeInterruptedSteps();

  for (const job of listJobs()) {
    if (job.status === "running" || job.status === "pending") {
      publish(job.id, null, "сервер перезапустився — продовжую з першого незавершеного кроку");
      enqueue(job.id);
    }
  }
}
