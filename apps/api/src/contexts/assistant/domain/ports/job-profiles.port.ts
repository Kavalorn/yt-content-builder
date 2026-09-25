import type { Profile } from "@ycb/contracts";
import type { ProfileKey } from "../../../../platform/config";

/** Фаза, чия стрічка розмови продовжується між викликами. */
export type SessionPhase = "script" | "scenes";

/** Вибір моделі задачі та її стрічки розмов — належать виробництву. */
export abstract class JobProfiles {
  /** Без задачі — типовий профіль із конфігу. */
  abstract resolve(jobId: string | null, key: ProfileKey): Profile;
  abstract ensureSession(jobId: string, phase: SessionPhase): string;
  abstract sessionsEnabled(): boolean;
  abstract knowsSession(sessionId: string): boolean;
}
