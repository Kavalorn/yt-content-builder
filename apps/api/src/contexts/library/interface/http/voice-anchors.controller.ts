import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { bad } from "../../../../platform/http/errors";
import { upload } from "../../../../platform/http/request";
import { VOICE_UPLOAD_MAX_BYTES, VoiceAnchorsService } from "../../application/voice-anchors.service";

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Голоси локальної озвучки — сторінка «Голос»; кожна дія віддає повний список. */
@Controller("api/voice/anchors")
export class VoiceAnchorsController {
  constructor(private readonly anchors: VoiceAnchorsService) {}

  @Get()
  list() {
    return this.anchors.list();
  }

  /** Multipart: `file` — запис, `name` — ім'я голосу, `text` — що в записі сказано, слово в слово. */
  @Post()
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: VOICE_UPLOAD_MAX_BYTES } }))
  async add(
    @UploadedFile() uploaded?: Express.Multer.File,
    @Body() body?: { name?: unknown; text?: unknown; fileName?: unknown },
  ) {
    const file = upload(uploaded);
    if (!file) throw bad("потрібен запис у полі file");
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    // Ім'я файлу — окремим полем: multer читає кирилицю в ньому як latin1.
    const fileName = typeof body?.fileName === "string" && body.fileName ? body.fileName : file.name;
    try {
      return await this.anchors.add({ name, text, file: { ...file, name: fileName } });
    } catch (error) {
      throw bad(message(error));
    }
  }

  /** `name` — нове ім'я, `text` — виправлений текст запису; відсутнє лишається як є. */
  @Patch(":name")
  async edit(@Param("name") name: string, @Body() body?: { name?: unknown; text?: unknown }) {
    const to = typeof body?.name === "string" ? body.name.trim() : undefined;
    const text = typeof body?.text === "string" ? body.text.trim() : undefined;
    try {
      return await this.anchors.edit(name, { name: to, text });
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete(":name")
  async remove(@Param("name") name: string) {
    try {
      return await this.anchors.remove(name);
    } catch (error) {
      throw bad(message(error));
    }
  }
}
