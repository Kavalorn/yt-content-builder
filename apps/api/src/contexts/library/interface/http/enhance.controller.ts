import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import type { EnhanceStartInput, MasteringSettings } from "@ycb/contracts";
import { FileInterceptor } from "@nestjs/platform-express";
import { bad } from "../../../../platform/http/errors";
import { upload } from "../../../../platform/http/request";
import { ENHANCE_UPLOAD_MAX_BYTES, VoiceEnhanceService } from "../../application/voice-enhance.service";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function guarded<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw bad(message(error));
  }
}

/** Пісочниця «Покращення голосу»: джерела, прогін через модель і збережені прогони. */
@Controller("api/enhance")
export class EnhanceController {
  constructor(private readonly lab: VoiceEnhanceService) {}

  @Get("models")
  models() {
    return this.lab.models();
  }

  @Get("sources")
  sources() {
    return this.lab.sources();
  }

  @Post("sources")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: ENHANCE_UPLOAD_MAX_BYTES } }))
  async addSource(@UploadedFile() uploaded?: Express.Multer.File, @Body() body?: { name?: unknown }) {
    const file = upload(uploaded);
    if (!file) throw bad("потрібен файл у полі file");
    // Ім'я — окремим полем: multer читає кирилицю в імені файлу як latin1.
    const name = typeof body?.name === "string" && body.name.trim() ? body.name.trim() : file.name;
    return guarded(() => this.lab.addSource({ ...file, name }));
  }

  /** Шлях — у запиті: у ньому скісні риски. */
  @Delete("sources")
  removeSource(@Query("path") file?: string) {
    if (!file) throw bad("потрібен параметр path");
    return guarded(() => this.lab.removeSource(file));
  }

  @Get("lab")
  status() {
    return this.lab.status();
  }

  /** Прогін іде на сервері; відповідь — одразу, зі станом. */
  @Post("lab")
  @HttpCode(200)
  start(@Body() body: EnhanceStartInput) {
    return guarded(() => this.lab.start(body ?? ({} as EnhanceStartInput)));
  }

  @Delete("lab")
  cancel() {
    return this.lab.cancel();
  }

  @Get("runs")
  runs() {
    return this.lab.runs();
  }

  /** Досчитати вирівняну гучність для прогону, що йшов без неї. */
  @Post("runs/:id/level")
  @HttpCode(200)
  levelRun(@Param("id") id: string) {
    return guarded(() => this.lab.levelRun(id));
  }

  /** «Студія»: мастеринг вирівняного звуку з чинними налаштуваннями. */
  @Post("runs/:id/master")
  @HttpCode(200)
  masterRun(@Param("id") id: string) {
    return guarded(() => this.lab.masterRun(id));
  }

  /** Еквалайзер під звук цього прогону — у налаштування мастерингу. */
  @Post("runs/:id/balance")
  @HttpCode(200)
  balanceRun(@Param("id") id: string) {
    return guarded(() => this.lab.balanceRun(id));
  }

  @Get("mastering")
  mastering() {
    return this.lab.masteringSettings();
  }

  @Put("mastering")
  setMastering(@Body() body: Partial<MasteringSettings>) {
    return guarded(() => this.lab.setMastering(body ?? {}));
  }

  @Delete("runs/:id")
  removeRun(@Param("id") id: string) {
    return guarded(() => this.lab.removeRun(id));
  }
}
