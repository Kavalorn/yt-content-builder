import type { ImageModel, ImageParamSpec, ImagePrice, ImageProvider } from "@ycb/contracts";

export type CatalogModel = Omit<ImageModel, "favorite">;

type Row = Record<string, unknown>;

/**
 * Прапорець у каталозі означає «параметр підтримується», а не «значення — так
 * чи ні» (так пише документація Image API). Яке значення надсилати, каже вже
 * схема запиту: `seed` — ціле число. `seed: true` OpenRouter відбиває з 400.
 */
const VALUE_KINDS: Record<string, ImageParamSpec> = {
  seed: { kind: "range", min: null, max: null, step: 1 },
};

/**
 * Єдине місце, де чужий JSON каталогу картинок стає нашими полями.
 *
 * Джерел три. `/api/v1/models?output_modalities=image` — загальний каталог:
 * назва, опис, токенні ціни. `/api/v1/images/models` — каталог Image API:
 * параметри моделі (об'єднання по всіх постачальниках). І
 * `/api/v1/images/models/{id}/endpoints` на кожну модель — постачальники з
 * їхніми справжніми цінами кадру та власними параметрами. Розбір терплячий:
 * незнайоме поле пропускається, а не валить увесь список.
 */
export class ImageCatalogParser {
  /** `endpoints` — відповіді `/endpoints` за id моделі; котрої бракує, та лишається без постачальників. */
  static parse(models: unknown, images: unknown, endpoints: Record<string, unknown> = {}): CatalogModel[] {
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
      byId.set(id, { ...known, params: { ...known.params, ...ImageCatalogParser.params(row.supported_parameters) } });
    }

    for (const [id, model] of byId) {
      const payload = endpoints[id];
      if (!payload) continue;
      const providers = ImageCatalogParser.providers(payload);
      // Параметри постачальників ширші за загальні лише тоді, коли модель
      // прийшла без них (наприклад, Image API її ще не перелічив).
      const params = Object.keys(model.params).length
        ? model.params
        : ImageCatalogParser.mergedParams(payload);
      byId.set(id, { ...model, providers, params });
    }

    return [...byId.values()];
  }

  /** Постачальники моделі з відповіді `/images/models/{id}/endpoints`. */
  static providers(payload: unknown): ImageProvider[] {
    const list = (payload as { endpoints?: unknown } | null)?.endpoints;
    if (!Array.isArray(list)) return [];
    return list.flatMap((raw): ImageProvider[] => {
      if (!raw || typeof raw !== "object") return [];
      const e = raw as Row;
      const slug = ImageCatalogParser.text(e.provider_slug) || ImageCatalogParser.text(e.provider_tag);
      if (!slug) return [];
      return [
        {
          slug,
          name: ImageCatalogParser.text(e.provider_name) || slug,
          prices: ImageCatalogParser.prices(e.pricing),
          passthrough: ImageCatalogParser.unique(ImageCatalogParser.strings(e.allowed_passthrough_parameters)),
        },
      ];
    });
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
      params: ImageCatalogParser.params(row.supported_parameters),
      providers: [],
      link: `https://openrouter.ai/${ImageCatalogParser.slugOf(row, id)}`,
      popularity: null,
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

  /** Коли в моделі параметрів немає — об'єднання параметрів усіх постачальників. */
  private static mergedParams(payload: unknown): Record<string, ImageParamSpec> {
    const list = (payload as { endpoints?: unknown } | null)?.endpoints;
    const out: Record<string, ImageParamSpec> = {};
    if (!Array.isArray(list)) return out;
    for (const e of list) {
      for (const [name, spec] of Object.entries(ImageCatalogParser.params((e as Row | null)?.supported_parameters))) {
        out[name] = ImageCatalogParser.merge(out[name], spec);
      }
    }
    return out;
  }

  private static params(source: unknown): Record<string, ImageParamSpec> {
    const out: Record<string, ImageParamSpec> = {};
    // У загальному каталозі це масив імен без опису — з нього полів не намалюєш.
    if (!source || typeof source !== "object" || Array.isArray(source)) return out;
    for (const [name, raw] of Object.entries(source as Row)) {
      const spec = ImageCatalogParser.spec(name, raw);
      if (spec) out[name] = spec;
    }
    return out;
  }

  private static spec(name: string, raw: unknown): ImageParamSpec | null {
    if (raw === true) return VALUE_KINDS[name] ?? { kind: "boolean" };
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
        // Документація: «будь-яке ціле в [min, max]».
        step: step ?? 1,
        ...(def !== null ? { default: def } : {}),
      };
    }
    if (type === "boolean" || type === "bool") {
      return VALUE_KINDS[name] ?? { kind: "boolean", ...(typeof r.default === "boolean" ? { default: r.default } : {}) };
    }
    return { kind: "other", raw: JSON.stringify(raw) };
  }

  /** Той самий параметр у двох постачальників — ширше з двох. */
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
      // `-1` у роутера `openrouter/auto` — «залежить від моделі», а не ціна.
      if (Number.isFinite(n) && n >= 0) out[key] = n;
    }
    return out;
  }

  private static prices(raw: unknown): ImagePrice[] {
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((line): ImagePrice[] => {
      if (!line || typeof line !== "object") return [];
      const l = line as Row;
      const usd = ImageCatalogParser.number(l.cost_usd);
      const billable = ImageCatalogParser.text(l.billable);
      const unit = ImageCatalogParser.text(l.unit);
      if (usd === null || usd < 0 || !billable || !unit) return [];
      const variant = ImageCatalogParser.text(l.variant);
      return [{ billable, unit, usd, ...(variant ? { variant } : {}) }];
    });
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
