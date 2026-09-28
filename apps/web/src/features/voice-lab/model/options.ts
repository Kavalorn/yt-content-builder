import type { VoiceModel } from "@/shared/api";

export type ProviderOptions = Record<string, Record<string, unknown>>;

/**
 * Куди постачальник бере опис подачі. Окремим полем, а не в тексті: Gemini
 * читає текст дослівно, і «говори тихо» посеред нього було б озвучено.
 * OpenRouter передає кожному постачальнику лише його частину.
 */
const STYLE: Record<string, (style: string) => Record<string, unknown>> = {
  "google-ai-studio": (style) => ({ speech_metadata: { style } }),
  "google-vertex": (style) => ({ speech_metadata: { style } }),
  azure: (style) => ({ style }),
  openai: (style) => ({ instructions: style }),
};

/** Постачальники моделі, яким є куди покласти стиль. */
export const styleSlugs = (model: VoiceModel): string[] => [
  ...new Set(model.providers.map((p) => p.slug).filter((slug) => slug in STYLE)),
];

export function styleOptions(model: VoiceModel, style: string): ProviderOptions {
  const text = style.trim();
  if (!text) return {};
  return Object.fromEntries(styleSlugs(model).map((slug) => [slug, STYLE[slug]!(text)]));
}

/** Сирий `provider.options` з поля: постачальник → об'єкт його параметрів. */
export function parseOptions(raw: string): { value: ProviderOptions; error: string | null } {
  if (!raw.trim()) return { value: {}, error: null };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { value: {}, error: "не JSON" };
  }
  const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
  if (!isObject(value) || !Object.values(value).every(isObject)) {
    return { value: {}, error: "потрібно {постачальник: {…}}" };
  }
  return { value: value as ProviderOptions, error: null };
}

/** Стиль і сире поле разом; сире переважує — ним правлять те, чого стиль не вміє. */
export function mergeOptions(base: ProviderOptions, extra: ProviderOptions): ProviderOptions {
  const out: ProviderOptions = { ...base };
  for (const [slug, values] of Object.entries(extra)) out[slug] = { ...(out[slug] ?? {}), ...values };
  return out;
}
