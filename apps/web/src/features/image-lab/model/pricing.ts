import type { ImageModel } from "@/shared/api";

/** Ключі цін, що означають «за картинку» чи «за запит», — у порядку, в якому їм вірити. */
const PER_IMAGE = ["image", "image_output", "per_image", "output_image", "request"];

/** Поріг між ціною за токен і ціною за штуку: токен дешевший за десяту частку цента. */
const TOKEN_PRICE = 0.001;

/** Одна ціна рядком: токенні — за мільйон, штучні — як є. */
export function priceLabel(key: string, usd: number): string {
  if (usd === 0) return `${key}: 0`;
  return usd < TOKEN_PRICE ? `${key}: $${(usd * 1e6).toFixed(2)}/M ток.` : `${key}: $${trim(usd)}`;
}

/** Ціна кадру, якщо каталог її називає прямо; інакше `null` — вгадувати не беремось. */
export function perImage(model: ImageModel): number | null {
  for (const key of PER_IMAGE) {
    const usd = model.pricing[key];
    if (usd !== undefined && usd >= TOKEN_PRICE) return usd;
  }
  return null;
}

/** Коротко для рядка списку: ціна кадру або вихідних токенів. */
export function shortPrice(model: ImageModel): string | null {
  const image = perImage(model);
  if (image !== null) return `$${trim(image)}/кадр`;
  const out = model.pricing.completion;
  if (out !== undefined && out > 0) return `$${(out * 1e6).toFixed(2)}/M`;
  if (Object.keys(model.pricing).length && Object.values(model.pricing).every((v) => v === 0)) return "0";
  return null;
}

const trim = (usd: number) => String(Number(usd.toFixed(4)));
