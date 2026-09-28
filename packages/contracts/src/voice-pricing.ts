import type { VoiceProvider } from "./wire";

export type VoiceCost = { min: number; max: number };

/**
 * Ціна запису в пісочниці голосу — одна на сервер і сторінку.
 *
 * Майже всі моделі мовлення рахують знаками тексту, тож ціну видно ще до
 * кнопки. Постачальників буває кілька й за різну ціну (Kokoro на DeepInfra
 * вшестеро дешевший, ніж на Together), а кого вибере OpenRouter, наперед не
 * відомо — звідси вилка. Постачальник, що рахує токенами звуку, в оцінку не
 * йде: скільки їх вийде, знає лише модель, і справжню ціну покаже вже запис.
 */
export const VoicePricing = {
  /** Долари за знак — від найдешевшого до найдорожчого постачальника; `null` — усі рахують токенами. */
  perChar(providers: readonly VoiceProvider[]): VoiceCost | null {
    const prices = providers.flatMap((p) => (p.perChar === null ? [] : [p.perChar]));
    return prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null;
  },

  estimate(providers: readonly VoiceProvider[], chars: number, takes = 1): VoiceCost | null {
    const price = VoicePricing.perChar(providers);
    return price ? { min: price.min * chars * takes, max: price.max * chars * takes } : null;
  },
};
