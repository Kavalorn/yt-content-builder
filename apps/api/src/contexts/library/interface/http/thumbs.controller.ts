import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import path from "node:path";
import {
  cancelThumbTest,
  listThumbRefs,
  removeThumbRef,
  saveThumbRef,
  startThumbTest,
  thumbBenchSnapshot,
  thumbBenchStatus,
} from "../../public-api";
import { bad } from "../../../../platform/http/errors";
import { IMAGE_EXTS, IMAGE_MAX_BYTES } from "../../../../platform/upload";
import { upload } from "../../../../platform/http/request";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

@Controller("api/thumbs")
export class ThumbsController {
  /**
   * Пісочниця мініатюр: та сама генерація, що в кроці 7, але без задачі.
   *
   * Розмір тут приходить у запиті, а не береться з конфігу, — це і є головна
   * різниця з кроком. POST не чекає картинок: він лише ставить прогін у спільну
   * з задачами чергу й одразу віддає стан.
   */
  @Get("bench")
  async bench() {
    return thumbBenchSnapshot();
  }

  @Post("bench")
  @HttpCode(200)
  startBench(@Body() body: { prompt?: string; count?: number; width?: number; height?: number }) {
    try {
      return startThumbTest(body ?? {});
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete("bench")
  cancelBench() {
    cancelThumbTest();
    return thumbBenchStatus();
  }

  /**
   * Еталони стилю мініатюр: список і завантаження.
   *
   * Ім'я файлу тут значуще: у промпт іде лише перша четвірка за абеткою, тому
   * завантаження зберігає назву, яку дали, а не вигадує свою.
   */
  @Get("refs")
  async refs() {
    return listThumbRefs();
  }

  @Post("refs")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file"))
  async addRef(@UploadedFile() uploaded?: Express.Multer.File) {
    const file = upload(uploaded);
    if (!file) throw bad("потрібен файл у полі file");

    const ext = path.extname(file.name).toLowerCase();
    if (!IMAGE_EXTS.includes(ext)) throw bad(`еталон має бути ${IMAGE_EXTS.join(", ")}`);
    if (file.size > IMAGE_MAX_BYTES) throw bad("файл більший за 25 МБ");

    try {
      await saveThumbRef(file);
    } catch (error) {
      throw bad(message(error));
    }
    return listThumbRefs();
  }

  @Delete("refs/:name")
  async dropRef(@Param("name") name: string) {
    if (!(await removeThumbRef(name))) throw bad("немає такого еталона", 404);
    return listThumbRefs();
  }
}
