import { Inject, Injectable } from "@nestjs/common";
import type { ProviderId } from "@ycb/contracts";
import { MODEL_ENGINES, ModelEngine } from "../../domain/engine/model-engine";

@Injectable()
export class ModelEngineSelector {
  constructor(@Inject(MODEL_ENGINES) private readonly engines: ModelEngine[]) {}

  for(provider: ProviderId): ModelEngine {
    const id = ModelEngine.idFor(provider);
    const engine = this.engines.find((e) => e.id === id);
    if (!engine) throw new Error(`немає рушія ${id} для провайдера ${provider}`);
    return engine;
  }
}
