import { Injectable, Logger } from "@nestjs/common";
import { PROVIDER_IDS, PROVIDER_TITLES, type ModelInfo, type ProviderId, type ProviderState } from "@ycb/contracts";
import { ModelCatalog, type ModelRef } from "../../domain/catalog/model-catalog";
import { ForeignModelCatalog } from "../../domain/ports/foreign-model-catalog.port";
import { ProviderKeyStore } from "../../domain/ports/provider-key-store.port";
import { ProviderKey } from "../../domain/provider/provider-key";
import { ClaudeSubscriptionService } from "../claude-code/claude-subscription.service";

/**
 * Каталог моделей одним списком: підписка Claude — від Claude Code, решта — від pi.
 * Зламаний чужий пакет не спиняє конвеєр: каталог лишається з моделями підписки.
 */
@Injectable()
export class ModelCatalogService {
  private readonly logger = new Logger("Models");

  constructor(
    private readonly subscription: ClaudeSubscriptionService,
    private readonly foreign: ForeignModelCatalog,
    private readonly keys: ProviderKeyStore,
  ) {}

  async list(): Promise<ModelInfo[]> {
    return (await this.catalog()).list();
  }

  /** `null` — вибір застарів або провайдер мовчить. */
  async find(ref: ModelRef): Promise<ModelInfo | null> {
    return (await this.catalog()).find(ref);
  }

  pricedAt(): string {
    return this.subscription.pricedAt();
  }

  isProviderReady(provider: ProviderId): boolean {
    return provider === "anthropic" || this.keys.get(provider) !== null;
  }

  providers(): ProviderState[] {
    return PROVIDER_IDS.map((id) => {
      const needsKey = id !== "anthropic";
      const ready = this.isProviderReady(id);
      const key = this.keys.get(id);
      return {
        id,
        title: PROVIDER_TITLES[id],
        ready,
        note: needsKey && !ready ? ProviderKey.hint(id) : null,
        key: key ? ProviderKey.mask(key) : null,
        fromEnv: this.keys.isFromEnvironment(id),
        needsKey,
      };
    });
  }

  private async catalog(): Promise<ModelCatalog> {
    return ModelCatalog.sorted([...this.subscription.models(), ...(await this.foreignModels())]);
  }

  private async foreignModels(): Promise<ModelInfo[]> {
    try {
      return await this.foreign.list();
    } catch (error) {
      this.logger.warn(
        `каталог pi не зібрався (${error instanceof Error ? error.message : String(error)}) — лишаються моделі підписки`,
      );
      return [];
    }
  }
}
