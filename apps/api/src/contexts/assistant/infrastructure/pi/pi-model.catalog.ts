import { Injectable } from "@nestjs/common";
import type { ModelInfo, ProviderId } from "@ycb/contracts";
import { PaidModelPolicy } from "../../domain/catalog/paid-model.policy";
import type { ForeignModelCatalog } from "../../domain/ports/foreign-model-catalog.port";
import type { OpenRouterModel } from "./openrouter-catalog.parser";
import type { PiModel } from "./openrouter-models.overlay";
import { PiRuntime } from "./pi.runtime";

const PI_PROVIDERS: ProviderId[] = ["openrouter", "groq"];

@Injectable()
export class PiModelCatalog implements ForeignModelCatalog {
  private cached: ModelInfo[] | null = null;

  constructor(private readonly runtime: PiRuntime) {}

  async list(): Promise<ModelInfo[]> {
    if (this.cached) return this.cached;
    const { models } = await this.runtime.load();
    const live = await this.runtime.liveOpenRouterModels();

    this.cached = PI_PROVIDERS.flatMap((provider) =>
      (models.getModels(provider) as unknown as PiModel[])
        .filter((m) => !PiModelCatalog.isRouter(m.id) && PiModelCatalog.isPriced(m))
        .map((m) => PiModelCatalog.toInfo(provider, m, live?.get(m.id))),
    );
    return this.cached;
  }

  /**
   * Маршрутизатори OpenRouter — не моделі: `auto` у знімку коштує нуль,
   * `auto-beta` — мінус мільйон. Решту маршрутизаторів відсіює жива ціна `-1`.
   */
  private static isRouter(id: string): boolean {
    return id === "auto" || id.startsWith("openrouter/auto");
  }

  /** Від'ємна ціна означає «невідома», а не знижку. */
  private static isPriced(model: PiModel): boolean {
    return model.cost.input >= 0 && model.cost.output >= 0;
  }

  private static toInfo(provider: ProviderId, model: PiModel, live: OpenRouterModel | undefined): ModelInfo {
    const free = model.cost.input === 0 && model.cost.output === 0;
    return {
      provider,
      id: model.id,
      title: model.name || model.id,
      // Сили чужої моделі ніхто не міряв — краще порожньо, ніж вигадано.
      power: 0,
      rank: free ? "безкоштовна" : "платна",
      purpose: "",
      price: { input: model.cost.input, output: model.cost.output, cacheRead: model.cost.cacheRead },
      contextK: Math.round(model.contextWindow / 1000),
      free,
      confirm: PaidModelPolicy.needsConfirmation({ provider, free }),
      vision: model.input.includes("image"),
      reasoning: model.reasoning,
      // Про Groq і про відсутніх у живому каталозі ознаки немає — не відбираємо вміння через власне незнання.
      tools: live?.tools ?? true,
    };
  }
}
