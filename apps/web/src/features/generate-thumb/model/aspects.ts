/**
 * Розміри кадру, які модель вважає своїми.
 *
 * Числа не придумані: Krea 2 стискає картинку VAE у вісім разів і пакує латенти
 * в патчі 2×2, тож на один токен зображення припадає шістнадцять пікселів по
 * кожній осі. Звідси обидва правила: сторона мусить ділитись на 16 (інакше
 * пайплайн округлить її вгору сам і намалює не той розмір, який просили), а
 * ціна кадру — це `(w/16) × (h/16)` токенів.
 *
 * Саме тому список складений навколо мегапікселя, а не навколо «красивих»
 * чисел: 1344×768 і 896×1152 коштують однакові 4032 токени, тобто вибір
 * співвідношення сторін у цьому ряду безплатний. А 1536² це вже 2.25×, і
 * 2048² — 4×, тому вони підписані ціною: на 8 ГБ відеопам'яті це помітно.
 */
export type Aspect = {
  id: string;
  /** Співвідношення сторін — те, за чим сюди й приходять. */
  ratio: string;
  label: string;
  width: number;
  height: number;
};

export const ASPECTS: Aspect[] = [
  // Перший рядок — той самий розмір, у якому мініатюру робить крок 7. Він тут
  // не для повноти: підбираючи промпт під відео, дивитись треба саме на нього.
  { id: "yt", ratio: "16:9", label: "мініатюра YouTube", width: 1280, height: 720 },
  { id: "wide", ratio: "16:9", label: "широкий", width: 1344, height: 768 },
  { id: "landscape", ratio: "4:3", label: "альбомний", width: 1152, height: 896 },
  { id: "square", ratio: "1:1", label: "квадрат", width: 1024, height: 1024 },
  { id: "portrait", ratio: "3:4", label: "портрет", width: 896, height: 1152 },
  { id: "tall", ratio: "9:16", label: "вертикальний", width: 768, height: 1344 },
  { id: "cinema", ratio: "21:9", label: "кінокадр", width: 1536, height: 656 },
  { id: "large", ratio: "1:1", label: "великий", width: 1536, height: 1536 },
  { id: "max", ratio: "1:1", label: "максимум", width: 2048, height: 2048 },
];

/** Крок сітки: скільки пікселів в одному токені зображення по кожній осі. */
export const PIXELS_PER_TOKEN = 16;

export const snapTo16 = (px: number) =>
  Math.max(PIXELS_PER_TOKEN, Math.ceil(px / PIXELS_PER_TOKEN) * PIXELS_PER_TOKEN);

export const imageTokens = (width: number, height: number) =>
  (snapTo16(width) / PIXELS_PER_TOKEN) * (snapTo16(height) / PIXELS_PER_TOKEN);

/** Ціна відносно квадрата 1024×1024 — саме нею міряють час і пам'ять. */
export const relativeCost = (width: number, height: number) =>
  imageTokens(width, height) / imageTokens(1024, 1024);

/** Який пресет зараз обрано; `null` — розмір набрали руками. */
export const matchAspect = (width: number, height: number): Aspect | null =>
  ASPECTS.find((a) => a.width === width && a.height === height) ?? null;

/**
 * Співвідношення сторін словами — для розміру, набраного руками.
 *
 * Без цього поле «свій розмір» німе: 1360×768 це майже 16:9, але побачити це в
 * двох числах важче, ніж прочитати.
 */
export function ratioOf(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const d = gcd(width, height) || 1;
  const w = width / d;
  const h = height / d;
  // Дроби на кшталт 85:48 нікому нічого не кажуть — тоді краще десятковим.
  if (w > 32 || h > 32) return `${(width / height).toFixed(2)}:1`;
  return `${w}:${h}`;
}
