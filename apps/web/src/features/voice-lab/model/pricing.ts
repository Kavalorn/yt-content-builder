import { VoicePricing, type VoiceModel, type VoiceProvider, type VoiceTake } from "@/shared/api";
import type { SortKey } from "@/shared/lib";

/**
 * Долари без хвостових нулів. Ціни тут крихітні — сто знаків Kokoro коштують
 * шість тисячних цента, — тож дрібні суми пишуться двома значущими цифрами,
 * а не округлюються до нуля.
 */
export const usd = (value: number): string =>
  value === 0 || value >= 0.01 ? String(Number(value.toFixed(4))) : String(Number(value.toPrecision(2)));

/** Коротко для рядка списку: найнижча ціна тисячі знаків. */
export function shortPrice(model: VoiceModel): string | null {
  const perChar = VoicePricing.perChar(model.providers);
  if (perChar) return perChar.min === 0 ? "$0" : `$${usd(perChar.min * 1000)}/1k`;
  return model.providers.length ? "токени" : null;
}

/** Ключ сортування за ціною: знак у найдешевшого постачальника; токенні — окремо, за токен звуку. */
export function priceKey(model: VoiceModel): SortKey {
  const perChar = VoicePricing.perChar(model.providers);
  if (perChar) return { rank: 0, value: perChar.min };
  const tokens = model.providers.flatMap((p) => (p.perToken ? [p.perToken.output] : []));
  return tokens.length ? { rank: 1, value: Math.min(...tokens) } : { rank: 2, value: 0 };
}

/** Ціна одного постачальника — для підказки біля моделі. */
export function providerLine(p: VoiceProvider): string {
  if (p.perChar !== null) return p.perChar === 0 ? "безкоштовно" : `$${usd(p.perChar * 1000)} за 1k знаків`;
  if (p.perToken) {
    return `$${usd(p.perToken.input * 1e6)} за 1M токенів тексту, $${usd(p.perToken.output * 1e6)} — звуку`;
  }
  return "ціну не названо";
}

/** Скільки коштуватиме прогін — поруч із кнопкою. */
export function estimateLine(model: VoiceModel, chars: number, takes: number): string {
  if (!chars) return "";
  const cost = VoicePricing.estimate(model.providers, chars, takes);
  if (!cost) return "ціна — після запису";
  if (cost.max === 0) return "безкоштовно";
  return cost.min === cost.max ? `≈$${usd(cost.min)}` : `≈$${usd(cost.min)}–${usd(cost.max)}`;
}

/** Справжня ціна, а поки її немає — оцінка з «≈». */
export function takePrice(take: VoiceTake): string | null {
  if (take.cost !== null) return `$${usd(take.cost)}`;
  if (take.estimate !== null) return `≈$${usd(take.estimate)}`;
  return null;
}
