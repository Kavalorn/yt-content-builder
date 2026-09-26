import { All, Body, Controller, Patch, Req } from "@nestjs/common";
import type { Request } from "express";
import { assertProjects, config } from "../../../../platform/config";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { PythonServiceClient } from "../../../media/public-api";
import { ChannelCatalog } from "../../../publishing/public-api";
import { SettingsService } from "../../../settings/public-api";
import { EstimateService } from "../../application/estimate.service";
import { JobProfilesService } from "../../application/profiles/job-profiles.service";
import { ProfileChoices } from "../../application/profiles/profile-choices.service";
import { JobQueue } from "../../application/queue/job-queue.service";
import { QueuePulse } from "../../application/views/queue-pulse.service";
import type { MusicMode } from "../../domain/job";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";

type DefaultsBody = {
  provider?: string;
  model?: string;
  effort?: string | null;
  reset?: boolean;
  confirmPaid?: boolean;
} & Record<string, unknown>;

/** Стан сервера, пульс черги, типовий вибір моделей і прогноз часу. */
@Controller("api")
export class MetaController {
  constructor(
    private readonly services: PythonServiceClient,
    private readonly channels: ChannelCatalog,
    private readonly apps: VideoAppDirectory,
    private readonly queue: JobQueue,
    private readonly pulses: QueuePulse,
    private readonly profiles: JobProfilesService,
    private readonly choices: ProfileChoices,
    private readonly estimates: EstimateService,
    private readonly settings: SettingsService,
  ) {}

  /** Аппа каналу, що зникла чи не збирається, — теж проблема оточення: краще на старті, ніж на кроці сцен. */
  @All("health")
  async health() {
    const channels = (await this.channels.status()).channels;
    const apps = channels.flatMap((c) => {
      const problem = c.app ? this.apps.problem(c.app) : null;
      return problem ? [`${c.title}: ${problem}`] : [];
    });
    return {
      ok: true,
      problems: [...assertProjects(), ...apps],
      running: this.queue.currentJob(),
      queued: this.queue.queued(),
      services: await this.services.status(),
    };
  }

  /** Питається раз на дві секунди й з фонової вкладки, тож віддає лише час. */
  @All("pulse")
  pulse() {
    return this.pulses.pulse();
  }

  /** Усе, з чим форма створення відкривається, коли задачі ще нема. */
  @All("defaults")
  async defaults() {
    return {
      ...(await this.choices.payload(this.profiles.defaults())),
      stepModes: config.defaultStepModes,
      voice: config.tts.voice,
    };
  }

  /** Перевірка та сама, що в картці задачі: інакше тут можна було б завести вибір, який панель не прийняла б. */
  @Patch("defaults/profiles")
  async setDefaults(@Body() body: DefaultsBody) {
    if (body?.reset) {
      this.settings.resetAssistantDefaults();
      return this.defaults();
    }
    const wanted = await this.choices.sanitize(ProfileChoices.spread(body ?? {}), { confirmPaid: body?.confirmPaid === true });
    if (!wanted.ok) throw bad(wanted.error, wanted.status);
    this.settings.setAssistantDefaults(wanted.value);
    return this.defaults();
  }

  /** Форма створення питає до появи задачі — довжина й режим музики приходять параметрами. */
  @All("stats")
  stats(@Req() req: Request) {
    const params = qs(req);
    const targetSec = Number(params.get("targetSec") ?? 60);
    return this.estimates.estimate({
      videoSec: Number.isFinite(targetSec) && targetSec > 0 ? targetSec : 60,
      musicMode: (params.get("musicMode") ?? "pick") as MusicMode,
    });
  }
}
