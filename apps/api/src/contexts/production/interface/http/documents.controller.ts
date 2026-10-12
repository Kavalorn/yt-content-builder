import { Body, Controller, HttpCode, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { ResearchDocText } from "@ycb/contracts";
import { DOCUMENT_MAX_BYTES, DocumentError, documentText } from "../../../../platform/documents/document-text";
import { bad } from "../../../../platform/http/errors";
import { upload } from "../../../../platform/http/request";
import { errorMessage } from "./http-failure";

/** Довше ім'я файлу — уже не ім'я. */
const NAME_MAX = 200;

/**
 * Звіт дослідження для нового відео: файл → текст.
 *
 * Сервер файл не зберігає — лише віддає текст формі. Далі той живе в чернетці
 * й приходить назад разом із задачею: так само, як вставлений текст озвучки.
 */
@Controller("api/documents")
export class DocumentsController {
  @Post("text")
  @HttpCode(200)
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: DOCUMENT_MAX_BYTES } }))
  async text(@UploadedFile() file?: Express.Multer.File, @Body() body?: { name?: unknown }): Promise<ResearchDocText> {
    const got = upload(file);
    if (!got) throw bad("файлу немає");
    // Ім'я — окремим полем: multer читає кирилицю в імені файлу як latin1.
    const name = (typeof body?.name === "string" && body.name.trim() ? body.name.trim() : got.name).slice(0, NAME_MAX);
    try {
      const doc = await documentText({ ...got, name });
      return { name, kind: doc.kind, title: doc.title, text: doc.text, clipped: doc.clipped };
    } catch (error) {
      throw bad(errorMessage(error), error instanceof DocumentError ? 400 : 500);
    }
  }
}
