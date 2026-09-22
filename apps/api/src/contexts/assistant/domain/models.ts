import type { ModelInfo } from "@ycb/contracts";

/**
 * Каталог моделей: що сильніше, для чого і почім.
 *
 * У формі стояли три слова — `opus`, `sonnet`, `haiku`, — і з них не випливало
 * ні що сильніше, ні в скільки разів дорожче. Вибір робиться раз на відео і
 * коштує різницю в п'ять разів на кожному токені, тож у нього має бути видно
 * ціну.
 *
 * ЗВІДКИ ЦІНИ. Не з голови й не з пам'яті: з таблиці тарифів у самому Claude
 * Code — там кожна модель має `pricing: "tier_5_25"`, а поруч лежить розшифровка
 * тарифу. Псевдоніми теж звідти: `opus` → `claude-opus-5`, `sonnet` →
 * `claude-sonnet-5`, `haiku` → `claude-haiku-4-5`. Звірено з версією CLI від
 * 19 серпня 2026; коли Anthropic змінить прайс, це місце треба оновити руками —
 * тому воно одне.
 *
 * Долари тут за мільйон токенів, як їх рахує Anthropic. Кеш дописано окремо не
 * для повноти: конвеєр читає з кешу більше, ніж пише, і саме ця копійчана
 * ставка вирішує, скільки насправді коштує довгий прогін.
 */

/**
 * Каталог підписки. Чужі моделі сюди не потрапляють: їх приносить pi, і знати
 * про них наперед ніхто не може — каталог OpenRouter міняється щотижня.
 */
export const CLAUDE_MODELS: ModelInfo[] = [
  {
    provider: "anthropic",
    id: "opus",
    title: "Opus 5",
    power: 3,
    rank: "найсильніша",
    purpose: "коли текст мусить бути точним, а сцени складні",
    price: { input: 5, output: 25, cacheRead: 0.5 },
    contextK: 1000,
    free: false,
    confirm: false,
    vision: true,
    reasoning: true,
    tools: true,
  },
  {
    provider: "anthropic",
    id: "sonnet",
    title: "Sonnet 5",
    power: 2,
    rank: "робоча",
    purpose: "типовий вибір — тримає весь конвеєр",
    price: { input: 3, output: 15, cacheRead: 0.3 },
    contextK: 1000,
    free: false,
    confirm: false,
    vision: true,
    reasoning: true,
    tools: true,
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
  },
];

/** Коли ціни звірено — щоб було видно, наскільки вони свіжі. */
export const PRICED_AT = "серпень 2026";
