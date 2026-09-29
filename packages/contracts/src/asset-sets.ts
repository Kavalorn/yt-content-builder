/**
 * Набори бібліотеки — теки файлів з інструкцією, які сервер сам підкладає
 * крокам «Сцени» й «Мініатюра».
 *
 * Що саме підкласти, вирішує не модель, а збіг назв: сервер шукає назви файлів
 * набору в назві, описі й сценарії відео і віддає лише знайдене — сценам разом
 * із секундою, на якій назву вимовлено, мініатюрі — референсами. Модель
 * вирішує тільки, як це показати.
 */

/** `mention` — файл іде, лише коли його назву знайдено в тексті; `always` — ідуть усі. */
export type AssetTrigger = "mention" | "always";

/** Кроки, яким набір може підкладати файли. */
export type AssetTarget = "scenes" | "thumb";

/** Чи підкладати набір кроку і що сказати моделі про його файли. */
export type AssetUse = { on: boolean; prompt: string };

/** Тон знаку: темний SVG зникає на темному тлі каналу, світлий — на білому. */
export type AssetTone = "dark" | "light" | "color";

export type AssetFile = {
  name: string;
  path: string;
  bytes: number;
  /** Назви, за якими файл упізнається в тексті. */
  aliases: string[];
  /** Назв не задавали — вони з імені файлу й `<title>` SVG. */
  auto: boolean;
  /** Лише для SVG; `null` — не SVG або кольори не прочитались. */
  tone: AssetTone | null;
};

export type AssetSet = {
  /** Ім'я теки набору — воно ж ідентифікатор. */
  id: string;
  name: string;
  trigger: AssetTrigger;
  scenes: AssetUse;
  thumb: AssetUse;
  files: AssetFile[];
};

export type AssetSetInput = Pick<AssetSet, "name" | "trigger" | "scenes" | "thumb">;

/** Що знайшлося в пробному тексті: набір, файл і скільки разів. */
export type AssetProbeHit = { set: string; file: string; label: string; count: number };

/** Файл бібліотеки, що піде мініатюрі референсом. */
export type ThumbLibraryFile = { set: string; label: string; path: string };

/**
 * Що з бібліотеки піде мініатюрі: файли, що влізли в ліміт моделі, — у тому
 * порядку, в якому підуть; `found` — скільки знайдено всього.
 */
export type ThumbLibraryPlan = { files: ThumbLibraryFile[]; found: number };
