import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import type { AssetProbeHit, AssetSet } from "@ycb/contracts";
import { FileInterceptor } from "@nestjs/platform-express";
import path from "node:path";
import { bad } from "../../../../platform/http/errors";
import { upload } from "../../../../platform/http/request";
import { IMAGE_MAX_BYTES, type Upload } from "../../../../platform/upload";
import { AssetLibraryService } from "../../application/asset-library.service";

/** Що береться в набір: те, що покаже і Remotion, і (SVG — копією) модель картинок. */
const ASSET_EXTS = [".svg", ".png", ".jpg", ".jpeg", ".webp"];
const PROBE_MAX = 200_000;

/** Файл із форми, придатний у набір: картинка, яку бере Remotion, не більша за 25 МБ. */
function assetUpload(uploaded: Express.Multer.File | undefined): Upload {
  const file = upload(uploaded);
  if (!file) throw bad("потрібен файл у полі file");
  if (!ASSET_EXTS.includes(path.extname(file.name).toLowerCase())) {
    throw bad(`файл набору має бути ${ASSET_EXTS.join(", ")}`);
  }
  if (file.size > IMAGE_MAX_BYTES) throw bad("файл більший за 25 МБ");
  return file;
}

/** Відмова правил — 400 з їхнім текстом, а не 500. */
async function guarded<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw bad(error instanceof Error ? error.message : String(error));
  }
}

@Controller("api/library")
export class LibraryController {
  constructor(private readonly library: AssetLibraryService) {}

  @Get()
  list(): Promise<AssetSet[]> {
    return this.library.list();
  }

  @Post()
  @HttpCode(200)
  create(@Body() body: unknown): Promise<AssetSet[]> {
    return guarded(() => this.library.create(body));
  }

  /** Що знайшлося б у тексті — перевірка назв до справжнього відео. */
  @Post("probe")
  @HttpCode(200)
  probe(@Body() body: { text?: unknown }): Promise<AssetProbeHit[]> {
    const text = typeof body?.text === "string" ? body.text.slice(0, PROBE_MAX) : "";
    return this.library.probe(text);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() body: unknown): Promise<AssetSet[]> {
    return guarded(() => this.library.update(id, body));
  }

  @Delete(":id")
  remove(@Param("id") id: string): Promise<AssetSet[]> {
    return guarded(() => this.library.remove(id));
  }

  @Post(":id/files")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  addFile(@Param("id") id: string, @UploadedFile() uploaded?: Express.Multer.File): Promise<AssetSet[]> {
    const file = assetUpload(uploaded);
    return guarded(() => this.library.addFile(id, file));
  }

  /** Свій файл на місце наявного: назви лишаються, ім'я — теж, хіба з іншим розширенням. */
  @Post(":id/files/:name/replace")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  replaceFile(
    @Param("id") id: string,
    @Param("name") name: string,
    @UploadedFile() uploaded?: Express.Multer.File,
  ): Promise<AssetSet[]> {
    const file = assetUpload(uploaded);
    return guarded(() => this.library.replaceFile(id, name, file));
  }

  @Post(":id/files/:name/replace/url")
  @HttpCode(200)
  replaceFileFromUrl(
    @Param("id") id: string,
    @Param("name") name: string,
    @Body() body: { url?: unknown; name?: unknown },
  ): Promise<AssetSet[]> {
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    if (!url) throw bad("потрібна адреса картинки в полі url");
    const hint = typeof body?.name === "string" ? body.name : "";
    return guarded(() => this.library.replaceFileFromUrl(id, name, url, hint, IMAGE_MAX_BYTES));
  }

  /** Картинка, перетягнута зі сторінки в браузері, — сервер забирає її за адресою. */
  @Post(":id/files/url")
  @HttpCode(200)
  addFileFromUrl(@Param("id") id: string, @Body() body: { url?: unknown; name?: unknown }): Promise<AssetSet[]> {
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    if (!url) throw bad("потрібна адреса картинки в полі url");
    const hint = typeof body?.name === "string" ? body.name : "";
    return guarded(() => this.library.addFileFromUrl(id, url, hint, IMAGE_MAX_BYTES));
  }

  /** Назви файлу; порожній список — назад до назв з імені файлу. */
  @Put(":id/files/:name")
  setAliases(
    @Param("id") id: string,
    @Param("name") name: string,
    @Body() body: { aliases?: unknown },
  ): Promise<AssetSet[]> {
    return guarded(() => this.library.setAliases(id, name, body?.aliases ?? []));
  }

  /** Теги файлу для пошуку на сторінці; порожній список — без тегів. */
  @Put(":id/files/:name/tags")
  setTags(@Param("id") id: string, @Param("name") name: string, @Body() body: { tags?: unknown }): Promise<AssetSet[]> {
    return guarded(() => this.library.setLabels(id, name, "tags", body?.tags ?? []));
  }

  /** Категорії файлу («brainrot», «класика»); порожній список — без категорій. */
  @Put(":id/files/:name/categories")
  setCategories(
    @Param("id") id: string,
    @Param("name") name: string,
    @Body() body: { categories?: unknown },
  ): Promise<AssetSet[]> {
    return guarded(() => this.library.setLabels(id, name, "categories", body?.categories ?? []));
  }

  @Delete(":id/files/:name")
  removeFile(@Param("id") id: string, @Param("name") name: string): Promise<AssetSet[]> {
    return guarded(() => this.library.removeFile(id, name));
  }
}
