import type { ImageParamSpec } from "@/shared/api";

export type ParamValue = string | number | boolean;

/** Параметри, під які пісочниця поля не малює: їм потрібні файли, а не значення. */
export const SKIPPED_PARAMS = new Set(["input_references", "prompt", "model", "n"]);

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
