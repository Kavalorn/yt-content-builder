import type { ModelInfo } from "@/shared/api";

/**
 * Ціна моделі одним рядком — однаково в списку моделей і в рядку вибору.
 *
 * Від'ємна ціна означає, що її ніхто не назвав: так приходять нові моделі, яких
 * ще немає в реєстрі Claude Code, і маршрутизатори OpenRouter. Показати там
 * «$-1» — значить збрехати цифрою.
 */
export const priceText = (model: ModelInfo): string =>
  model.free
    ? "безкоштовно"
    : model.price.input < 0
      ? "ціна невідома"
      : `$${model.price.input} / $${model.price.output}`;
