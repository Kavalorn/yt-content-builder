import { Injectable, Logger } from "@nestjs/common";
import { AssistantOptions } from "../../application/assistant.options";
import { OpenRouterCatalogParser, type OpenRouterModel } from "./openrouter-catalog.parser";

const CATALOG_URL = "https://openrouter.ai/api/v1/models";
const TIMEOUT_MS = 8_000;

/**
 * Живий каталог OpenRouter. Знімок у пакеті pi відстає на місяці разом із
 * цінами, тому список беремо тут, а вміння ходити до моделі лишається за pi.
 * Відмова означає лише одне: лишаємось на знімку.
 */
@Injectable()
export class OpenRouterCatalogClient {
  private readonly logger = new Logger("Models");

  constructor(private readonly options: AssistantOptions) {}

  async fetch(): Promise<OpenRouterModel[] | null> {
    if (!this.options.liveCatalog) return null;

    try {
      const res = await fetch(CATALOG_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) return this.fallBack(`каталог OpenRouter відповів ${res.status}`);
      const models = OpenRouterCatalogParser.parse(await res.json());
      return models.length ? models : this.fallBack("каталог OpenRouter прийшов порожнім");
    } catch (error) {
      return this.fallBack(`каталог OpenRouter не відповів (${error instanceof Error ? error.message : String(error)})`);
    }
  }

  private fallBack(reason: string): null {
    this.logger.warn(`${reason} — лишаємось на знімку pi`);
    return null;
  }
}
