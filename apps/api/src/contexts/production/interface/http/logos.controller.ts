import { Body, Controller, HttpCode, Param, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { bad } from "../../../../platform/http/errors";
import { upload } from "../../../../platform/http/request";
import { IMAGE_MAX_BYTES } from "../../../../platform/upload";
import { LogoActionsService } from "../../application/actions/logo-actions.service";
import { JobViews } from "../../application/views/job-views.service";
import { httpFailure } from "./http-failure";

/**
 * Знаки брендів зі звіту кроку «Розкладка ассетів»: шукати інші й ставити
 * свої. Список пошуків і закриття — у бібліотеки (`/api/library/logo-hunts?job=`):
 * звіту кроку вони не чіпають.
 */
@Controller("api/jobs/:id/logos")
export class LogosController {
  constructor(
    private readonly logos: LogoActionsService,
    private readonly views: JobViews,
  ) {}

  @Post("hunts")
  @HttpCode(200)
  async start(@Param("id") jobId: string, @Body() body: { brands?: unknown; note?: unknown }) {
    try {
      return await this.logos.start(jobId, body);
    } catch (error) {
      throw httpFailure(error);
    }
  }

  @Post("hunts/:hunt/apply")
  @HttpCode(200)
  async apply(
    @Param("id") jobId: string,
    @Param("hunt") huntId: string,
    @Body() body: { picks?: unknown; again?: unknown; note?: unknown },
  ) {
    try {
      return await this.logos.apply(jobId, huntId, body);
    } catch (error) {
      throw httpFailure(error);
    }
  }

  /** Свій файл (поле `file`) на місце знаку бренду `brand`. */
  @Post("replace")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  async replace(
    @Param("id") jobId: string,
    @Body() body: { brand?: unknown },
    @UploadedFile() uploaded?: Express.Multer.File,
  ) {
    const file = upload(uploaded);
    if (!file) throw bad("потрібен файл у полі file");
    if (file.size > IMAGE_MAX_BYTES) throw bad("файл більший за 25 МБ");
    try {
      await this.logos.replace(jobId, body?.brand, file);
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }

  @Post("replace/url")
  @HttpCode(200)
  async replaceFromUrl(@Param("id") jobId: string, @Body() body: { brand?: unknown; url?: unknown; name?: unknown }) {
    try {
      await this.logos.replaceFromUrl(jobId, body);
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }
}
