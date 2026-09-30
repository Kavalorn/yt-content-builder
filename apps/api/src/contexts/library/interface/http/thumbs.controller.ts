import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import type { ThumbTemplates } from "@ycb/contracts";
import { FileInterceptor } from "@nestjs/platform-express";
import path from "node:path";
import { bad } from "../../../../platform/http/errors";
import { upload } from "../../../../platform/http/request";
import { IMAGE_EXTS, IMAGE_MAX_BYTES } from "../../../../platform/upload";
import { ImageLabService, type ImageLabInput, type ImageLabLibraryInput } from "../../application/image-lab.service";
import { ThumbTemplateService } from "../../application/thumb-template.service";
import { ThumbRefDirectory } from "../../infrastructure/thumb-refs/thumb-ref.directory";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Відмова правил — 400 з їхнім текстом, а не 500. */
const guarded = <T>(work: () => T): T => {
  try {
    return work();
  } catch (error) {
    throw bad(message(error));
  }
};

@Controller("api/thumbs")
export class ThumbsController {
  constructor(
    private readonly refs: ThumbRefDirectory,
    private readonly lab: ImageLabService,
    private readonly templates: ThumbTemplateService,
  ) {}

  // ── шаблони кроку мініатюри ──────────────────────────────────────────────

  @Get("templates")
  listTemplates(): ThumbTemplates {
    return this.templates.state();
  }

  @Post("templates")
  @HttpCode(200)
  createTemplate(@Body() body: unknown): ThumbTemplates {
    return guarded(() => this.templates.create(body));
  }

  @Put("templates/:id")
  updateTemplate(@Param("id") id: string, @Body() body: unknown): ThumbTemplates {
    return guarded(() => this.templates.update(id, body));
  }

  @Delete("templates/:id")
  removeTemplate(@Param("id") id: string): ThumbTemplates {
    return guarded(() => this.templates.remove(id));
  }

  /** Шаблон за замовчуванням каналу (без `channel` — обраного) і перевірка напису Клодом у режимі `авто`. */
  @Patch("templates")
  configureTemplates(
    @Body() body: { channel?: unknown; defaultId?: unknown; claudeCheck?: unknown },
  ): ThumbTemplates {
    return guarded(() => this.templates.configure(body ?? {}));
  }

  @Get("refs")
  listRefs() {
    return this.refs.list();
  }

  @Post("refs")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  async addRef(@UploadedFile() uploaded?: Express.Multer.File) {
    const file = upload(uploaded);
    if (!file) throw bad("потрібен файл у полі file");
    if (!IMAGE_EXTS.includes(path.extname(file.name).toLowerCase())) {
      throw bad(`еталон має бути ${IMAGE_EXTS.join(", ")}`);
    }
    if (file.size > IMAGE_MAX_BYTES) throw bad("файл більший за 25 МБ");

    try {
      await this.refs.save(file);
    } catch (error) {
      throw bad(message(error));
    }
    return this.refs.list();
  }

  @Delete("refs/:name")
  async dropRef(@Param("name") name: string) {
    if (!(await this.refs.remove(name))) throw bad("немає такого еталона", 404);
    return this.refs.list();
  }

  // ── пісочниця моделей OpenRouter ─────────────────────────────────────────

  /** `?refresh=1` — перечитати каталог, не чекаючи години. */
  @Get("lab/models")
  labModels(@Query("refresh") refresh?: string) {
    return this.lab.models(refresh === "1");
  }

  /** Модель — у тілі: у її ідентифікаторі є скісна риска. */
  @Put("lab/favorites")
  favorite(@Body() body: { model?: string; on?: boolean }) {
    if (!body?.model) throw bad("не вказано модель");
    return this.lab.setFavorite(body.model, body.on !== false);
  }

  @Get("lab")
  labStatus() {
    return this.lab.status();
  }

  /** Платний виклик: сервер його лише ставить у роботу й одразу віддає стан. */
  @Post("lab")
  @HttpCode(200)
  startLab(@Body() body: ImageLabInput) {
    try {
      return this.lab.start(body ?? {});
    } catch (error) {
      throw bad(message(error));
    }
  }

  /** Що з бібліотеки піде з цим промптом — до прогону; нічого не малює й не коштує. */
  @Post("lab/library")
  @HttpCode(200)
  async labLibrary(@Body() body: ImageLabLibraryInput) {
    try {
      return await this.lab.libraryPreview(body ?? {});
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete("lab")
  cancelLab() {
    return this.lab.cancel();
  }

  @Get("lab/gallery")
  labGallery(@Query("model") model?: string) {
    return this.lab.gallery(model || undefined);
  }
}
