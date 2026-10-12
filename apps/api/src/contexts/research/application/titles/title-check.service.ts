import { Injectable } from "@nestjs/common";
import type { TitleCheck } from "@ycb/contracts";
import { TitleCheckRules } from "../../domain/titles/check";
import { ResearchError } from "../research.error";
import { TextModelService } from "../text-model/text-model.service";
import { TitleMaterialReader, type TitleMaterialInput } from "./title-material";

/** Двогодинне відео — це вже не ролик; більше в промпт не пишемо. */
const TARGET_MAX_SEC = 2 * 3600;

export type TitleCheckInput = TitleMaterialInput & {
  /** Скільки секунд тексту треба наповнити — від цього залежить, чи матеріалу досить. */
  targetSec?: unknown;
  provider?: unknown;
  model?: unknown;
  confirmPaid?: unknown;
};

/**
 * Оцінка назви з кутом за шкалою 1–10: чи напишеться з матеріалу форми
 * змістовний сценарій, що виконає їхню обіцянку. Матеріал і модель — ті самі,
 * що в «10 назв»: оцінка бачить рівно те, з чого назви складались.
 */
@Injectable()
export class TitleCheckService {
  constructor(
    private readonly models: TextModelService,
    private readonly material: TitleMaterialReader,
  ) {}

  async check(input: TitleCheckInput): Promise<TitleCheck> {
    const fields = TitleMaterialReader.fields(input);
    if (!fields.title) throw new ResearchError("спершу назва — оцінювати нічого");

    const choice = this.models.parse(input);
    this.models.assertReady(choice.provider);
    const { known } = await this.models.check(choice, input.confirmPaid, "оцінки назви");

    const { sources, basis } = await this.material.read(fields);
    const started = Date.now();
    const prompt = TitleCheckRules.prompt({
      basis,
      title: fields.title,
      description: fields.description,
      targetSec: TitleCheckService.target(input.targetSec),
      refs: sources,
      script: fields.script,
      research: fields.research,
    });
    const res = await this.models.ask(prompt, "title-check", choice);

    const reply = TitleCheckRules.parse(res.result);
    if (!reply) throw new ResearchError("модель не поставила оцінку — спробуйте ще раз або іншою моделлю", 502);

    return {
      ...reply,
      basis,
      refs: TitleMaterialReader.refStatus(sources),
      provider: choice.provider,
      model: choice.model,
      modelTitle: known.title,
      durationMs: Date.now() - started,
    };
  }

  private static target(raw: unknown): number | null {
    const sec = Number(raw);
    return Number.isFinite(sec) && sec > 0 ? Math.min(Math.round(sec), TARGET_MAX_SEC) : null;
  }
}
