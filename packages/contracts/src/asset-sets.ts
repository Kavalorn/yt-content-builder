/**
 * Набори бібліотеки — теки файлів з інструкцією, які сервер сам підкладає
 * крокам «Сцени» й «Мініатюра».
 *
 * Що саме підкласти, вирішує не модель, а збіг назв: сервер шукає назви файлів
 * набору в назві, описі й сценарії відео і віддає лише знайдене — сценам разом
 * із секундою, на якій назву вимовлено, мініатюрі — референсами. Модель
 * вирішує тільки, як це показати.
 */

/** `mention` — файл іде, лише коли його назву знайдено в тексті; `always` — ідуть усі; `never` — жоден. */
export type AssetTrigger = "mention" | "always" | "never";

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
  /**
   * Теги для пошуку на сторінці — у мемів це емоції. У пошук назв у тексті
   * відео вони не йдуть: «страх» у сценарії не має підкладати мем.
   */
  tags: string[];
  /**
   * Категорії — який це мем, а не що він каже: «brainrot», «класика»,
   * «мультфільми». Як і теги, лише для пошуку й фільтра на сторінці.
   */
  categories: string[];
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

/** Мем, що пошук поклав у набір: файл, назва, категорії й емоції. */
export type MemeHuntAdded = { file: string; label: string; categories: string[]; tags: string[] };

/** Що Claude назвав, але в набір не лягло: не картинка, задрібна, уже є, не знайшов. */
export type MemeHuntSkipped = { label: string; why: string };

export type MemeHuntStatus = "running" | "ready" | "failed";

/**
 * Пошук мемів за запитом людини — конкретні меми чи під емоцію. Claude шукає в
 * мережі й називає адреси шаблонів; сервер завантажує, перевіряє й одразу кладе
 * в набір з назвою й емоціями. Що не підійде — прибирається з набору, як і будь-який файл.
 */
export type MemeHunt = {
  id: string;
  /** Набір, у який іде знайдене. */
  set: string;
  /** Запит людини своїми словами. */
  prompt: string;
  status: MemeHuntStatus;
  added: MemeHuntAdded[];
  skipped: MemeHuntSkipped[];
  startedAt: number;
  finishedAt: number | null;
  error: string | null;
};

/** Знак, який Claude знайшов замість відкинутого: файл уже завантажено й перевірено сервером. */
export type LogoCandidate = {
  id: string;
  /** Звідки взято. */
  url: string;
  /** Тимчасовий файл — до заміни він не в наборі. */
  path: string;
  name: string;
  bytes: number;
  /** Що це за варіант, словами Claude: «білий напис», «лише знак». */
  note: string;
};

/** Бренд у пошуку: чий знак замінити (`set` і `file`) або додати, якщо його не знайшлось зовсім. */
export type LogoHuntItem = {
  brand: string;
  aliases: string[];
  set: string | null;
  file: string | null;
  /** Відкинутий файл — щоб показати поруч із кандидатами. */
  path: string | null;
  candidates: LogoCandidate[];
  /** Чому кандидатів немає. */
  why: string | null;
};

export type LogoHuntStatus = "running" | "ready" | "failed";

/** Пошук інших знаків: один виклик Claude на кілька брендів. */
export type LogoHunt = {
  id: string;
  /** Задача, з кроку якої пошук почато; `null` — зі сторінки бібліотеки. */
  jobId: string | null;
  status: LogoHuntStatus;
  /** Що з відкинутими знаками не так, словами людини. */
  note: string;
  items: LogoHuntItem[];
  startedAt: number;
  finishedAt: number | null;
  error: string | null;
};

/** Вибір людини: номер бренду в пошуку → id кандидата; бренду без вибору тут немає. */
export type LogoHuntPicks = Record<string, string>;

/** Що замінено чи додано в бібліотеку. */
export type LogoHuntReplaced = { brand: string; file: { set: string; name: string; path: string } };
