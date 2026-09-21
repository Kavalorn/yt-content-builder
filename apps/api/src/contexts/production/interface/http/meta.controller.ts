import { All, Controller, Req } from "@nestjs/common";
import type { Request } from "express";
import {
  EFFORT_LEVELS,
  PROFILE_TITLES,
  assertProjects,
  config,
} from "../../../../platform/config";
import { defaultProfiles, type MusicMode } from "../../infrastructure/persistence/jobs.repository";
import { MODELS, PRICED_AT } from "../../../assistant/public-api";
import { currentJob, queued } from "../../application/queue";
import { servicesStatus } from "../../../media/public-api";
import { estimate } from "../../application/estimate";
import { pulse } from "./shared";
import { qs } from "../../../../platform/http/request";

@Controller("api")
export class MetaController {
  @All("health")
  async health() {
    return {
      ok: true,
      problems: assertProjects(),
      running: currentJob(),
      queued: queued(),
      // Python-сервіси моделей: живі чи ні, чи тримають модель, чим зайняті.
      services: await servicesStatus(),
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
  defaults() {
    return {
      profiles: defaultProfiles(),
      titles: PROFILE_TITLES,
      efforts: EFFORT_LEVELS,
      models: MODELS,
      pricedAt: PRICED_AT,
      stepModes: config.defaultStepModes,
      voice: config.tts.voice,
    };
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
