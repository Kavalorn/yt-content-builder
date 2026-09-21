import { singleton } from "../../../platform/singleton";
import type { LiveCall } from "../domain/live-call";

/**
 * Знімок виклику, що триває, — по одному на задачу.
 *
 * Живе в пам'яті процесу й тільки там: правда про витрати приходить у кінці
 * виклику й лягає в книгу викликів, а це — оцінка на льоту, зібрана з
 * часткових подій потоку.
 */

const current = singleton("live.current", () => new Map<string, LiveCall>());

export const getLive = (jobId: string): LiveCall | null => current.get(jobId) ?? null;

export function setLive(call: LiveCall) {
  current.set(call.jobId, call);
}

export function clearLive(jobId: string) {
  current.delete(jobId);
}
