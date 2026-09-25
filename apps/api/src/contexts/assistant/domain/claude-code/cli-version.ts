import type { CliModel } from "./cli-models";

export class CliVersion {
  /** Порівняння по числах: `2.1.9` старіша за `2.1.10`. */
  static isOlder(version: string, than: string): boolean {
    const a = version.split(".").map(Number);
    const b = than.split(".").map(Number);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const diff = (a[i] ?? 0) - (b[i] ?? 0);
      if (diff !== 0) return diff < 0;
    }
    return false;
  }

  /** До якої версії просить оновитись пункт меню; `null` — не просить. */
  static requiredBy(model: CliModel): string | null {
    return model.description?.match(/update to v?(\d+(?:\.\d+)+)\+?/i)?.[1] ?? null;
  }
}
