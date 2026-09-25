import type { ModelInfo, ProviderId } from "@ycb/contracts";
import { AssistantBridge } from "../../assistant/public-api";

/**
 * Модель для коротких текстових кнопок розвідки: змісту новини й назв відео.
 *
 * Правила ті самі, що й у виборі моделі для відео, і питання про платну
 * модель звучить тими самими словами — де б її не вибирали.
 */

export type TextChoice = { provider: ProviderId; model: string };

export const findModel = (choice: TextChoice): Promise<ModelInfo | null> => AssistantBridge.catalog.find(choice);

/** Питання перед платною моделлю — з ціною або з правдою про usage credits. */
export const paidQuestion = (known: ModelInfo): string =>
  known.credits
    ? `${known.title} не входить у підписку: виклики списуються з usage credits — ` +
      `окремих грошей понад місячну плату. Підтвердьте вибір.`
    : `${known.title} — платна модель: $${known.price.input} за мільйон вхідних токенів ` +
      `і $${known.price.output} за вихідні. Підтвердьте вибір.`;
