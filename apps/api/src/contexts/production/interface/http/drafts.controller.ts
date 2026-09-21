import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from "@nestjs/common";
import {
  deleteDraft,
  getDraft,
  listDrafts,
  saveDraft,
} from "../../infrastructure/persistence/jobs.repository";
import { bad } from "../../../../platform/http/errors";
import { draftLabels } from "./shared";

/**
 * Незакінчені форми нового відео.
 *
 * Окремим контролером, бо це не задача: чернетка нічого не запускає й нічого не
 * займає. Вміст її сервер не розбирає — що в тій формі, знає форма; виняток
 * лише підпис у списку, бо рядок дат не каже, котра чернетка про що.
 */
@Controller("api")
export class DraftsController {
  /*
   * Незакінчені форми нового відео.
   *
   * Вміст чернетки сервер не розбирає: що в тій формі — знає форма. Виняток —
   * підпис у списку: рядок дат, у якому не видно, котра чернетка про що, не
   * вартий того, щоб його зберігати.
   */
  @Get("drafts")
  drafts() {
    return listDrafts();
  }

  @Post("drafts")
  @HttpCode(200)
  saveDraft(@Body() body: { id?: string | null; body?: unknown }) {
    if (!body?.body || typeof body.body !== "object" || Array.isArray(body.body)) {
      throw bad("чернетка має бути об'єктом");
    }

    const { title, hint } = draftLabels(body.body as Record<string, unknown>);
    // Порожню чернетку зберігати нема сенсу: у списку вона була б рядком без
    // жодної ознаки, за якою її можна впізнати й вирішити долю.
    if (!title && !hint) throw bad("у формі порожньо — нема чого зберігати");

    return saveDraft({ id: body.id ?? null, title, hint, body: body.body });
  }

  @Get("drafts/:id")
  draft(@Param("id") id: string) {
    const draft = getDraft(id);
    if (!draft) throw bad("чернетки немає", 404);

    const { body_json, ...row } = draft;
    return { ...row, body: JSON.parse(body_json) as unknown };
  }

  @Delete("drafts/:id")
  dropDraft(@Param("id") id: string) {
    if (!deleteDraft(id)) throw bad("чернетки немає", 404);
    return { ok: true };
  }
}
