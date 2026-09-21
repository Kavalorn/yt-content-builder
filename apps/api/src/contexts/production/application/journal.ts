import { addEvent, type JobEvent, type LogLevel } from "../infrastructure/persistence/jobs.repository";
import type { LiveCall } from "../../assistant/public-api";
import { singleton } from "../../../platform/singleton";

/**
 * Журнал і жива стрічка — одне й те саме джерело.
 *
 * Кожна подія спершу лягає в базу, і лише потім розходиться підписникам. Порядок
 * саме такий, бо вкладка може відкритись посеред двогодинної озвучки: тоді UI
 * добирає історію з бази за `id`, а далі йде потоком, і жоден рядок не губиться
 * на межі між «що вже було» і «що приходить зараз».
 */

type Listener = (event: JobEvent) => void;

// Одна мапа на процес: підписник, що прийшов до гарячого перезавантаження,
// має чути й те, що публікується після нього.
const listeners = singleton("events.listeners", () => new Map<string, Set<Listener>>());

export function subscribe(jobId: string, listener: Listener): () => void {
  let set = listeners.get(jobId);
  if (!set) {
    set = new Set();
    listeners.set(jobId, set);
  }
  set.add(listener);

  return () => {
    set!.delete(listener);
    if (set!.size === 0) listeners.delete(jobId);
  };
}

export function publish(
  jobId: string,
  stepKey: string | null,
  message: string,
  level: LogLevel = "info",
): JobEvent {
  const event = addEvent(jobId, stepKey, message, level);
  for (const listener of listeners.get(jobId) ?? []) {
    try {
      listener(event);
    } catch {
      /* мертвий сокет не має валити крок, який його породив */
    }
  }
  return event;
}

/** Сигнал «стан задачі змінився» — UI перечитує картку кроків. */
export function publishStateChange(jobId: string) {
  for (const listener of listeners.get(jobId) ?? []) {
    try {
      listener({
        id: -1,
        job_id: jobId,
        step_key: null,
        ts: Date.now(),
        level: "state",
        message: "",
      });
    } catch {
      /* ignore */
    }
  }
}

/**
 * Знімок виклику, що триває. У базу не пишеться навмисно.
 *
 * Він приходить двічі на секунду, і зберігати це означало б залити журнал
 * тисячами рядків, які застаріють за мить. Хто відкрив вкладку посеред виклику,
 * добере поточний стан із `GET /api/jobs/:id/live`, а далі піде потоком.
 *
 * `null` означає «виклик завершився» — рядок у інтерфейсі має зникнути, а не
 * застигнути на останньому лічильнику.
 */
export function publishLive(jobId: string, live: LiveCall | null) {
  for (const listener of listeners.get(jobId) ?? []) {
    try {
      listener({
        id: -1,
        job_id: jobId,
        step_key: live?.stepKey ?? null,
        ts: Date.now(),
        level: "live",
        message: live ? JSON.stringify(live) : "",
      });
    } catch {
      /* ignore */
    }
  }
}
