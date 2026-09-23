import type { ModelInfo } from "@ycb/contracts";

/**
 * Вбудований список моделей підписки — запасний.
 *
 * Справжній список звіряється з самим Claude Code (`application/claude-models.ts`):
 * які моделі акаунту доступні, у що розгортаються псевдоніми, почім і з яким
 * вікном — усе це приходить від CLI. Цей список діє лише доти, доки CLI жодного
 * разу не відповів: на свіжій установці в першу хвилину, у тестах і на знімках
 * договору.
 *
 * Тому тут лише псевдоніми — `opus`, `sonnet`, `haiku`. Вони не старіють: CLI
 * сам розгортає їх у найсвіжішу модель сімейства. Цифри — з реєстру Claude Code
 * 2.1.270 (вересень 2026).
 *
 * Долари тут за мільйон токенів, як їх рахує Anthropic. Кеш дописано окремо не
 * для повноти: конвеєр читає з кешу більше, ніж пише, і саме ця копійчана
 * ставка вирішує, скільки насправді коштує довгий прогін.
 */

const EFFORTS = ["low", "medium", "high", "xhigh", "max"];

export const CLAUDE_MODELS: ModelInfo[] = [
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

/** Звідки ціни вбудованого списку — щоб було видно, наскільки вони свіжі. */
export const PRICED_AT = "вбудований список, вересень 2026";
