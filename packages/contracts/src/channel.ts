/**
 * Словник каналу: те, що в кожного каналу своє.
 *
 * Спільний для сервера й інтерфейсу з тієї ж причини, що й ключі кроків: сервер
 * перевіряє значення за цими списками, панель показує їх же у випадайках, і
 * два окремі списки розійшлися б мовчки.
 */

/** Приватність на каналі. `private` — свідомий типовий вибір. */
export type Privacy = "private" | "unlisted" | "public";

export const PRIVACIES: Privacy[] = ["private", "unlisted", "public"];

/** Категорії YouTube. Список сталий і той самий для всіх регіонів. */
export const YT_CATEGORIES: { id: string; title: string }[] = [
  { id: "28", title: "Наука і технології" },
  { id: "27", title: "Освіта" },
  { id: "22", title: "Люди та блоги" },
  { id: "24", title: "Розваги" },
  { id: "20", title: "Ігри" },
  { id: "26", title: "Як це зробити та стиль" },
  { id: "25", title: "Новини та політика" },
  { id: "10", title: "Музика" },
  { id: "1", title: "Кіно та анімація" },
  { id: "23", title: "Гумор" },
  { id: "17", title: "Спорт" },
  { id: "19", title: "Подорожі та події" },
  { id: "2", title: "Авто" },
  { id: "15", title: "Тварини" },
  { id: "29", title: "Громадська діяльність" },
];

/**
 * Мова відео — те, що YouTube пише в `defaultLanguage` і `defaultAudioLanguage`.
 *
 * Це мова опису й начитки, а не інтерфейсу: за нею YouTube вирішує, кому
 * показувати відео й чи пропонувати автоперекладені субтитри.
 */
export const YT_LANGUAGES: { id: string; title: string }[] = [
  { id: "en", title: "Англійська" },
  { id: "uk", title: "Українська" },
  { id: "ru", title: "Російська" },
  { id: "pl", title: "Польська" },
  { id: "de", title: "Німецька" },
  { id: "fr", title: "Французька" },
  { id: "es", title: "Іспанська" },
  { id: "it", title: "Італійська" },
  { id: "pt", title: "Португальська" },
  { id: "ja", title: "Японська" },
  { id: "ko", title: "Корейська" },
  { id: "zh", title: "Китайська" },
];

/** Межі темпу підкладки: ACE-Step поза ними співає вже не фон, а пісню. */
export const BPM_MIN = 40;
export const BPM_MAX = 200;

/**
 * Час, у якому живуть години виходу: схід США.
 *
 * Годину виходу підбирають під аудиторію, а не під того, хто публікує, — і
 * тримати її треба в часі аудиторії. У місцевому вона щовесни й щоосені
 * з'їжджала б на годину: США й Європа переводять годинники в різні тижні.
 */
export const PUBLISH_ZONE = "America/New_York";

/** Дні тижня від понеділка — у тому ж порядку лежать і години виходу. */
export const WEEKDAY_SHORT = ["пн", "вт", "ср", "чт", "пт", "сб", "нд"];

/**
 * Години виходу за замовчуванням, `PUBLISH_ZONE`, пн…нд.
 *
 * Звична порада для американської аудиторії: у будні — по обіді, за годину-дві
 * до вечірнього піку переглядів, щоб YouTube встиг роздати відео; у п'ятницю й
 * четвер пік раніше, у вихідні — зранку, бо дивляться весь день.
 */
export const DEFAULT_PUBLISH_TIMES = ["14:00", "14:00", "14:00", "12:00", "12:00", "09:00", "09:00"];

/**
 * Своє в кожного каналу — те, що колись було одним рядком у `config.json`.
 *
 * `niche` — ніша словами для кроку з ідеями на дошці трендів. Порожньо — за
 * нішу править назва каналу.
 *
 * `publishTimes` — година виходу на кожен день тижня, пн…нд, `"HH:MM"` у
 * `PUBLISH_ZONE`. Її підставляє відкладена публікація, щойно обрали день.
 *
 * `monetize` — канал у Партнерській програмі YouTube: картка нового відео
 * стоїть із галочкою монетизації. Саму монетизацію API не вмикає — після
 * вивантаження крок дає посилання на неї в Studio й чекає позначки.
 */
export type ChannelSettings = {
  language: string;
  categoryId: string;
  privacy: Privacy;
  musicCaption: string;
  musicBpm: number;
  niche: string;
  publishTimes: string[];
  monetize: boolean;
};

export type ChannelSettingKey = keyof ChannelSettings;

export const CHANNEL_SETTING_KEYS: ChannelSettingKey[] = [
  "language",
  "categoryId",
  "privacy",
  "musicCaption",
  "musicBpm",
  "niche",
  "publishTimes",
  "monetize",
];

/**
 * Через який проєкт Google Cloud канал ходить у YouTube.
 *
 * Від цього залежить квота: вона належить проєкту, і канали одного проєкту
 * ділять ті самі десять тисяч одиниць на добу.
 */
export type ChannelClient = {
  /** Свій проєкт каналу чи спільний із `config.json`. */
  own: boolean;
  /**
   * Номер проєкту — з ним id клієнта й починається. `null` — спільний, чий
   * файл не читається.
   */
  project: string | null;
  /** Id OAuth-клієнта. Не секрет — його видно в адресі згоди. Секрет сюди не йде ніколи. */
  clientId: string | null;
};

/** Установка залежностей відео-аппи — `npm install`, що йде у фоні; одна на всі канали. */
export type AppInstall = {
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  /** Чому не вийшло. `null` — або вийшло, або ще не пробували. */
  error: string | null;
  /** Останні рядки виводу — щоб було видно, що воно рухається. */
  log: string[];
};

/**
 * Тека каналу у відео-аппі — там канал робить свої відео.
 *
 * Відео-аппа одна на всі канали, але все, крім залежностей, у кожного каналу
 * своє: композиції, компоненти, `public/`, ассети й конституція (`CLAUDE.md`).
 */
export type VideoAppInfo = {
  /** Шлях від кореня монорепо: `apps/video/channels/devlogic`. Він же ключ. */
  path: string;
  /** Ім'я теки. */
  name: string;
  exists: boolean;
  /** Схоже на теку каналу: є `src/index.ts` і `src/Root.tsx`. */
  remotion: boolean;
  /** Скільки композицій у ній уже є. */
  videos: number;
  /** Є конституція — `CLAUDE.md`. */
  constitution: boolean;
  /** Тека з `config.json`. */
  isDefault: boolean;
  /** Канал, чиї відео робляться тут. */
  channels: { id: string; title: string }[];
  /** Що з нею не так — словами. `null` — нічого. */
  problem: string | null;
};

export type VideoAppsPayload = {
  apps: VideoAppInfo[];
  /** Де лежать теки каналів: `apps/video/channels`. */
  dir: string;
  /** Сама відео-аппа — спільні залежності й конфіг Remotion: `apps/video`. */
  root: string;
  /** Залежності стоять — без них не збереться ні кадр, ні рендер жодного каналу. */
  installed: boolean;
  install: AppInstall;
};

/** Що приходить у форму нового набору моделей і в його правку. */
export type PresetInput = {
  label: string;
  note?: string | null;
  profiles: Record<string, { provider: string; model: string; effort: string | null }>;
  /**
   * Місце в списку для нового набору; без нього — у кінець.
   *
   * Потрібне «Скасувати» після прибирання: набір, що повернувся в хвіст, виглядає
   * вже іншим списком, ніж той, з якого його щойно прибрали.
   */
  at?: number;
};
