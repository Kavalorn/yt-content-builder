import type { ModelInfo } from "@ycb/contracts";

const EFFORTS = ["low", "medium", "high", "xhigh", "max"];

/**
 * Запасний список, поки Claude Code жодного разу не відповів. Лише
 * псевдоніми: CLI сам розгортає їх у найсвіжішу модель сімейства.
 * Цифри — з реєстру Claude Code 2.1.270, долари за мільйон токенів.
 */
export const BUILTIN_CLAUDE_MODELS: readonly ModelInfo[] = [
  {
    provider: "anthropic",
    id: "opus",
    title: "Opus 5",
    power: 3,
    rank: "сильна",
    purpose: "коли текст мусить бути точним, а сцени складні",
    price: { input: 5, output: 25, cacheRead: 0.5 },
    contextK: 1000,
    free: false,
    confirm: false,
    vision: true,
    reasoning: true,
    tools: true,
    efforts: EFFORTS,
  },
  {
    provider: "anthropic",
    id: "sonnet",
    title: "Sonnet 5",
    power: 2,
    rank: "робоча",
    purpose: "типовий вибір — тримає весь конвеєр",
    price: { input: 2, output: 10, cacheRead: 0.2 },
    contextK: 1000,
    free: false,
    confirm: false,
    vision: true,
    reasoning: true,
    tools: true,
    efforts: EFFORTS,
  },
  {
    provider: "anthropic",
    id: "haiku",
    title: "Haiku 4.5",
    power: 1,
    rank: "найдешевша",
    purpose: "прогін «на перевірку»: дешево, але текст простіший",
    price: { input: 1, output: 5, cacheRead: 0.1 },
    contextK: 200,
    free: false,
    confirm: false,
    vision: true,
    reasoning: true,
    tools: true,
    efforts: [],
  },
];

export const BUILTIN_PRICED_AT = "вбудований список, вересень 2026";
