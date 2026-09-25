import type { ModelCatalogService } from "../../application/catalog/model-catalog.service";
import type { ModelLimitService } from "../../application/limits/model-limit.service";
import type { ModelCallService } from "../../application/model-call/model-call.service";
import type { SessionTranscriptService } from "../../application/sessions/session-transcript.service";

export type AssistantServices = {
  calls: ModelCallService;
  catalog: ModelCatalogService;
  limits: ModelLimitService;
  sessions: SessionTranscriptService;
};

/**
 * Служби помічника для коду, який ще живе поза DI: кроків конвеєра, розвідки,
 * картки публікації. Контролери й провайдери беруть служби впровадженням;
 * щойно решта контекстів перейде на нього, міст зникне.
 */
export class AssistantBridge {
  private static services: AssistantServices | null = null;

  static connect(services: AssistantServices): void {
    AssistantBridge.services = services;
  }

  static get calls(): ModelCallService {
    return AssistantBridge.resolve().calls;
  }

  static get catalog(): ModelCatalogService {
    return AssistantBridge.resolve().catalog;
  }

  static get limits(): ModelLimitService {
    return AssistantBridge.resolve().limits;
  }

  static get sessions(): SessionTranscriptService {
    return AssistantBridge.resolve().sessions;
  }

  private static resolve(): AssistantServices {
    if (!AssistantBridge.services) throw new Error("AssistantModule ще не піднявся — служби помічника недоступні");
    return AssistantBridge.services;
  }
}
