import { All, Controller, Param, Query, Res } from "@nestjs/common";
import type { SessionPage } from "@ycb/contracts";
import type { Response } from "express";
import { createReadStream } from "node:fs";
import { bad } from "../../../../platform/http/errors";
import { SessionTranscriptService } from "../../application/sessions/session-transcript.service";

const DEFAULT_LIMIT = 400;

@Controller("api/sessions")
export class SessionsController {
  constructor(private readonly sessions: SessionTranscriptService) {}

  @All(":sid")
  async page(
    @Param("sid") sessionId: string,
    @Query("before") before?: string,
    @Query("limit") limit?: string,
  ): Promise<SessionPage> {
    this.ensureKnown(sessionId);
    const page = await this.sessions.read(sessionId, {
      before: before === undefined ? undefined : Number(before),
      limit: Number(limit ?? DEFAULT_LIMIT),
    });
    if (!page) throw bad("стрічку не знайдено на диску", 404);
    return page;
  }

  @All(":sid/raw")
  async raw(@Param("sid") sessionId: string, @Res() res: Response): Promise<void> {
    this.ensureKnown(sessionId);
    const file = await this.sessions.locate(sessionId);
    if (!file) throw bad("стрічку не знайдено на диску", 404);

    res.setHeader("content-type", "application/x-ndjson");
    createReadStream(file).pipe(res);
  }

  private ensureKnown(sessionId: string): void {
    if (!this.sessions.isKnown(sessionId)) throw bad("невідома сесія", 403);
  }
}
