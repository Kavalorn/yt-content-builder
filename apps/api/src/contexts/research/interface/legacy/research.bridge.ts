import type { ResearchOrphans } from "../../application/research-orphans.service";
import type { SourceTextReader } from "../../application/sources/source-text.reader";

export type ResearchServices = { sources: SourceTextReader; orphans: ResearchOrphans };

/** Служби розвідки для коду поза DI (конвеєр, підключення каналу). Зникне разом із ним. */
export class ResearchBridge {
  private static services: ResearchServices | null = null;

  static connect(services: ResearchServices): void {
    ResearchBridge.services = services;
  }

  static get sources(): SourceTextReader {
    return ResearchBridge.resolve().sources;
  }

  static get orphans(): ResearchOrphans {
    return ResearchBridge.resolve().orphans;
  }

  private static resolve(): ResearchServices {
    if (!ResearchBridge.services) throw new Error("ResearchModule ще не піднявся — служби розвідки недоступні");
    return ResearchBridge.services;
  }
}
