import { Body, Controller, Delete, Get, HttpCode, Post, Put, Query } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { VoiceLabService, type VoiceLabInput, type VoicePartInput } from "../../application/voice-lab.service";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Пісочниця моделей мовлення OpenRouter — сторінка «Голос». */
@Controller("api/voice")
export class VoiceController {
  constructor(private readonly lab: VoiceLabService) {}

  /** `?refresh=1` — перечитати каталог, не чекаючи години. */
  @Get("models")
  models(@Query("refresh") refresh?: string) {
    return this.lab.models(refresh === "1");
  }

  /** Модель — у тілі: у її ідентифікаторі є скісна риска. */
  @Put("favorites")
  favorite(@Body() body: { model?: string; on?: boolean }) {
    if (!body?.model) throw bad("не вказано модель");
    return this.lab.setFavorite(body.model, body.on !== false);
  }

  /** Еталонні голоси каналу — для моделей, що клонують голос. */
  @Get("samples")
  samples() {
    return this.lab.voices();
  }

  @Get("lab")
  status() {
    return this.lab.status();
  }

  /** Платний виклик: сервер його лише ставить у роботу й одразу віддає стан. */
  @Post("lab")
  @HttpCode(200)
  async start(@Body() body: VoiceLabInput) {
    try {
      return await this.lab.start(body ?? {});
    } catch (error) {
      throw bad(message(error));
    }
  }

  /** Новий дубль однієї частини запису по частинах: `{take: шлях запису, part: номер}`. */
  @Post("lab/part")
  @HttpCode(200)
  async redoPart(@Body() body: VoicePartInput) {
    try {
      return await this.lab.redoPart(body ?? {});
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete("lab")
  cancel() {
    return this.lab.cancel();
  }

  @Get("lab/takes")
  takes(@Query("model") model?: string) {
    return this.lab.gallery(model || undefined);
  }
}
