import type { SourceTextReader } from "../../application/sources/source-text.reader";

export type ResearchServices = { sources: SourceTextReader };

/** Служби розвідки для конвеєра, що ще поза DI. Зникне разом із ним. */
export class ResearchBridge {
  private static services: ResearchServices | null = null;

  static connect(services: ResearchServices): void {
    ResearchBridge.services = services;
  }

  static get sources(): SourceTextReader {
    return ResearchBridge.resolve().sources;
  }

  private static resolve(): ResearchServices {
    if (!ResearchBridge.services) throw new Error("ResearchModule ще не піднявся — служби розвідки недоступні");
    return ResearchBridge.services;
  }
}
