import { Injectable } from "@nestjs/common";
import type { SessionPage } from "@ycb/contracts";
import { CallLogRepository } from "../../domain/ports/call-log.port";
import { JobProfiles } from "../../domain/ports/job-profiles.port";
import { SessionTranscripts, type SessionPageRequest } from "../../domain/ports/session-transcripts.port";

/**
 * Стрічки лежать у `~/.claude`, поза керованими проєктами. Відкрити можна лише
 * ту, чий id знає наша база, — інакше читалась би будь-яка чужа розмова на машині.
 */
@Injectable()
export class SessionTranscriptService {
  constructor(
    private readonly jobProfiles: JobProfiles,
    private readonly callLog: CallLogRepository,
    private readonly transcripts: SessionTranscripts,
  ) {}

  isKnown(sessionId: string): boolean {
    return this.jobProfiles.knowsSession(sessionId) || this.callLog.hasSession(sessionId);
  }

  read(sessionId: string, request: SessionPageRequest): Promise<SessionPage | null> {
    return this.transcripts.read(sessionId, request);
  }

  locate(sessionId: string): Promise<string | null> {
    return this.transcripts.locate(sessionId);
  }
}
