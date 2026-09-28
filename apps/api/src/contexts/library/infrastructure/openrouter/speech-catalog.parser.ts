import type { VoiceModel, VoiceProvider } from "@ycb/contracts";

export type CatalogVoiceModel = Omit<VoiceModel, "favorite">;

type Row = Record<string, unknown>;

/**
 * Єдине місце, де чужий JSON каталогу мовлення стає нашими полями.
 *
 * Джерел два. `/api/v1/models?output_modalities=speech` — моделі: назва, опис,
 * голоси. `/api/v1/models/{id}/endpoints` на кожну модель — постачальники з
 * їхніми цінами й тим, чи клонують вони голос: у Fish Audio S2.1 клонує, а в
 * S2 Pro — ні, і каталог моделей цього не каже.
 *
 * Ціна: коли `completion` нуль, `prompt` — це долари за знак тексту (так
 * рахують майже всі). Коли ні — постачальник рахує токенами тексту й звуку, і
 * наперед ціну не порахуєш: скільки токенів вийде звуку, знає лише модель.
 * Розбір терплячий: незнайоме поле пропускається, а не валить увесь список.
 */
export class SpeechCatalogParser {
  /** `endpoints` — відповіді `/endpoints` за id; котрої бракує, та модель бере ціну з каталогу. */
  static parse(models: unknown, endpoints: Record<string, unknown> = {}): CatalogVoiceModel[] {
    const out: CatalogVoiceModel[] = [];
    for (const row of SpeechCatalogParser.rows(models)) {
      const id = SpeechCatalogParser.text(row.id);
      if (!id) continue;
      const providers = SpeechCatalogParser.providers(endpoints[id]);
      out.push({
        id,
        name: SpeechCatalogParser.text(row.name) || id,
        description: SpeechCatalogParser.text(row.description),
        created: SpeechCatalogParser.number(row.created),
        voices: SpeechCatalogParser.unique(SpeechCatalogParser.strings(row.supported_voices)),
        // Постачальники не прийшли — ціна з каталогу, без ключа для `provider.options`.
        providers: providers.length ? providers : SpeechCatalogParser.fallback(row.pricing),
        link: `https://openrouter.ai/${id}`,
        popularity: null,
      });
    }
    return out;
  }

  /** Постачальники з відповіді `/models/{id}/endpoints` — вона загорнута в `data`. */
  static providers(payload: unknown): VoiceProvider[] {
    const data = (payload as { data?: unknown } | null)?.data ?? payload;
    const list = (data as { endpoints?: unknown } | null)?.endpoints;
    if (!Array.isArray(list)) return [];
    return list.flatMap((raw): VoiceProvider[] => {
      if (!raw || typeof raw !== "object") return [];
      const e = raw as Row;
      const tag = SpeechCatalogParser.text(e.tag) || SpeechCatalogParser.text(e.provider_slug);
      if (!tag) return [];
      // `deepinfra/us`, `mistral/eu` — один постачальник у різних регіонах; ключ опцій — до скісної.
      const [slug = tag, region] = tag.split("/");
      const name = SpeechCatalogParser.text(e.provider_name) || slug;
      return [
        {
          slug,
          name: region ? `${name} · ${region}` : name,
          ...SpeechCatalogParser.price(e.pricing),
          cloning: e.supports_voice_cloning === true,
        },
      ];
    });
  }

  private static fallback(pricing: unknown): VoiceProvider[] {
    if (!pricing || typeof pricing !== "object") return [];
    return [{ slug: "", name: "OpenRouter", ...SpeechCatalogParser.price(pricing), cloning: false }];
  }

  private static price(raw: unknown): Pick<VoiceProvider, "perChar" | "perToken"> {
    const pricing = (raw ?? {}) as Row;
    const input = SpeechCatalogParser.number(pricing.prompt) ?? 0;
    const output = SpeechCatalogParser.number(pricing.completion) ?? 0;
    return output > 0 ? { perChar: null, perToken: { input, output } } : { perChar: input, perToken: null };
  }

  private static rows(payload: unknown): Row[] {
    const data = Array.isArray(payload) ? payload : (payload as { data?: unknown } | null)?.data;
    return Array.isArray(data) ? data.filter((r): r is Row => !!r && typeof r === "object") : [];
  }

  private static text(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
  }

  /** Ціни в каталозі — рядками («0.000015»). */
  private static number(value: unknown): number | null {
    const n = typeof value === "string" ? Number(value) : value;
    return typeof n === "number" && Number.isFinite(n) ? n : null;
  }

  private static strings(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];
  }

  private static unique(list: string[]): string[] {
    return [...new Set(list)];
  }
}
