import type { ImageModel, ImageParamSpec } from "@ycb/contracts";

export type CatalogModel = Omit<ImageModel, "favorite">;

type Row = Record<string, unknown>;

/** Скільки прикладів лишати на модель: сітка на панелі, а не галерея. */
const EXAMPLES_LIMIT = 12;
const EXAMPLE_KEY = /example|sample|showcase|gallery|preview/i;
const IMAGE_URL = /^https?:\/\/\S+$/i;

/**
 * Єдине місце, де чужий JSON каталогу картинок стає нашими полями.
 *
 * Джерела два. `/api/v1/models?output_modalities=image` — загальний каталог:
 * назва, опис, ціни, дата. `/api/v1/images/models` — каталог Image API: які
 * параметри приймає модель і в яких межах. Обидва описані в документації
 * побіжно, тож розбір терплячий: незнайоме поле пропускається, а не валить
 * увесь список.
 */
export class ImageCatalogParser {
  static parse(models: unknown, images: unknown): CatalogModel[] {
    const byId = new Map<string, CatalogModel>();

    for (const row of ImageCatalogParser.rows(models)) {
      const id = ImageCatalogParser.idOf(row);
      if (!id) continue;
      byId.set(id, ImageCatalogParser.base(id, row));
    }

    // Image API може знати модель, якої ще немає в загальному каталозі, — тоді
    // вона приходить лише з параметрами, і це краще, ніж не прийти зовсім.
    for (const row of ImageCatalogParser.rows(images)) {
      const id = ImageCatalogParser.idOf(row);
      if (!id) continue;
      const known = byId.get(id) ?? ImageCatalogParser.base(id, row);
      byId.set(id, {
        ...known,
        params: { ...known.params, ...ImageCatalogParser.params(row) },
        pricing: { ...ImageCatalogParser.pricing(row.pricing), ...known.pricing },
        examples: ImageCatalogParser.unique([...known.examples, ...ImageCatalogParser.examples(row)]),
      });
    }

    return [...byId.values()];
  }

  private static base(id: string, row: Row): CatalogModel {
    const architecture = (row.architecture ?? {}) as Row;
    return {
      id,
      name: ImageCatalogParser.text(row.name) || id,
      description: ImageCatalogParser.text(row.description),
      created: ImageCatalogParser.number(row.created),
      pricing: ImageCatalogParser.pricing(row.pricing),
      inputModalities: ImageCatalogParser.strings(architecture.input_modalities),
      params: ImageCatalogParser.params(row),
      examples: ImageCatalogParser.examples(row),
      link: `https://openrouter.ai/${ImageCatalogParser.slugOf(row, id)}`,
    };
  }

  private static rows(payload: unknown): Row[] {
    const data = Array.isArray(payload) ? payload : (payload as { data?: unknown } | null)?.data;
    return Array.isArray(data) ? data.filter((r): r is Row => !!r && typeof r === "object") : [];
  }

  private static idOf(row: Row): string | null {
    for (const key of ["id", "slug", "model", "canonical_slug"]) {
      const value = row[key];
      if (typeof value === "string" && value) return value;
    }
    return null;
  }

  /** Сторінка моделі — за канонічним слагом, якщо він є: у датованих версій адреса інша. */
  private static slugOf(row: Row, id: string): string {
    return ImageCatalogParser.text(row.canonical_slug) || id;
  }

  /**
   * Параметри — у самій моделі або по кінцевих точках. Кінцеві точки
   * об'єднуються: вибір постачальника за нами робить OpenRouter.
   */
  private static params(row: Row): Record<string, ImageParamSpec> {
    const out: Record<string, ImageParamSpec> = {};
    const sources = [row.supported_parameters];
    if (Array.isArray(row.endpoints)) {
      for (const e of row.endpoints) sources.push((e as Row | null)?.supported_parameters);
    }
    for (const source of sources) {
      // У загальному каталозі це масив імен без опису — з нього полів не намалюєш.
      if (!source || typeof source !== "object" || Array.isArray(source)) continue;
      for (const [name, raw] of Object.entries(source as Row)) {
        const spec = ImageCatalogParser.spec(raw);
        if (spec) out[name] = ImageCatalogParser.merge(out[name], spec);
      }
    }
    return out;
  }

  private static spec(raw: unknown): ImageParamSpec | null {
    if (raw === true) return { kind: "boolean" };
    if (!raw || typeof raw !== "object") return null;
    const r = raw as Row;
    const type = ImageCatalogParser.text(r.type).toLowerCase();
    const values = ImageCatalogParser.strings(r.values ?? r.enum ?? r.options, true);

    if (type === "enum" || (!type && values.length)) {
      const def = r.default;
      return { kind: "enum", values, ...(def != null ? { default: String(def) } : {}) };
    }
    if (type === "range" || type === "integer" || type === "number") {
      const def = ImageCatalogParser.number(r.default);
      const step = ImageCatalogParser.number(r.step);
      return {
        kind: "range",
        min: ImageCatalogParser.number(r.min ?? r.minimum),
        max: ImageCatalogParser.number(r.max ?? r.maximum),
        ...(step !== null ? { step } : type === "integer" ? { step: 1 } : {}),
        ...(def !== null ? { default: def } : {}),
      };
    }
    if (type === "boolean" || type === "bool") {
      return { kind: "boolean", ...(typeof r.default === "boolean" ? { default: r.default } : {}) };
    }
    return { kind: "other", raw: JSON.stringify(raw) };
  }

  /** Той самий параметр у двох кінцевих точках — ширше з двох. */
  private static merge(a: ImageParamSpec | undefined, b: ImageParamSpec): ImageParamSpec {
    if (!a) return b;
    if (a.kind === "enum" && b.kind === "enum") {
      return { ...a, values: ImageCatalogParser.unique([...a.values, ...b.values]) };
    }
    if (a.kind === "range" && b.kind === "range") {
      const lo = [a.min, b.min].filter((x): x is number => x !== null);
      const hi = [a.max, b.max].filter((x): x is number => x !== null);
      return { ...a, min: lo.length ? Math.min(...lo) : null, max: hi.length ? Math.max(...hi) : null };
    }
    return a;
  }

  /** Рядки цін → числа. Нерозібране пропускається: «невідомо» не те саме, що «безкоштовно». */
  private static pricing(raw: unknown): Record<string, number> {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(raw as Row)) {
      if (value === null || value === "" || typeof value === "object") continue;
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) out[key] = n;
    }
    return out;
  }

  /**
   * Приклади робіт. Документація про них мовчить, тож шукаємо адреси картинок
   * у полях, чия назва про приклади, на будь-якій глибині.
   */
  private static examples(row: Row): string[] {
    const found: string[] = [];
    const walk = (value: unknown, inside: boolean, depth: number) => {
      if (depth > 4 || found.length >= EXAMPLES_LIMIT) return;
      if (typeof value === "string") {
        if (inside && IMAGE_URL.test(value)) found.push(value);
        return;
      }
      if (Array.isArray(value)) {
        for (const v of value) walk(v, inside, depth + 1);
        return;
      }
      if (value && typeof value === "object") {
        for (const [key, v] of Object.entries(value as Row)) walk(v, inside || EXAMPLE_KEY.test(key), depth + 1);
      }
    };
    walk(row, false, 0);
    return ImageCatalogParser.unique(found).slice(0, EXAMPLES_LIMIT);
  }

  private static text(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
  }

  private static number(value: unknown): number | null {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  private static strings(value: unknown, coerce = false): string[] {
    if (!Array.isArray(value)) return [];
    return value.flatMap((x) =>
      typeof x === "string" ? [x] : coerce && (typeof x === "number" || typeof x === "boolean") ? [String(x)] : [],
    );
  }

  private static unique<T>(list: T[]): T[] {
    return [...new Set(list)];
  }
}
