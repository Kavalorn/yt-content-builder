import { Body, Controller, Get, Param, Patch } from "@nestjs/common";
import { PROFILE_KEYS, type ProfileKey } from "../../../../platform/config";
import { bad } from "../../../../platform/http/errors";
import { JournalService } from "../../application/journal/journal.service";
import { ProfileChoices } from "../../application/profiles/profile-choices.service";
import { JobProfilesService } from "../../application/profiles/job-profiles.service";
import { JobRepository } from "../../infrastructure/persistence/job.repository";

type ProfilesBody = {
  provider?: string;
  model?: string;
  effort?: string | null;
  reset?: boolean;
  confirmPaid?: boolean;
} & Record<string, unknown>;

/** Вибір моделей уже створеної задачі — по видах виклику або одним значенням на всі. */
@Controller("api/jobs/:id/profiles")
export class JobProfilesController {
  constructor(
    private readonly jobs: JobRepository,
    private readonly profiles: JobProfilesService,
    private readonly choices: ProfileChoices,
    private readonly journal: JournalService,
  ) {}

  @Get()
  show(@Param("id") id: string) {
    this.known(id);
    return this.choices.payload(this.profiles.list(id));
  }

  @Patch()
  async update(@Param("id") jobId: string, @Body() body: ProfilesBody) {
    this.known(jobId);
    if (body?.reset) {
      for (const key of PROFILE_KEYS) this.profiles.clear(jobId, key);
    } else {
      const wanted = await this.choices.sanitize(ProfileChoices.spread(body ?? {}), { confirmPaid: body?.confirmPaid === true });
      if (!wanted.ok) throw bad(wanted.error, wanted.status);
      for (const [key, patch] of Object.entries(wanted.value)) this.profiles.set(jobId, key as ProfileKey, patch);
    }
    this.journal.stateChanged(jobId);
    return { profiles: this.profiles.list(jobId) };
  }

  private known(id: string): void {
    if (!this.jobs.get(id)) throw bad("немає такої задачі", 404);
  }
}
