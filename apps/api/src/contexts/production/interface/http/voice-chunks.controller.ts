import { Body, Controller, Get, HttpCode, Param, Post, Put } from "@nestjs/common";
import { VoiceActionsService } from "../../application/actions/voice-actions.service";
import { JobViews } from "../../application/views/job-views.service";
import { httpFailure } from "./http-failure";

/** Чанки озвучки задачі: список для прослуховування, правка тексту й нові дублі — одного, змінених і відмічених чи всіх. */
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

  /** Уся озвучка наново: кожен чанк — новим дублем. Відповідь — картка з кроком «у черзі». */
  @Post()
  @HttpCode(200)
  regenAll(@Param("id") jobId: string) {
    return this.act(jobId, () => this.voice.regenAll(jobId));
  }

  /**
   * Змінені й відмічені галочкою фрагменти — новими дублями одним прогоном.
   * «marked»-маршрути оголошено раніше за `:chunk`: інакше «marked» став би номером чанка.
   */
  @Post("marked")
  @HttpCode(200)
  regenMarked(@Param("id") jobId: string, @Body() body: { takes?: unknown } | undefined) {
    return this.act(jobId, () => this.voice.regenMarked(jobId, body?.takes));
  }

  /** Галочки на фрагментах — увесь список відмічених; порожній знімає всі. */
  @Put("marked")
  @HttpCode(200)
  mark(@Param("id") jobId: string, @Body() body: { chunks?: unknown } | undefined) {
    return this.act(jobId, () => this.voice.mark(jobId, body?.chunks));
  }

  /** Новий дубль чанка (`takes` — скільки); відповідь — картка з кроком «у черзі». */
  @Post(":chunk")
  @HttpCode(200)
  regen(@Param("id") jobId: string, @Param("chunk") chunk: string, @Body() body: { takes?: unknown } | undefined) {
    return this.act(jobId, () => this.voice.regen(jobId, chunk, body?.takes));
  }

  /** Поставити в склейку інший дубль чанка — без генерації; відповідь — картка з кроком «у черзі». */
  @Post(":chunk/take")
  @HttpCode(200)
  chooseTake(@Param("id") jobId: string, @Param("chunk") chunk: string, @Body() body: { take?: unknown } | undefined) {
    return this.act(jobId, () => this.voice.chooseTake(jobId, chunk, body?.take));
  }

  /** Новий текст фрагмента — у сценарій; звук лишається старим до переозвучки. */
  @Put(":chunk")
  @HttpCode(200)
  async edit(@Param("id") jobId: string, @Param("chunk") chunk: string, @Body() body: { text?: unknown } | undefined) {
    try {
      await this.voice.editChunk(jobId, chunk, body?.text);
    } catch (error) {
      throw httpFailure(error, 500);
    }
    return this.views.payload(jobId);
  }

  private act(jobId: string, action: () => void) {
    try {
      action();
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }
}
