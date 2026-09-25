import type { ModelInfo, ProviderId } from "@ycb/contracts";

export type ModelRef = { provider: ProviderId; model: string };

/**
 * Каталог моделей у тому порядку, у якому їх читають очима: доступні перед
 * недоступними, безкоштовні першими, далі за силою й ціною.
 */
export class ModelCatalog {
  private constructor(private readonly models: readonly ModelInfo[]) {}

  static sorted(models: readonly ModelInfo[]): ModelCatalog {
    return new ModelCatalog([...models].sort(ModelCatalog.compare));
  }

  list(): ModelInfo[] {
    return [...this.models];
  }

  find(ref: ModelRef): ModelInfo | null {
    return this.models.find((m) => m.provider === ref.provider && m.id === ref.model) ?? null;
  }

  private static compare(a: ModelInfo, b: ModelInfo): number {
    if (!!a.unavailable !== !!b.unavailable) return a.unavailable ? 1 : -1;
    if (a.free !== b.free) return a.free ? -1 : 1;
    if (a.power !== b.power) return b.power - a.power;

    const [pa, pb] = [ModelCatalog.priceKey(a), ModelCatalog.priceKey(b)];
    if (pa !== pb) return pa < pb ? -1 : 1;

    if (a.provider === "anthropic" && b.provider === "anthropic") {
      return b.title.localeCompare(a.title, "en", { numeric: true });
    }
    return a.id.localeCompare(b.id);
  }

  /** Невідома (від'ємна) ціна — в кінець, а не на початок. */
  private static priceKey(model: ModelInfo): number {
    return model.price.input < 0 ? Number.POSITIVE_INFINITY : model.price.input;
  }
}
