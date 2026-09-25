import type { OpenRouterModel } from "./openrouter-catalog.parser";

/** Опис моделі pi в тому обсязі, який нам потрібен; решта полів переноситься як є. */
export type PiModel = {
  id: string;
  name: string;
  api?: string;
  input: readonly string[];
  reasoning: boolean;
  contextWindow: number;
  maxTokens: number;
  cost: { input: number; output: number; cacheRead: number };
  compat?: unknown;
  thinkingLevelMap?: unknown;
};

type ModelSource = { getModels(): unknown };

/**
 * Накладає живий каталог OpenRouter на знімок pi: свіже перекриває застигле,
 * нове додається, а те, чого в живому немає, лишається зі знімка.
 */
export class OpenRouterModelsOverlay {
  static apply<P extends ModelSource>(provider: P, live: readonly OpenRouterModel[]): P {
    const stock = provider.getModels() as PiModel[];
    const shape = OpenRouterModelsOverlay.commonShape(stock);
    if (!shape) return provider;

    const merged = new Map(stock.map((m) => [m.id, m]));
    for (const row of live) {
      const known = merged.get(row.id);
      merged.set(row.id, known ? OpenRouterModelsOverlay.refresh(known, row) : OpenRouterModelsOverlay.create(shape, row));
    }

    const all = [...merged.values()];
    // Провайдер pi віддає список замиканням: підміняємо лише його, решта лишається їхньою.
    return { ...provider, getModels: () => all };
  }

  /**
   * Зразок для моделі, якої в знімку не було: найпоширеніша форма звичайної
   * моделі OpenRouter — спосіб звернення й дивацтва сумісності.
   */
  private static commonShape(stock: PiModel[]): PiModel | null {
    const usual = stock.filter((m) => m.api === "openai-completions");
    const counts = new Map<string, number>();
    for (const m of usual) {
      const key = JSON.stringify(m.compat ?? null);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    let best: string | null = null;
    for (const [key, n] of counts) {
      if (best === null || n > (counts.get(best) ?? 0)) best = key;
    }
    return usual.find((m) => JSON.stringify(m.compat ?? null) === best) ?? usual[0] ?? null;
  }

  private static refresh(base: PiModel, row: OpenRouterModel): PiModel {
    return {
      ...base,
      id: row.id,
      name: row.name,
      contextWindow: row.contextWindow,
      maxTokens: row.maxTokens,
      cost: { ...base.cost, ...row.cost },
      input: [...row.input],
      reasoning: row.reasoning,
    };
  }

  /** Карта глибин — власна: чужа обіцяла б рівні, яких у моделі немає. */
  private static create(shape: PiModel, row: OpenRouterModel): PiModel {
    return { ...OpenRouterModelsOverlay.refresh(shape, row), thinkingLevelMap: row.thinking };
  }
}
