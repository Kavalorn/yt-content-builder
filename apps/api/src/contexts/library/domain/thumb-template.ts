import type { ThumbParamValue, ThumbTemplate, ThumbTemplateInput } from "@ycb/contracts";

const NAME_MAX = 80;
const NOTE_MAX = 300;
const PROMPT_MAX = 20_000;
const MAX_REFS = 16;
const MAX_COUNT = 8;
const MODEL = /^[a-z0-9._-]+\/[a-z0-9._:-]+$/i;
const PARAM = /^[a-z0-9_]+$/i;
/** Ці поля крок збирає сам — у параметрах шаблону їм не місце. */
const RESERVED = new Set(["model", "prompt", "n", "stream", "input_references", "provider"]);

/**
 * Правила шаблону мініатюри: що з форми можна зберегти. Крива назва чи
 * порожній промпт — відмова з поясненням, а не мовчазне виправлення:
 * шаблон потім малює платні кадри.
 */
export class ThumbTemplateRules {
  static readonly KEY = "thumb.templates";
  /** Канал → id шаблону за замовчуванням. До 0015 був один на всіх — `thumb.defaultTemplate`. */
  static readonly DEFAULTS_KEY = "thumb.defaultTemplates";

  static normalize(raw: unknown): ThumbTemplateInput {
    const r = (raw ?? {}) as Record<string, unknown>;
    const name = typeof r.name === "string" ? r.name.trim() : "";
    if (!name) throw new Error("шаблону потрібна назва");
    if (name.length > NAME_MAX) throw new Error(`назва — до ${NAME_MAX} знаків`);

    // Старі шаблони опису не мають — для них він порожній.
    const note = typeof r.note === "string" ? r.note.trim() : "";
    if (note.length > NOTE_MAX) throw new Error(`опис — до ${NOTE_MAX} знаків`);

    const prompt = typeof r.prompt === "string" ? r.prompt.trim() : "";
    if (!prompt) throw new Error("порожній промпт — моделі нема що малювати");
    if (prompt.length > PROMPT_MAX) throw new Error(`промпт — до ${PROMPT_MAX} знаків`);

    const model = typeof r.model === "string" ? r.model.trim() : "";
    if (!MODEL.test(model)) throw new Error("не вибрано модель");

    const refs = Array.isArray(r.refs) ? r.refs.filter((x): x is string => typeof x === "string" && !!x.trim()) : [];
    if (refs.length > MAX_REFS) throw new Error(`не більше ${MAX_REFS} референсів`);

    const count = Math.min(Math.max(Math.round(Number(r.count) || 1), 1), MAX_COUNT);
    return {
      name,
      note,
      prompt,
      model,
      refs: [...new Set(refs)],
      params: ThumbTemplateRules.params(r.params),
      options: ThumbTemplateRules.options(r.options),
      count,
      // Старі шаблони поля не мають — і бібліотеку підкладали завжди.
      library: r.library !== false,
    };
  }

  static parse(raw: string | null): ThumbTemplate[] {
    if (!raw) return [];
    try {
      const list: unknown = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      return list.flatMap((item): ThumbTemplate[] => {
        const t = item as Partial<ThumbTemplate> | null;
        if (!t || typeof t.id !== "string") return [];
        try {
          return [{ ...ThumbTemplateRules.normalize(t), id: t.id, updatedAt: Number(t.updatedAt) || 0 }];
        } catch {
          return [];
        }
      });
    } catch {
      return [];
    }
  }

  static serialize(list: readonly ThumbTemplate[]): string {
    return JSON.stringify(list);
  }

  /** Канал → шаблон; криве й чуже відкидається, а не валить сторінку. */
  static parseDefaults(raw: string | null): Record<string, string> {
    if (!raw) return {};
    try {
      const map: unknown = JSON.parse(raw);
      if (!map || typeof map !== "object" || Array.isArray(map)) return {};
      return Object.fromEntries(
        Object.entries(map as Record<string, unknown>).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== "",
        ),
      );
    } catch {
      return {};
    }
  }

  private static params(raw: unknown): Record<string, ThumbParamValue> {
    const out: Record<string, ThumbParamValue> = {};
    if (!raw || typeof raw !== "object") return out;
    for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!PARAM.test(name) || RESERVED.has(name)) continue;
      if (typeof value === "string" && value.trim()) out[name] = value.trim();
      if (typeof value === "number" && Number.isFinite(value)) out[name] = value;
      if (typeof value === "boolean") out[name] = value;
    }
    return out;
  }

  private static options(raw: unknown): Record<string, Record<string, unknown>> {
    const out: Record<string, Record<string, unknown>> = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    for (const [slug, values] of Object.entries(raw as Record<string, unknown>)) {
      if (!/^[a-z0-9._/-]+$/i.test(slug) || !values || typeof values !== "object" || Array.isArray(values)) continue;
      const kept = Object.fromEntries(
        Object.entries(values as Record<string, unknown>).filter(
          ([name, value]) => PARAM.test(name) && value !== undefined && value !== null && value !== "",
        ),
      );
      if (Object.keys(kept).length) out[slug] = JSON.parse(JSON.stringify(kept)) as Record<string, unknown>;
    }
    return out;
  }
}
