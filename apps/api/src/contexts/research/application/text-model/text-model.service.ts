import os from "node:os";
import { Injectable } from "@nestjs/common";
import { modelFits, PROVIDER_IDS, PROVIDER_TITLES, type ModelInfo, type ProviderId } from "@ycb/contracts";
import {
  LimitError,
  ModelCallService,
  ModelCatalogService,
  type CallOptions,
  type ModelResult,
} from "../../../assistant/public-api";
import { ResearchError } from "../research.error";

export type TextChoice = { provider: ProviderId; model: string };
export type CheckedChoice = { choice: TextChoice; known: ModelInfo };

/** Виклик із мережею: модель сама шукає й читає сторінки — і це довше. */
export type WebAsk = Pick<CallOptions, "onToolResult"> & { timeoutMs: number };

/** Людина дивиться на кнопку: після трьох хвилин краще сказати «не вийшло». */
const TIMEOUT_MS = 180_000;

/**
 * Модель для коротких текстових кнопок розвідки — змісту новини й назв відео.
 * Правила ті самі, що й у виборі моделі для відео; виклик — без задачі, без
 * інструментів і без міркувань. Мережу — пошук і читання сторінок — дають
 * лише тоді, коли кнопка саме по це.
 */
@Injectable()
export class TextModelService {
  constructor(
    private readonly catalog: ModelCatalogService,
    private readonly calls: ModelCallService,
  ) {}

  find(choice: TextChoice): Promise<ModelInfo | null> {
    return this.catalog.find(choice);
  }

  /** Чим ця модель ходить у мережу: Claude шукає й читає, pi — лише читає за адресою. */
  webTools(choice: TextChoice): { search: string | null; fetch: string } {
    const d = this.calls.dialectOf(choice.provider);
    return { search: d.search, fetch: d.web };
  }

  parse(input: { provider?: unknown; model?: unknown }): TextChoice {
    const provider = PROVIDER_IDS.find((p) => p === input.provider);
    if (!provider) throw new ResearchError(`невідомий провайдер: ${String(input.provider)}`);
    const model = typeof input.model === "string" ? input.model.trim().slice(0, 200) : "";
    if (!model) throw new ResearchError("не вказано модель");
    return { provider, model };
  }

  assertReady(provider: ProviderId): void {
    if (this.catalog.isProviderReady(provider)) return;
    throw new ResearchError(
      `немає ключа ${PROVIDER_TITLES[provider]} — заведіть його в налаштуваннях або виберіть іншу модель`,
      409,
    );
  }

  /** Модель існує, вміє текст, а платна — з підтвердженням. Перевірка на сервері, не лише в панелі. */
  async check(choice: TextChoice, confirmPaid: unknown, purpose: string): Promise<CheckedChoice> {
    const known = await this.find(choice);
    if (!known) throw new ResearchError(`${choice.provider} не знає моделі ${choice.model}`);
    const why = modelFits(known, "text");
    if (why) throw new ResearchError(`${known.title} не годиться для ${purpose}: ${why}`);
    if (known.confirm && confirmPaid !== true) throw new ResearchError(TextModelService.paidQuestion(known), 409);
    return { choice, known };
  }

  async ask(prompt: string, label: string, choice: TextChoice, web?: WebAsk): Promise<ModelResult> {
    try {
      return await this.calls.call(
        // Виклик не належить жодному відео: вид — лише основа, яку вибір перекриває цілком.
        { key: "publish", jobId: null, signal: new AbortController().signal, cost: () => {} },
        label,
        null,
        {
          prompt,
          profile: "publish",
          override: { ...choice, effort: null },
          needs: "text",
          tools: "none",
          web: Boolean(web),
          thinking: false,
          // Нейтральна тека: CLAUDE.md відео-аппи до цієї роботи стосунку не має.
          cwd: os.tmpdir(),
          timeoutMs: web?.timeoutMs ?? TIMEOUT_MS,
          onToolResult: web?.onToolResult,
        },
      );
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      // Ліміт — окремим кодом: черга змістів за ним зупиняється, а не валить решту новин тією ж відмовою.
      throw LimitError.matches(why)
        ? new ResearchError(`ліміт моделі — ${why}`, 429)
        : new ResearchError(`модель не відповіла: ${why}`, 502);
    }
  }

  static paidQuestion(known: ModelInfo): string {
    return known.credits
      ? `${known.title} не входить у підписку: виклики списуються з usage credits — ` +
          `окремих грошей понад місячну плату. Підтвердьте вибір.`
      : `${known.title} — платна модель: $${known.price.input} за мільйон вхідних токенів ` +
          `і $${known.price.output} за вихідні. Підтвердьте вибір.`;
  }
}
