import type { SessionPage } from "@ycb/contracts";

export type SessionPageRequest = { before?: number; limit?: number };

/** Стрічки розмов на диску: і Claude Code, і наші — для pi. */
export abstract class SessionTranscripts {
  abstract locate(sessionId: string): Promise<string | null>;
  abstract read(sessionId: string, request: SessionPageRequest): Promise<SessionPage | null>;
}
