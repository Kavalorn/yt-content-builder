import type { ClaudeCall, ProviderId } from "@ycb/contracts";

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

/** Рядок книги в тому вигляді, у якому його читає панель «куди пішли токени». */
export type CallLogRow = ClaudeCall & { job_id: string; resumed: number; provider: string };

/** Книга завершених викликів моделі: з неї рахується вартість відео. */
export abstract class CallLogRepository {
  abstract record(call: CallRecord): void;
  abstract listByJob(jobId: string): CallLogRow[];
  abstract hasSession(sessionId: string): boolean;
}
