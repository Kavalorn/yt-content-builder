import { Body, Controller, HttpCode, Param, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { upload } from "../../../../platform/http/request";
import { ThumbActionsService, type ThumbEdit } from "../../application/actions/thumb-actions.service";
import { JobViews } from "../../application/views/job-views.service";
import { httpFailure } from "./http-failure";

/**
 * Мініатюра: промпт, серія, вибір і тест; своя картинка головною чи
 * варіантом. Обмін варіанта з головною — у картці публікації, де видно й назву.
 */
@Controller("api/jobs/:id/thumb")
export class ThumbController {
  constructor(
    private readonly thumbs: ThumbActionsService,
    private readonly views: JobViews,
  ) {}

  @Post()
  @HttpCode(200)
  async edit(@Param("id") jobId: string, @Body() body: ThumbEdit) {
    return this.act(jobId, () => this.thumbs.edit(jobId, body ?? {}));
  }

  /** Черги не чекає: картинка ні від чого в конвеєрі не залежить. */
  @Post("upload")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  async uploadMain(@Param("id") jobId: string, @UploadedFile() file?: Express.Multer.File) {
    return this.act(jobId, () => this.thumbs.uploadMain(jobId, upload(file)));
  }

  @Post("variant")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  async uploadVariant(@Param("id") jobId: string, @UploadedFile() file?: Express.Multer.File) {
    return this.act(jobId, () => this.thumbs.uploadVariant(jobId, upload(file)));
  }

  /** Своя картинка для кадру — референсом моделі; що з нею робити, пишуть приміткою. */
  @Post("image")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  async uploadImage(@Param("id") jobId: string, @UploadedFile() file?: Express.Multer.File) {
    return this.act(jobId, () => this.thumbs.uploadImage(jobId, upload(file)));
  }

  private async act(jobId: string, action: () => Promise<void>) {
    try {
      await action();
    } catch (error) {
      throw httpFailure(error);
    }
    return this.views.payload(jobId);
  }
}
