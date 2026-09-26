import { Injectable } from "@nestjs/common";
import { modelFits, type ModelInfo, type SummaryModel } from "@ycb/contracts";
import type { SummaryChoice } from "../../../domain/news/summary";
import { NewsSummaryRepository } from "../../../infrastructure/news/news-summary.repository";
import { ResearchError } from "../../research.error";
import { TextModelService } from "../../text-model/text-model.service";

export type UsableModel = { choice: SummaryChoice; known: ModelInfo | null };

/** Модель коротких змістів — одна на всю програму: переказ статті не залежить від каналу. */
@Injectable()
export class SummaryModelService {
  constructor(
    private readonly summaries: NewsSummaryRepository,
    private readonly models: TextModelService,
  ) {}

  async current(): Promise<SummaryModel> {
    const choice = this.summaries.model();
    const known = await this.models.find(choice);
    return { ...choice, title: known?.title ?? choice.model };
  }

  async choose(input: { provider?: unknown; model?: unknown; confirmPaid?: unknown }): Promise<SummaryModel> {
    const { choice, known } = await this.models.check(this.models.parse(input), input.confirmPaid, "короткого змісту");
    this.summaries.saveModel(choice);
    return { ...choice, title: known.title };
  }

  /** Перед викликом: є ключ і модель уміє текст. */
  async usable(): Promise<UsableModel> {
    const choice = this.summaries.model();
    this.models.assertReady(choice.provider);
    const known = await this.models.find(choice);
    const why = known ? modelFits(known, "text") : null;
    if (known && why) throw new ResearchError(`${known.title}: ${why} — виберіть іншу модель`, 409);
    return { choice, known };
  }
}
