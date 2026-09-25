export type Price = { input: number; output: number; cacheRead: number };

export type FamilyProfile = {
  power: number;
  rank: string;
  purpose: string;
  price: Price;
  contextK: number;
};

/** Запас на випадок, коли реєстр CLI не прочитався. Цифри — з Claude Code 2.1.270. */
const PROFILES: Record<string, FamilyProfile> = {
  fable: {
    power: 3,
    rank: "найсильніша",
    purpose: "для найважчого й найдовшого",
    price: { input: 10, output: 50, cacheRead: 0.25 },
    contextK: 1000,
  },
  opus: {
    power: 3,
    rank: "сильна",
    purpose: "коли текст мусить бути точним, а сцени складні",
    price: { input: 5, output: 25, cacheRead: 0.5 },
    contextK: 1000,
  },
  sonnet: {
    power: 2,
    rank: "робоча",
    purpose: "типовий вибір — тримає весь конвеєр",
    price: { input: 2, output: 10, cacheRead: 0.2 },
    contextK: 1000,
  },
  haiku: {
    power: 1,
    rank: "найдешевша",
    purpose: "прогін «на перевірку»: дешево, але текст простіший",
    price: { input: 1, output: 5, cacheRead: 0.1 },
    contextK: 200,
  },
};

/**
 * Решта сімейств ставиться лише з підтвердженням, навіть якщо CLI про гроші
 * промовчав: Fable 5.1 на Pro списує usage credits.
 */
const INCLUDED_IN_SUBSCRIPTION = new Set(["opus", "sonnet", "haiku"]);

export class ClaudeFamily {
  /** `claude-opus-5-5` → `opus`, `claude-3-5-haiku` → `haiku`. */
  static of(idOrTitle: string): string {
    const parts = idOrTitle.toLowerCase().replace(/^claude-/, "").split(/[-\s]/);
    return parts.find((p) => /^[a-z]+$/.test(p)) ?? "claude";
  }

  /** `claude-opus-5-5` → «Opus 5.5», `claude-haiku-4-5-20251001` → «Haiku 4.5». */
  static titleFromId(id: string): string {
    const bare = id.replace(/\[.*\]$/, "").replace(/^claude-/, "").replace(/-\d{8}$/, "");
    const parts = bare.split("-");
    const family = parts.find((p) => /^[a-z]+$/.test(p));
    if (!family) return id;
    const version = parts.filter((p) => /^\d+$/.test(p)).join(".");
    return `${family[0]!.toUpperCase()}${family.slice(1)}${version ? ` ${version}` : ""}`;
  }

  static profile(family: string): FamilyProfile | undefined {
    return PROFILES[family];
  }

  static isIncludedInSubscription(family: string): boolean {
    return INCLUDED_IN_SUBSCRIPTION.has(family);
  }
}
