import { Injectable } from "@nestjs/common";
import { importEsm } from "../../../../platform/esm";
import { OpenRouterCatalogClient } from "./openrouter-catalog.client";
import type { OpenRouterModel } from "./openrouter-catalog.parser";
import { OpenRouterModelsOverlay } from "./openrouter-models.overlay";

type Ai = typeof import("@earendil-works/pi-ai");
type AgentCore = typeof import("@earendil-works/pi-agent-core");
type OpenRouterProviders = typeof import("@earendil-works/pi-ai/providers/openrouter");
type GroqProviders = typeof import("@earendil-works/pi-ai/providers/groq");

export type Pi = {
  ai: Ai;
  core: AgentCore;
  models: ReturnType<Ai["createModels"]>;
};

type Loaded = { pi: Pi; openRouter: ReadonlyMap<string, OpenRouterModel> | null };

/** Пакети pi — ESM, сервер — CommonJS, тому вони вантажаться один раз і живуть із процесом. */
@Injectable()
export class PiRuntime {
  private loading: Promise<Loaded> | null = null;

  constructor(private readonly openRouterCatalog: OpenRouterCatalogClient) {}

  async load(): Promise<Pi> {
    return (await this.loaded()).pi;
  }

  /** Живі рядки OpenRouter — лише в них є ознака, чи вміє модель інструменти. */
  async liveOpenRouterModels(): Promise<ReadonlyMap<string, OpenRouterModel> | null> {
    return (await this.loaded()).openRouter;
  }

  private loaded(): Promise<Loaded> {
    this.loading ??= this.import();
    return this.loading;
  }

  private async import(): Promise<Loaded> {
    const [ai, core, openrouter, groq] = await Promise.all([
      importEsm<Ai>("@earendil-works/pi-ai"),
      importEsm<AgentCore>("@earendil-works/pi-agent-core"),
      importEsm<OpenRouterProviders>("@earendil-works/pi-ai/providers/openrouter"),
      importEsm<GroqProviders>("@earendil-works/pi-ai/providers/groq"),
    ]);

    const live = await this.openRouterCatalog.fetch();
    const models = ai.createModels();
    const openRouterProvider = openrouter.openrouterProvider();
    models.setProvider(live ? OpenRouterModelsOverlay.apply(openRouterProvider, live) : openRouterProvider);
    models.setProvider(groq.groqProvider());

    return {
      pi: { ai, core, models },
      openRouter: live ? new Map(live.map((m) => [m.id, m])) : null,
    };
  }
}
