import { Body, Controller, Delete, Get, HttpCode, Param, Post } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { DraftLabels } from "../../domain/draft";
import { DraftRepository } from "../../infrastructure/persistence/draft.repository";

/**
 * Незакінчені форми нового відео — не задача: нічого не запускає й не займає.
 * Вміст знає форма; сервер читає лише підпис для списку.
 */
@Controller("api/drafts")
export class DraftsController {
  constructor(private readonly drafts: DraftRepository) {}

  @Get()
  list() {
    return this.drafts.list();
  }

  @Post()
  @HttpCode(200)
  save(@Body() body: { id?: string | null; body?: unknown }) {
    if (!body?.body || typeof body.body !== "object" || Array.isArray(body.body)) throw bad("чернетка має бути об'єктом");
    const { title, hint } = DraftLabels.of(body.body as Record<string, unknown>);
    // Рядок без жодної ознаки у списку нема за чим упізнати.
    if (!title && !hint) throw bad("у формі порожньо — нема чого зберігати");
    return this.drafts.save({ id: body.id ?? null, title, hint, body: body.body });
  }

  @Get(":id")
  show(@Param("id") id: string) {
    const draft = this.drafts.get(id);
    if (!draft) throw bad("чернетки немає", 404);
    const { body_json, ...row } = draft;
    return { ...row, body: JSON.parse(body_json) as unknown };
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    if (!this.drafts.delete(id)) throw bad("чернетки немає", 404);
    return { ok: true };
  }
}
