import { All, Body, Controller, Patch, Req } from "@nestjs/common";
import type { Request } from "express";
import { assertProjects, config } from "../../../../platform/config";
import { defaultProfiles, type MusicMode } from "../../infrastructure/persistence/jobs.repository";
import { settingsService } from "../../../settings/public-api";
import { bad } from "../../../../platform/http/errors";
import { currentJob, queued } from "../../application/queue";
import { PythonServiceClient } from "../../../media/public-api";
import { estimate } from "../../application/estimate";
import { pulse } from "./shared";
import { profilesPayload, sanitizeProfiles, spreadProfiles } from "./profiles";
import { appProblem } from "../../application/video-apps";
import { PublishingBridge } from "../../../publishing/public-api";
import { qs } from "../../../../platform/http/request";

@Controller("api")
export class MetaController {
  constructor(private readonly services: PythonServiceClient) {}

  @All("health")
  async health() {
    // Аппи каналів — теж оточення: канал, чия аппа зникла чи не збирається,
    // не зробить жодного відео, і сказати про це краще на старті, ніж на кроці сцен.
    const channels = (await PublishingBridge.channels.status()).channels;
    const apps = channels.flatMap((c) => {
      if (!c.app) return [];
      const problem = appProblem(c.app);
      return problem ? [`${c.title}: ${problem}`] : [];
    });
    return {
      ok: true,
      problems: [...assertProjects(), ...apps],
      running: currentJob(),
      queued: queued(),
      // Python-сервіси моделей: живі чи ні, чи тримають модель, чим зайняті.
      services: await this.services.status(),
    };
  }

  /**
   * Пульс черги: один рядок про весь сервер.
   *
   * Питається часто — раз на дві секунди й з фонової вкладки теж, бо годує
   * заголовок вкладки, — тому не віддає нічого, крім часу: ні мініатюр, ні
   * станів публікації, ні тексту помилок.
   */
  @All("pulse")
  pulse() {
    return pulse();
  }

  /**
   * Усе, з чим форма створення відкривається, коли задачі ще нема: моделі,
   * рівні міркування, режими кроків і голос.
   */
  @All("defaults")
  async defaults() {
    return {
      ...(await profilesPayload(defaultProfiles())),
      stepModes: config.defaultStepModes,
      voice: config.tts.voice,
    };
  }

  /**
   * Типовий вибір моделі — той, з яким створюються нові задачі.
   *
   * Перевірка та сама, що й у картці задачі: модель мусить існувати, вміти
   * потрібне цьому кроку, а платна — приїхати з підтвердженням. Інакше тут
   * можна було б завести вибір, який панель задачі не прийняла б.
   */
  @Patch("defaults/profiles")
  async setDefaults(
    @Body()
    body: {
      provider?: string;
      model?: string;
      effort?: string | null;
      reset?: boolean;
      confirmPaid?: boolean;
    } & Record<string, unknown>,
  ) {
    if (body?.reset) {
      settingsService.resetAssistantDefaults();
      return this.defaults();
    }

    const wanted = await sanitizeProfiles(spreadProfiles(body ?? {}), {
      confirmPaid: body?.confirmPaid === true,
    });
    if (!wanted.ok) throw bad(wanted.error, wanted.status);

    settingsService.setAssistantDefaults(wanted.value);
    return this.defaults();
  }

  /**
   * Скільки це триватиме — за власними минулими прогонами.
   *
   * Форма створення питає до появи задачі, тож довжина й режим музики
   * приходять параметрами.
   */
  @All("stats")
  stats(@Req() req: Request) {
    const params = qs(req);
    const targetSec = Number(params.get("targetSec") ?? 60);
    const musicMode = (params.get("musicMode") ?? "pick") as MusicMode;

    return estimate({
      videoSec: Number.isFinite(targetSec) && targetSec > 0 ? targetSec : 60,
      musicMode,
    });
  }
}
