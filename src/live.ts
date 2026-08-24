import type { StepKey } from "./config";
import { singleton } from "./singleton";

/**
 * Що модель робить прямо зараз.
 *
 * Журнал показує, який крок іде, але всередині кроку може годину тривати один
 * виклик Claude, і на екрані весь цей час нічого не змінюється. Тут лежить
 * знімок поточного виклику: яка модель, з яким рівнем міркування, чим саме вона
 * зараз зайнята і скільки токенів уже набігло.
 *
 * Знімок ефемерний — у базу не пишеться. Завершені виклики лягають у
 * `claude_calls`, і саме вони є правдою про витрати; тут же — оцінка на льоту,
 * зібрана з часткових подій потоку.
 *
 * Чого тут немає і не буде: тексту міркувань. Від старших моделей він і не
 * приходить — у `thinking_delta.thinking` порожній рядок, і в збереженій
 * стрічці на диску теж, — а від haiku приходить, але в знімку йому не місце:
 * знімок оновлюється двічі на секунду й має лишатись дрібним. Тому тут лише
 * кількість токенів, а сказане моделлю йде в журнал за галочкою.
 */

export type LivePhase = "starting" | "thinking" | "writing" | "tool" | "done";

export type LiveUsage = {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
  thinking: number;
};

export type LiveCall = {
  jobId: string;
  stepKey: StepKey;
  label: string;
  model: string | null;
  effort: string | null;
  sessionId: string | null;
  startedAt: number;
  phase: LivePhase;
  /** Інструмент, який виконується зараз, — щоб було видно, чим саме зайнята. */
  tool: string | null;
  turns: number;
  usage: LiveUsage;
};

const current = singleton("live.current", () => new Map<string, LiveCall>());

export const getLive = (jobId: string): LiveCall | null => current.get(jobId) ?? null;

export function setLive(call: LiveCall) {
  current.set(call.jobId, call);
}

export function clearLive(jobId: string) {
  current.delete(jobId);
}
