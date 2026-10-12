import { Injectable } from "@nestjs/common";
import type { TitleIdeas } from "@ycb/contracts";
import { TitleIdeaRules } from "../../domain/titles/ideas";
import { ChannelProfileService } from "../channel-profile.service";
import { ResearchError } from "../research.error";
import { TextModelService } from "../text-model/text-model.service";
import { TrendBoardService } from "../trends/trend-board.service";
import { lines, TitleMaterialReader, type TitleMaterialInput } from "./title-material";

/** Скільки вже запропонованих назв передавати, щоб «ще» не повторювалось. */
const AVOID_MAX = 40;

export type TitleIdeasInput = TitleMaterialInput & {
  owner: string;
  provider?: unknown;
  model?: unknown;
  confirmPaid?: unknown;
  /** Уже запропоновані назви. */
  avoid?: unknown;
};

/**
 * Десять назв для нового відео — і кут до кожної: бриф, з якого пишеться
 * сценарій, щоб відео дало те, що назва обіцяє. Модель та, що стоїть на
 * «Опис для YouTube»: назви — її робота й далі.
 */
@Injectable()
export class TitleIdeasService {
  constructor(
    private readonly models: TextModelService,
    private readonly material: TitleMaterialReader,
    private readonly profiles: ChannelProfileService,
    private readonly trends: TrendBoardService,
  ) {}

  async ideas(input: TitleIdeasInput): Promise<TitleIdeas> {
    const fields = TitleMaterialReader.fields(input);
    const { title, description, script, research, refs } = fields;
    const avoid = lines(input.avoid)
      .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
      .slice(-AVOID_MAX);

    if (!title && !description && !script && !research && refs.length === 0) {
      throw new ResearchError("напишіть назву, додайте дослідження чи референси — нема з чого складати");
    }

    const choice = this.models.parse(input);
    this.models.assertReady(choice.provider);
    const { known } = await this.models.check(choice, input.confirmPaid, "назв");

    const { sources, basis } = await this.material.read(fields);
    if (basis === "title" && !title && !description) {
      throw new ResearchError("жодного референсу не вдалося прочитати, а назви й опису ще немає — нема з чого складати", 502);
    }

    const started = Date.now();
    const prompt = TitleIdeaRules.prompt({
      basis,
      title,
      description,
      refs: sources,
      script,
      research,
      channel: this.profiles.basics(input.owner),
      hits: input.owner ? this.trends.nicheHits(input.owner) : [],
      avoid,
    });
    const res = await this.models.ask(prompt, "title-ideas", choice);

    // Назва з форми й заголовки самих референсів — не пропозиція.
    const skip = [title, ...avoid, ...sources.flatMap((r) => (r.headline ? [r.headline] : []))];
    const ideas = TitleIdeaRules.parse(res.result, skip).map((idea) =>
      TitleIdeaRules.withAngles(basis) ? idea : { ...idea, angle: "" },
    );
    if (ideas.length < Math.min(3, TitleIdeaRules.IDEAS)) {
      throw new ResearchError("модель відповіла не списком англійських назв — спробуйте ще раз або іншою моделлю", 502);
    }

    return {
      ideas,
      basis,
      refs: TitleMaterialReader.refStatus(sources),
      provider: choice.provider,
      model: choice.model,
      modelTitle: known.title,
      durationMs: Date.now() - started,
    };
  }
}
