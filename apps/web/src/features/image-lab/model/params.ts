import type { ImageModel, ImageParamSpec } from "@/shared/api";

export type ParamValue = string | number | boolean;

/**
 * Параметри, під які пісочниця окремого поля з каталогу не малює: промпт,
 * кількість і розмір у неї спільні для всіх моделей, а референси — картинки,
 * а не значення.
 */
export const SKIPPED_PARAMS = new Set(["input_references", "prompt", "model", "n", "stream", "size"]);

/** Поля, що мовчать, коли розмір задано пікселями: OpenRouter відбиває незбіг. */
export const SIZE_OVERRIDES = new Set(["aspect_ratio", "resolution"]);

/** Готові розміри: YouTube хоче 1280×720, решта — те саме 16:9 більшим. */
export const SIZE_PRESETS = ["1280x720", "1920x1080", "2560x1440"] as const;

/**
 * Початкові значення полів. YouTube хоче 16:9 — якщо модель його вміє, з нього
 * й починаємо; решта — як радить каталог або не надсилається зовсім.
 */
export function initialParams(params: Record<string, ImageParamSpec>): Record<string, ParamValue> {
  const out: Record<string, ParamValue> = {};
  for (const [name, spec] of Object.entries(params)) {
    if (SKIPPED_PARAMS.has(name)) continue;
    if (name === "aspect_ratio" && spec.kind === "enum" && spec.values.includes("16:9")) {
      out[name] = "16:9";
    } else if (spec.kind !== "other" && spec.default !== undefined) {
      out[name] = spec.default;
    }
  }
  return out;
}

/** `"1280x720"` → пікселі; порожньо чи криво — `null`. */
export function parseSize(size: string): { width: number; height: number } | null {
  const m = /^(\d{2,5})x(\d{2,5})$/.exec(size.trim());
  if (!m) return null;
  const width = Number(m[1]);
  const height = Number(m[2]);
  const ok = (side: number) => side >= 64 && side <= 8192;
  return ok(width) && ok(height) ? { width, height } : null;
}

/** Стеля Image API на референси в одному запиті. */
const MAX_REFS = 16;

export type RefLimits = { min: number; max: number; /** Межу назвав каталог, а не вгадали ми. */ known: boolean };

/**
 * Скільки референсів модель бере: `null` — не бере зовсім.
 *
 * Буває, що каталог моделі не описує жодного параметра (Meta Muse Image), хоча
 * картинки на вхід вона бере, — тоді референси дозволені до стелі API, а
 * справжню межу, якщо що, назве OpenRouter.
 */
export function refLimits(model: ImageModel): RefLimits | null {
  const spec = model.params.input_references;
  if (spec?.kind === "range") {
    if (spec.max === 0) return null;
    return { min: spec.min ?? 0, max: spec.max ?? MAX_REFS, known: spec.max !== null };
  }
  return model.inputModalities.includes("image") ? { min: 0, max: MAX_REFS, known: false } : null;
}

/** Власні параметри постачальників моделі, без повторів, — і хто з постачальників який бере. */
export function passthroughKeys(model: ImageModel): string[] {
  return [...new Set(model.providers.flatMap((p) => p.passthrough))];
}

/**
 * Значення поля постачальника: типів каталог не називає, тож число — числом,
 * `true`/`false` — прапорцем, `{…}`/`[…]` — JSON, решта — рядком.
 */
export function passthroughValue(raw: string): unknown {
  const text = raw.trim();
  if (!text) return undefined;
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  if (text === "true" || text === "false") return text === "true";
  if (/^[[{]/.test(text)) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }
  return text;
}

/** Поля постачальника → `provider.options`: кожному постачальнику — лише ті ключі, що він бере. */
export function providerOptions(
  model: ImageModel,
  values: Record<string, string>,
): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {};
  for (const provider of model.providers) {
    const own: Record<string, unknown> = {};
    for (const key of provider.passthrough) {
      const value = passthroughValue(values[key] ?? "");
      if (value !== undefined) own[key] = value;
    }
    if (Object.keys(own).length) out[provider.slug] = own;
  }
  return out;
}
