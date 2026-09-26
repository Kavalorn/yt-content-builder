import { Injectable } from "@nestjs/common";
import type { TitleIdeas, TitleIdeasRef } from "@ycb/contracts";
import { TitleIdeaRules, type ReadRef, type TitleBasis } from "../../domain/titles/ideas";
import { ChannelProfileService } from "../channel-profile.service";
import { ResearchError } from "../research.error";
import { TextModelService } from "../text-model/text-model.service";
import { TrendBoardService } from "../trends/trend-board.service";
import { ReferenceReader } from "./reference.reader";

/** Скільки вже запропонованих назв передавати, щоб «ще» не повторювалось. */
const AVOID_MAX = 40;

export type TitleIdeasInput = {
  owner: string;
  title?: unknown;
  description?: unknown;
  /** Рядки поля «Референси» — масивом або одним текстом. */
  refs?: unknown;
  /** Текст озвучки, коли його принесли готовим. */
  script?: unknown;
  provider?: unknown;
  model?: unknown;
  confirmPaid?: unknown;
  /** Уже запропоновані назви. */
  avoid?: unknown;
};

const text = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");

const lines = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : typeof value === "string" ? value.split(/\r?\n/) : [];

/**
 * Десять назв для нового відео — і кут до кожної: бриф, з якого пишеться
 * сценарій, щоб відео дало те, що назва обіцяє. Модель та, що стоїть на
 * «Опис для YouTube»: назви — її робота й далі.
 */
@Injectable()
export class TitleIdeasService {
  constructor(
    private readonly models: TextModelService,
    private readonly references: ReferenceReader,
    private readonly profiles: ChannelProfileService,
    private readonly trends: TrendBoardService,
  ) {}

  async ideas(input: TitleIdeasInput): Promise<TitleIdeas> {
    const title = text(input.title, 300);
    const description = text(input.description, 4000);
    const script = text(input.script, 200_000);
    const refs = TitleIdeaRules.refLines(lines(input.refs));
    const avoid = lines(input.avoid)
      .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
      .slice(-AVOID_MAX);

    if (!title && !description && !script && refs.length === 0) {
      throw new ResearchError("напишіть назву або додайте референси — нема з чого складати");
    }

    const choice = this.models.parse(input);
    this.models.assertReady(choice.provider);
    const { known } = await this.models.check(choice, input.confirmPaid, "назв");

    // Готовий текст точніший за будь-які джерела: відео вже написане.
    const sources = script ? [] : await Promise.all(refs.map((line) => this.references.read(line)));
    const basis = TitleIdeasService.basisOf(script, sources);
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
      throw new ResearchError("модель відповіла не списком назв — спробуйте ще раз або іншою моделлю", 502);
    }

    return {
      ideas,
      basis,
      refs: sources.flatMap((r): TitleIdeasRef[] =>
        r.url ? [{ url: r.url, read: !r.failed, headline: r.headline, why: r.failed }] : [],
      ),
      provider: choice.provider,
      model: choice.model,
      modelTitle: known.title,
      durationMs: Date.now() - started,
    };
  }

  private static basisOf(script: string, sources: ReadRef[]): TitleBasis {
    if (script) return "script";
    return sources.some(TitleIdeaRules.refUseful) ? "refs" : "title";
  }
}
