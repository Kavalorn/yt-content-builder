/** Наш рівень міркування → як його називає модель; `null` — такого рівня в неї немає. */
export type ThinkingMap = Record<string, string | null>;

/** Рядок живого каталогу OpenRouter у тому вигляді, у якому його розуміє pi. */
export type OpenRouterModel = {
  id: string;
  name: string;
  contextWindow: number;
  maxTokens: number;
  /** Долари за мільйон токенів. Від'ємне — ціни немає (маршрутизатори). */
  cost: { input: number; output: number; cacheRead: number };
  input: ("text" | "image")[];
  reasoning: boolean;
  /** Чи вміє викликати інструменти. У знімку pi цієї ознаки немає. */
  tools: boolean;
  thinking: ThinkingMap | undefined;
};

type Row = {
  id?: unknown;
  name?: unknown;
  context_length?: unknown;
  top_provider?: { max_completion_tokens?: unknown } | null;
  pricing?: Record<string, unknown> | null;
  architecture?: { input_modalities?: unknown } | null;
  supported_parameters?: unknown;
  reasoning?: unknown;
};

const THINKING_LEVELS = ["minimal", "low", "medium", "high", "xhigh", "max"] as const;

/** Єдине місце, де чужий JSON каталогу стає нашими числами. */
export class OpenRouterCatalogParser {
  static parse(payload: unknown): OpenRouterModel[] {
    const data = (payload as { data?: unknown } | null)?.data;
    if (!Array.isArray(data)) return [];
    return (data as Row[]).flatMap((row) => {
      const model = OpenRouterCatalogParser.parseRow(row);
      return model ? [model] : [];
    });
  }

  private static parseRow(row: Row | null | undefined): OpenRouterModel | null {
    if (typeof row?.id !== "string" || !row.id) return null;

    const contextWindow = OpenRouterCatalogParser.positive(row.context_length, 0);
    if (!contextWindow) return null;

    const params = OpenRouterCatalogParser.strings(row.supported_parameters);
    const pricing = row.pricing ?? {};

    return {
      id: row.id,
      name: typeof row.name === "string" && row.name ? row.name : row.id,
      contextWindow,
      // Постачальник мовчить — чверть вікна, як у знімку pi для більшості моделей.
      maxTokens: OpenRouterCatalogParser.positive(
        row.top_provider?.max_completion_tokens,
        Math.round(contextWindow / 4),
      ),
      cost: {
        input: OpenRouterCatalogParser.perMillion(pricing.prompt),
        output: OpenRouterCatalogParser.perMillion(pricing.completion),
        cacheRead: OpenRouterCatalogParser.cacheRate(pricing.input_cache_read),
      },
      input: OpenRouterCatalogParser.modalities(row.architecture?.input_modalities),
      reasoning: params.includes("reasoning") || params.includes("reasoning_effort"),
      tools: params.includes("tools"),
      thinking: OpenRouterCatalogParser.thinkingMap(row.reasoning),
    };
  }

  /** За токен і рядком → за мільйон і числом. Нерозібране — невідоме, а не безкоштовне. */
  private static perMillion(raw: unknown): number {
    const n = Number(raw);
    return Number.isFinite(n) ? n * 1_000_000 : -1;
  }

  /** Не вказана ставка кешу — це нуль, а не невідомість. */
  private static cacheRate(raw: unknown): number {
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n * 1_000_000 : 0;
  }

  /** Лише входи, які вміє скласти pi; текст є завжди. */
  private static modalities(value: unknown): ("text" | "image")[] {
    const known = OpenRouterCatalogParser.strings(value).filter(
      (x): x is "text" | "image" => x === "text" || x === "image",
    );
    return known.includes("text") ? known : ["text", ...known];
  }

  /** Карта глибин нової моделі — з того, що OpenRouter каже про неї сам. */
  private static thinkingMap(value: unknown): ThinkingMap | undefined {
    const reasoning = value as { mandatory?: unknown; supported_efforts?: unknown } | null | undefined;
    if (!reasoning || typeof reasoning !== "object") return undefined;

    const efforts = OpenRouterCatalogParser.strings(reasoning.supported_efforts);
    const mandatory = reasoning.mandatory === true;
    if (!efforts.length) return mandatory ? { off: null } : undefined;

    const map: ThinkingMap = { off: mandatory ? null : "none" };
    for (const level of THINKING_LEVELS) map[level] = efforts.includes(level) ? level : null;
    return map;
  }

  private static strings(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
  }

  private static positive(value: unknown, fallback: number): number {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
  }
}
