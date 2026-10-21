import { Body, Controller, HttpCode, Param, Post, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { AnyFilesInterceptor } from "@nestjs/platform-express";
import { upload } from "../../../../platform/http/request";
import { SceneActionsService, type FixInput } from "../../application/actions/scene-actions.service";
import { JobViews } from "../../application/views/job-views.service";
import { httpFailure } from "./http-failure";

/** Композиція сцен: прийняти як є або правка словами (JSON чи multipart зі знімком екрана). */
@Controller("api/jobs/:id/scenes")
export class ScenesController {
  constructor(
    private readonly scenes: SceneActionsService,
    private readonly views: JobViews,
  ) {}

  @Post("accept")
  @HttpCode(200)
  async accept(@Param("id") jobId: string) {
    try {
      await this.scenes.accept(jobId);
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }

  /** «Виправити» на збої: помилку кроку отримує модель із промптом лагодження. */
  @Post("repair")
  @HttpCode(200)
  async repair(@Param("id") jobId: string) {
    try {
      await this.scenes.requestRepair(jobId);
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }

  @Post()
  @HttpCode(200)
  @UseInterceptors(AnyFilesInterceptor())
  async fix(@Param("id") jobId: string, @Body() body: FixInput, @UploadedFiles() files: Express.Multer.File[] = []) {
    try {
      await this.scenes.requestFix(jobId, body, upload(files.find((f) => f.fieldname === "shot")));
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }
}
