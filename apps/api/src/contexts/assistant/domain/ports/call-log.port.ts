import type { ProviderId } from "@ycb/contracts";

/**
 * Книга викликів моделі.
 *
 * Рядок з'являється лише після вдалого виклику: обірваний нічого не коштував,
 * і сліду по собі лишати не має. З цієї ж книги рахується вартість відео й
 * звіт «куди пішли токени».
 */

export type CallRecord = {
  jobId: string;
  stepKey: string;
  label: string;
  sessionId: string | null;
  provider: ProviderId;
  model: string | null;
  durationMs: number;
  costUsd: number;
  numTurns: number;
  inTokens: number;
  outTokens: number;
  cacheWrite: number;
  cacheRead: number;
};

/** Рядок книги так, як його читає інтерфейс. */
export type CallRow = CallRecord & { id: number; ts: number };

export interface CallLog {
  record(call: CallRecord): void;
  list(jobId: string): CallRow[];
  /**
   * Чи ця стрічка розмови взагалі наша.
   *
   * Єдиний ключ, за яким переглядач стрічок погоджується відкрити файл у
   * `~/.claude`: без нього ендпоінт читав би будь-яку чужу розмову на машині.
   */
  knowsSession(sessionId: string): boolean;
}
