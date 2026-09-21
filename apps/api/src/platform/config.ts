import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { which } from "../platform/runtime";

/**
 * Конфіг читається один раз на старті. Він майже весь — це абсолютні шляхи до
 * трьох чужих проєктів, тому головна цінність цього модуля не в самому читанні,
 * а в `assertProjects()`: якщо шлях протух, краще впасти на старті сервера, ніж
 * через дві години озвучки.
 */

export type StepKey =
  | "script"
  | "voice"
  | "music"
  | "assets"
  | "scenes"
  | "render"
  | "thumb"
  | "publish";

export const STEP_KEYS: StepKey[] = [
  "script",
  "voice",
  "music",
  "assets",
  "scenes",
  "render",
  // Мініатюра йде після рендеру: вона нічого не додає до відео, зате може взяти
  // з нього кадр, і не тримає багатогодинний конвеєр заради картинки.
  "thumb",
  // Публікація — остання й єдина незворотна: усе інше живе на диску й
  // переробляється, а завантажене на канал уже побачили.
  "publish",
];

export const STEP_TITLES: Record<StepKey, string> = {
  script: "Сценарій",
  voice: "Озвучка",
  music: "Музична підкладка",
  assets: "Розкладка ассетів",
  scenes: "Сцени Remotion",
  render: "Рендер",
  thumb: "Мініатюра",
  publish: "Публікація",
};

/**
 * Смуги черги — це ПРІОРИТЕТ, а не паралельність.
 *
 * Працює завжди рівно один крок на весь сервер: машина одна, і будь-які двоє
 * одночасно тільки віднімають одне в одного. Рендер бере всі ядра
 * (`config.render.concurrency`), розкладка ассетів — це ffmpeg, а озвучка,
 * музика й мініатюра ділять одну відеокарту на 8 ГБ. Тому слот один, і черга
 * вирішує не «хто з ким», а «хто перший».
 *
 * Смуги ж відповідають на питання, кого брати наступним, коли слот звільнився.
 * Порядок у `LANES` і є порядком обслуговування: спершу те, що ближче до кінця.
 *
 * Чому саме так. Готове відео, якому лишилась мініатюра на дві хвилини, не має
 * чекати, поки чуже двогодинне пройде сценарій і озвучку — тому `tail` перший.
 * Відрендерене відео вигідніше доводити до кінця, ніж починати нове, — тому
 * `render` перед `main`. У сумі це правило «спершу дороби почате»: те саме, за
 * яким усередині смуги початі задачі стоять перед новоствореними.
 */
export type Lane = "main" | "render" | "tail";

/** Порядок обслуговування, від найпріоритетнішої смуги до найменшої. */
export const LANES: Lane[] = ["tail", "render", "main"];

export const LANE_TITLES: Record<Lane, string> = {
  main: "черга створення",
  render: "черга рендеру",
  tail: "черга мініатюри й публікації",
};

export const STEP_LANE: Record<StepKey, Lane> = {
  script: "main",
  voice: "main",
  music: "main",
  assets: "main",
  scenes: "main",
  render: "render",
  thumb: "tail",
  publish: "tail",
};

export type StepMode = "auto" | "confirm";

/**
 * Кроки, які в режимі «підтвердити» питають ДО роботи, а не тільки після.
 *
 * Підтвердження після роботи означає «подивись, що вийшло», і для сценарію це
 * саме те, що треба. Для рендера — ні: він годину тримає відеокарту, і питати
 * про нього постфактум пізно. Публікації тут немає, бо вона й так не робить
 * нічого без окремого дозволу — це її власний механізм, а не режим кроку.
 *
 * Мініатюри тут теж немає, і це не недогляд: без промпта вона нічого не
 * генерує, а вписаний промпт і Є дозволом. Окремі ворота питали б удруге про
 * те саме — і при цьому ДО того, як з'явиться поле, у яке цей промпт вписують.
 */
export const GATED_STEPS: StepKey[] = ["render"];

/**
 * Звернення до Claude: текст для озвучки, сцени Remotion, мініатюра й опис для
 * каналу. Решта кроків детермінована.
 *
 * Мініатюра тут не заради тексту промпта, а заради очей: дифузійна модель
 * малює літери добре, але не щоразу, і єдиний спосіб дізнатись, чи вийшло, —
 * подивитись на кадр. У режимі `авто` це й робить Клод.
 */
export const PROFILE_KEYS = ["script", "scenes", "thumb", "publish"] as const;

export type ProfileKey = (typeof PROFILE_KEYS)[number];

export const PROFILE_TITLES: Record<ProfileKey, string> = {
  script: "Сценарій",
  scenes: "Сцени",
  thumb: "Мініатюра",
  publish: "Опис для YouTube",
};

/** Рівні міркування, які приймає `claude --effort`. */
export const EFFORT_LEVELS = ["low", "medium", "high", "xhigh", "max"] as const;

export type Profile = { model: string; effort: string | null };

export type ServiceName = "tts" | "music" | "thumbs";

export type ServiceConfig = {
  port: number;
  data: string;
  /** Через скільки секунд простою сервіс вивантажує модель з VRAM. 0 — ніколи. */
  idleUnloadSec?: number;
};

export type Config = {
  port: number;
  /**
   * Python-аппи монорепо (`apps/tts|music|thumbs`) — HTTP-сервіси, які сервер
   * піднімає сам на першому виклику. `data` — де лежать їхні виходи, голоси й
   * ваги: це гігабайти, і в репозиторій вони не входять.
   */
  services: Record<ServiceName, ServiceConfig>;
  /**
   * Відео-аппа каналу — Remotion-проєкт `apps/video-<канал>`. Шлях відносний
   * рахується від кореня монорепо.
   */
  video: { app: string };
  claude: {
    bin: string;
    permissionMode: string;
    models: Record<ProfileKey, string>;
    effort: Partial<Record<ProfileKey, string>>;
    /**
     * Кожен виклик іде своєю сесією з відомим наперед ідентифікатором. Ділити
     * стрічку тепер нема між ким — на відео лишилось два звернення, — але id
     * потрібен, щоб розмову можна було відкрити в переглядачі.
     */
    sessions: { enabled: boolean };
    timeoutMs: number;
  };
  tts: { voice: string; retries: number };
  music: {
    seedDurationSec: number;
    bedVolume: number;
    /** Опис треку для ACE-Step. Підкладка має не заважати голосу — цього досить. */
    caption: string;
    bpm: number;
  };
  render: { concurrency: number };
  /**
   * Мініатюра: серія кадрів від Krea 2 Turbo.
   *
   * `count` — довжина серії за один прогін. Число тут не про красу, а про
   * єдину слабку сторону моделі: літери вона малює добре, але не щоразу, і
   * придатний напис виходить приблизно на кожному другому кадрі. Шість — це
   * хвилин п'ять роботи й майже завжди хоч один кадр із чистим текстом.
   */
  thumb: {
    count: number;
    width: number;
    height: number;
    steps: number;
    /**
     * Режим `авто`: мініатюру веде Клод — сам пише промпт, сам дивиться на
     * кадри й вирішує, чи літери вийшли.
     *
     * `batch` — скільки кадрів за один запуск моделі. Не один, бо ваги
     * вантажаться 85 секунд на кожен запуск процесу, а кадр у вже піднятій
     * моделі коштує від сорока п'яти секунд: перевіряти по одному означало б
     * платити за завантаження стільки ж разів, скільки за самі кадри.
     *
     * `rounds` — скільки таких пачок дозволено, поки крок не спиниться й не
     * покличе людину. Межа потрібна саме тому, що кожна пачка — це хвилини
     * відеокарти, а не безплатна спроба.
     */
    auto: {
      batch: number;
      rounds: number;
      /**
       * Тека з еталонами стилю — кілька мініатюр каналу, на які Клод дивиться
       * перед тим, як писати промпт. Шлях відносний рахується від кореня
       * проєкту. Порожня тека не помилка: тоді стиль тримається лише словами.
       */
      refsDir: string;
    };
  };
  /**
   * Канал. Тут лише те, що не є секретом: сам client_secret лежить окремим
   * файлом поза git, бо цей конфіг у git якраз є.
   */
  youtube: {
    /** Файл із консолі Google Cloud. Відносний шлях рахується від кореня проєкту. */
    credentialsFile: string;
    /** Має збігатись із записаним у консолі. Порожньо — береться з порту сервера. */
    redirectUri: string;
    /** Категорія YouTube за замовчуванням: 28 — «Наука і технології». */
    categoryId: string;
    /** Мова відео: йде в defaultLanguage і defaultAudioLanguage. */
    language: string;
    /** Приватність за замовчуванням. Свідомо `private`. */
    privacy: "private" | "unlisted" | "public";
    /**
     * Ділова пошта для блоку «Business Inquiries» в описі.
     *
     * Дописується в КОЖЕН опис — і згенерований, і написаний руками, — бо це
     * єдиний спосіб зв'язатись із каналом, а згадувати про нього щоразу
     * означає рано чи пізно не згадати. Порожньо — блоку не буде зовсім.
     */
    contactEmail?: string;
    /**
     * Запасна довжина секції опису, секунди.
     *
     * Розділи в описі йдуть по блоках сценарію — тих самих, що розділені `<--->`
     * і стали чанками озвучки. Це число працює лише тоді, коли `timeline.csv`
     * із їхніми межами прочитати не вдалось: начитка тоді ріжеться по часу.
     */
    sectionSec?: number;
    /**
     * Добова квота Data API. 10 000 — те, що Google дає без прохання; більше
     * буває лише після схваленої заявки, і тоді число тут перестає збігатись
     * із дійсністю мовчки.
     */
    dailyQuota?: number;
  };
  /**
   * Тренди: спостереження за чужими каналами ніші.
   *
   * Розділу може не бути зовсім — тоді працюють ці ж числа за замовчуванням, а
   * автоматичний обхід стоїть вимкнений.
   */
  trends?: {
    /** Ніша словами — потрібна лише необов'язковому кроку з моделлю. */
    niche?: string;
    /** Скільки днів відео вважається свіжим. Із них і складається дошка. */
    windowDays?: number;
    /**
     * З якого віку відео йде в медіану каналу.
     *
     * Має бути помітно більшим за вікно: медіана — це «скільки набирає типове
     * відео цього каналу», і рахувати її разом зі вчорашніми означає занизити
     * базу рівно на те, що вони ще не набрали.
     */
    matureDays?: number;
    /** Коротші за це вважаються шортсами. Типово дошка їх ховає. */
    shortMaxSec?: number;
    /** Через скільки годин обходити самому. 0 або відсутнє — лише кнопкою. */
    sweepHours?: number;
    /**
     * Необов'язковий крок: назвати теми словами.
     *
     * Уся дошка рахується арифметикою й працює при вимкненій моделі. Це —
     * рівно один виклик на натискання, і типово він вимкнений.
     */
    ideas?: { enabled: boolean; model?: string; effort?: string | null };
  };
  /**
   * Джерела, які пишуть про тему раніше за відео.
   *
   * Квоти YouTube не витрачають — це не Data API, — тому ходити можна часто.
   * Розділу може не бути: тоді працюють ці ж числа за замовчуванням.
   */
  news?: {
    /** Скільки днів тримати новину на стрічці. Далі це вже не привід. */
    windowDays?: number;
    /**
     * Через скільки годин обходити джерела. 0 — лише кнопкою.
     *
     * Година, а не доба: новина живе годинами, і швидкість набору уваги
     * рахується з різниці сусідніх обходів.
     */
    sweepHours?: number;
  };
  studio: { port: number };
  /**
   * Порт сервера даних. Інтерфейс лишається на `port` — там зареєстрована
   * адреса згоди Google і туди ж ходять із телефона, — а сюди він проксіює
   * `/api`.
   */
  api?: { port: number };
  defaultStepModes: Record<StepKey, StepMode>;
};

/**
 * Корінь монорепо: тут config.json, база, секрети й еталони мініатюр.
 *
 * Рахується від зібраного файлу (`apps/api/dist/legacy/config.js`) чи від
 * вихідного (`apps/api/src/legacy/config.ts`) — в обох випадках це чотири
 * рівні вгору, бо `dist` і `src` лежать на одній глибині.
 */
export const REPO_ROOT = path.resolve(__dirname, "..", "..", "..", "..");

/**
 * Конфіг читається синхронно: модулі, які його імпортують, очікують готовий
 * об'єкт уже на етапі завантаження, а верхньорівневий `await` у збірці
 * CommonJS неможливий.
 */
export const config: Config = JSON.parse(
  readFileSync(path.join(REPO_ROOT, "config.json"), "utf8"),
) as Config;

// Windows не віддає порт, поки живі SSE-з'єднання відкритих вкладок, тож після
// вбитого сервера підняти новий на тому ж місці інколи не виходить. `PORT`
// рятує цю ситуацію, не змушуючи правити конфіг.
if (process.env.PORT) config.port = Number(process.env.PORT) || config.port;

/** Профіль виклику з конфігу — основа, яку задача може перекрити. */
export function defaultProfile(key: ProfileKey): Profile {
  return {
    model: config.claude.models[key] ?? "sonnet",
    effort: config.claude.effort?.[key] ?? null,
  };
}

/** Чи заводити сесію з нашим ідентифікатором — заради переглядача розмов. */
export const sessionsOn = (): boolean => config.claude.sessions?.enabled === true;

// Копії артефактів у себе не тримаємо: рендер важить 65 МБ, озвучка 9, підкладка
// 4 — усе це вже лежить у трьох керованих проєктах, і другий примірник означав би
// лише зайві гігабайти й дві правди про те, який файл справжній. У базі
// зберігаються шляхи, а UI віддає файли через /api/file.
/**
 * База.
 *
 * `YCB_DB_PATH` підміняє її на копію — так перевіряють міграції на чистій базі
 * й знімають договір API, не чіпаючи робочу, у якій лежать усі випущені відео.
 */
export const DB_PATH = process.env.YCB_DB_PATH
  ? path.resolve(process.env.YCB_DB_PATH)
  : path.join(REPO_ROOT, "yt-content-builder.sqlite");

/** Шляхи всередині відео-аппи каналу, які потрібні майже кожному кроку. */
const videoRoot = path.resolve(REPO_ROOT, config.video.app);
export const videoApp = {
  root: videoRoot,
  baseAssets: path.join(videoRoot, "base_assets"),
  publicAudio: path.join(videoRoot, "public", "audio"),
  src: path.join(videoRoot, "src"),
  out: path.join(videoRoot, "out"),
  claudeMd: path.join(videoRoot, "CLAUDE.md"),
};

export const ttsProject = {
  root: config.services.tts.data,
  outputProjects: path.join(config.services.tts.data, "output", "projects"),
  voices: path.join(config.services.tts.data, "output", "voices"),
  records: path.join(config.services.tts.data, "records"),
};

/** Кадри мініатюр пише сам сервіс у теку відео; своїх даних у нього — лише кеш. */
export const thumbsProject = {
  root: config.services.thumbs.data,
};

/** Еталони стилю каналу — те, на що Клод дивиться перед написанням промпта. */
export const thumbRefsDir = path.resolve(REPO_ROOT, config.thumb.auto?.refsDir ?? "thumb-refs");

export const musicProject = {
  root: config.services.music.data,
  outputs: path.join(config.services.music.data, "outputs"),
  checkpoints: path.join(config.services.music.data, "checkpoints"),
};

/** Перевірка на старті: усе, без чого пайплайн не поїде взагалі. */
export function assertProjects(): string[] {
  const problems: string[] = [];

  const required: [string, string][] = [
    [config.video.app, videoApp.root],
    [`${config.video.app}/CLAUDE.md`, videoApp.claudeMd],
    ["apps/tts/.venv", path.join(REPO_ROOT, "apps", "tts", ".venv")],
    ["apps/music/.venv", path.join(REPO_ROOT, "apps", "music", ".venv")],
    ["apps/thumbs/.venv", path.join(REPO_ROOT, "apps", "thumbs", ".venv")],
    [
      "apps/music/vendor/ACE-Step-1.5 (git submodule update --init)",
      path.join(REPO_ROOT, "apps", "music", "vendor", "ACE-Step-1.5", "acestep", "handler.py"),
    ],
    ["дані озвучки", ttsProject.root],
    ["дані музики", musicProject.root],
    ["ваги ACE-Step", musicProject.checkpoints],
  ];

  for (const [label, target] of required) {
    if (!existsSync(target)) problems.push(`${label}: не знайдено ${target}`);
  }
  if (!which("uv")) problems.push("uv: немає в PATH — сервіси моделей не запустяться");

  return problems;
}
