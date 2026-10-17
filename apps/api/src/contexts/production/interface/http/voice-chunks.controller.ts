import { Controller, Get, HttpCode, Param, Post } from "@nestjs/common";
import { VoiceActionsService } from "../../application/actions/voice-actions.service";
import { JobViews } from "../../application/views/job-views.service";
import { httpFailure } from "./http-failure";

/** Чанки озвучки задачі: список для прослуховування й новий дубль одного з них. */
@Controller("api/jobs/:id/voice/chunks")
export class VoiceChunksController {
  constructor(
    private readonly voice: VoiceActionsService,
    private readonly views: JobViews,
  ) {}

  @Get()
  async list(@Param("id") jobId: string) {
    try {
      return await this.voice.chunks(jobId);
    } catch (error) {
      throw httpFailure(error, 500);
    }
  }

  /** Задача стає в чергу з кроку озвучки; відповідь — картка з кроком «у черзі». */
  @Post(":chunk")
  @HttpCode(200)
  regen(@Param("id") jobId: string, @Param("chunk") chunk: string) {
    try {
      this.voice.regen(jobId, chunk);
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }
}
