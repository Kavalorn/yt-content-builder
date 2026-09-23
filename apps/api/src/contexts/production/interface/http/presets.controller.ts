import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import {
  createPreset,
  deletePreset,
  listPresets,
  presetProblem,
  updatePreset,
} from "../../application/presets";
import { bad } from "../../../../platform/http/errors";
import { sanitizeProfiles } from "./profiles";

type Body_ = { label?: unknown; note?: unknown; profiles?: unknown; at?: unknown };

/**
 * Набори моделей: список, заведення, правка, прибирання.
 *
 * Застосовується набір не тут, а тим самим маршрутом, що й будь-який вибір
 * моделі в задачі чи в типовому виборі: там стоїть і застава від платних
 * моделей без підтвердження. Тут платна модель у наборі не коштує нічого —
 * вона лише записана, — тож і підтвердження на запис не питаємо.
 *
 * Вибір у наборі перевіряється так само, як у панелі задачі: модель мусить
 * існувати й уміти те, що потрібно її виду виклику. Інакше в список потрапив би
 * набір, який не застосується ніде.
 */
@Controller("api/presets")
export class PresetsController {
  @Get()
  list() {
    return listPresets();
  }

  @Post()
  async create(@Body() body: Body_ | undefined) {
    const problem = presetProblem(body ?? {});
    if (problem) throw bad(problem);

    const profiles = await sanitizeProfiles(body?.profiles ?? {}, { confirmPaid: true });
    if (!profiles.ok) throw bad(profiles.error, profiles.status);
    if (Object.keys(profiles.value).length === 0) throw bad("у наборі не обрано жодної моделі");

    const at = body?.at;
    if (at !== undefined && !(typeof at === "number" && Number.isInteger(at) && at >= 0)) {
      throw bad("місце набору — ціле число від нуля");
    }

    return createPreset(
      {
        label: String(body?.label),
        note: typeof body?.note === "string" ? body.note : null,
        profiles: profiles.value,
      },
      at,
    );
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: Body_ | undefined) {
    const problem = presetProblem(body ?? {}, true);
    if (problem) throw bad(problem);

    let profiles;
    if (body?.profiles !== undefined) {
      const checked = await sanitizeProfiles(body.profiles, { confirmPaid: true });
      if (!checked.ok) throw bad(checked.error, checked.status);
      profiles = checked.value;
    }

    const next = updatePreset(id, {
      label: typeof body?.label === "string" ? body.label : undefined,
      note: body?.note === undefined ? undefined : typeof body.note === "string" ? body.note : null,
      profiles,
    });
    if (!next) throw bad("такого набору немає", 404);
    return next;
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    const next = deletePreset(id);
    if (!next) throw bad("такого набору немає", 404);
    return next;
  }
}
