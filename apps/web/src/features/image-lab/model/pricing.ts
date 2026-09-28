import type { ImageModel, ImagePrice, ImageShot } from "@/shared/api";
import type { SortKey } from "@/shared/lib";
import type { ParamValue } from "./params";

/**
 * Скільки коштує кадр, як це називає постачальник.
 *
 * Справжні ціни лежать у постачальників моделі: за штуку (часто з ярусами
 * `1k`/`2k`), за мегапіксель або за токен виходу. Токенні ціни загального
 * каталогу — запасні: там `image` означає вхідну картинку, а не кадр.
 */
export type FramePrice =
  | { unit: "image"; min: number; max: number }
  | { unit: "megapixel"; usd: number }
  | { unit: "token"; usd: number };

const outputLines = (model: ImageModel): ImagePrice[] =>
  model.providers.flatMap((p) => p.prices).filter((l) => l.billable === "output_image");

/** Ярус, що відповідає вибраним параметрам: `2k`, `medium_1k`. */
function variantOf(params: Record<string, ParamValue>): string[] {
  const tier = String(params.resolution ?? params.size ?? "").toLowerCase();
  if (!/^(512|768|1k|2k|4k)$/.test(tier)) return [];
  const quality = params.quality ? String(params.quality).toLowerCase() : null;
  return quality ? [`${quality}_${tier}`, tier] : [tier];
}

export function framePrice(model: ImageModel, params: Record<string, ParamValue> = {}): FramePrice | null {
  const lines = outputLines(model);

  const perImage = lines.filter((l) => l.unit === "image");
  if (perImage.length) {
    const wanted = variantOf(params);
    const exact = perImage.filter((l) => l.variant && wanted.includes(l.variant));
    const pool = exact.length ? exact : perImage;
    const prices = pool.map((l) => l.usd);
    return { unit: "image", min: Math.min(...prices), max: Math.max(...prices) };
  }

  const perMp = lines.find((l) => l.unit === "megapixel");
  if (perMp) return { unit: "megapixel", usd: perMp.usd };

  const perToken = lines.find((l) => l.unit === "token");
  if (perToken) return { unit: "token", usd: perToken.usd };

  const fallback = model.pricing.image_output ?? model.pricing.image_token;
  return fallback !== undefined ? { unit: "token", usd: fallback } : null;
}

/** Мегапікселі кадру мініатюри — ним порівнюють мегапіксельні ціни зі штучними. */
const THUMB_MP = (1280 * 720) / 1e6;

/** Ключ сортування за ціною: кадр 1280×720 у найдешевшому ярусі; токенні — окремо. */
export function priceKey(model: ImageModel): SortKey {
  const price = framePrice(model);
  if (!price) return { rank: 2, value: 0 };
  // Безкоштовна модель порівнювана, хоч би в чому рахувала: нуль токенів — теж нуль.
  if (isFree(price)) return { rank: 0, value: 0 };
  if (price.unit === "image") return { rank: 0, value: price.min };
  if (price.unit === "megapixel") return { rank: 0, value: price.usd * THUMB_MP };
  return { rank: 1, value: price.usd };
}

/** Коротко для рядка списку. */
export function shortPrice(model: ImageModel): string | null {
  const price = framePrice(model);
  if (!price) return null;
  if (isFree(price)) return "$0";
  if (price.unit === "image") return `${range(price.min, price.max)}/кадр`;
  if (price.unit === "megapixel") return `$${trim(price.usd)}/Мп`;
  return `$${trim(price.usd * 1e6)}/M ток.`;
}

/**
 * Кошторис прогону. Штучну ціну множимо на кадри, мегапіксельну — ще й на
 * площу, якщо розмір задано. Токенну наперед не порахуєш: тоді — середнє
 * того, що модель уже коштувала тут.
 */
export function estimate(
  model: ImageModel,
  params: Record<string, ParamValue>,
  count: number,
  target: { width: number; height: number } | null,
  history: ImageShot[],
): string {
  const price = framePrice(model, params);
  if (price && isFree(price)) return "безкоштовно";
  if (price?.unit === "image") return `≈ ${range(price.min * count, price.max * count)}`;
  if (price?.unit === "megapixel" && target) {
    return `≈ $${trim(price.usd * ((target.width * target.height) / 1e6) * count)}`;
  }
  const paid = history.map((s) => s.cost).filter((c): c is number => c !== null);
  if (paid.length) {
    const mean = paid.reduce((a, b) => a + b, 0) / paid.length;
    return `≈ $${trim(mean * count)} за минулими`;
  }
  if (price?.unit === "megapixel") return `$${trim(price.usd)}/Мп`;
  return "ціну назве OpenRouter";
}

const BILLABLE: Record<string, string> = {
  output_image: "кадр",
  input_image: "вхідна картинка",
  input_reference: "референс",
  input_text: "текст",
  input_font: "шрифт",
};
const UNIT: Record<string, string> = { image: "шт.", megapixel: "Мп", request: "запит" };

/** Рядок ціни для підказки: «кадр 2k: $0.075/шт.», «кадр: $60/M ток.». */
export function priceLine(line: ImagePrice): string {
  const what = `${BILLABLE[line.billable] ?? line.billable}${line.variant ? ` ${line.variant}` : ""}`;
  if (line.usd === 0) return `${what}: 0`;
  if (line.unit === "token") return `${what}: $${trim(line.usd * 1e6)}/M ток.`;
  return `${what}: $${trim(line.usd)}/${UNIT[line.unit] ?? line.unit}`;
}

const isFree = (price: FramePrice) =>
  price.unit === "image" ? price.max === 0 : price.usd === 0;

const range = (min: number, max: number) =>
  min === max ? `$${trim(min)}` : `$${trim(min)}–${trim(max)}`;

const trim = (usd: number) => String(Number(usd.toFixed(usd < 0.01 ? 4 : 3)));
