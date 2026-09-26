import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { PresetsService } from "../../application/presets.service";
import { ProfileChoices } from "../../application/profiles/profile-choices.service";

type Body_ = { label?: unknown; note?: unknown; profiles?: unknown; at?: unknown };

/** Набори моделей: список, заведення, правка, прибирання. */
@Controller("api/presets")
export class PresetsController {
  constructor(
    private readonly presets: PresetsService,
    private readonly choices: ProfileChoices,
  ) {}

  @Get()
  list() {
    return this.presets.list();
  }

  @Post()
  async create(@Body() body: Body_ | undefined) {
    const problem = PresetsService.problem(body ?? {});
    if (problem) throw bad(problem);

    const profiles = await this.choices.sanitize(body?.profiles ?? {}, { confirmPaid: true });
    if (!profiles.ok) throw bad(profiles.error, profiles.status);
    if (Object.keys(profiles.value).length === 0) throw bad("у наборі не обрано жодної моделі");

    const at = body?.at;
    if (at !== undefined && !(typeof at === "number" && Number.isInteger(at) && at >= 0)) {
      throw bad("місце набору — ціле число від нуля");
    }

    return this.presets.create(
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
    const problem = PresetsService.problem(body ?? {}, true);
    if (problem) throw bad(problem);

    let profiles;
    if (body?.profiles !== undefined) {
      const checked = await this.choices.sanitize(body.profiles, { confirmPaid: true });
      if (!checked.ok) throw bad(checked.error, checked.status);
      profiles = checked.value;
    }

    const next = this.presets.update(id, {
      label: typeof body?.label === "string" ? body.label : undefined,
      note: body?.note === undefined ? undefined : typeof body.note === "string" ? body.note : null,
      profiles,
    });
    if (!next) throw bad("такого набору немає", 404);
    return next;
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    const next = this.presets.delete(id);
    if (!next) throw bad("такого набору немає", 404);
    return next;
  }
}
