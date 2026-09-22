import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { which } from "./runtime";
import type {
  Ability,
  Lane,
  Profile,
  ProfilePreset,
  ProviderId,
  StepKey,
  StepMode,
} from "@ycb/contracts";

/**
 * Словник кроків і смуг живе в `@ycb/contracts`: ним говорять і сервер, і
 * інтерфейс, а копія в кожному з них одного разу вже розійшлася б мовчки.
 * Тут він лише проходить наскрізь — щоб решта сервера, як і раніше, брала
 * `STEP_KEYS` із конфігу, а не знала про пакет.
 */
export type { Ability, Lane, Profile, ProviderId, StepKey, StepMode } from "@ycb/contracts";
export { CHARS_PER_SEC, GATED_STEPS, LANES, STEP_KEYS, STEP_LANE } from "@ycb/contracts";

/**
 * Конфіг читається один раз на старті. Він майже весь — це абсолютні шляхи до
 * трьох чужих проєктів, тому головна цінність цього модуля не в самому читанні,
 * а в `assertProjects()`: якщо шлях протух, краще впасти на старті сервера, ніж
 * через дві години озвучки.
 */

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

export const LANE_TITLES: Record<Lane, string> = {
  main: "черга створення",
  render: "черга рендеру",
  tail: "черга мініатюри й публікації",
};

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

/**
 * Що кожен вид виклику вимагає від моделі.
 *
 * Оголошується тут, бо це знання спільне: сервер за ним відмовляє в непридатній
 * моделі, панель — показує рядок недоступним. Значення мусять збігатися з тим,
 * що передає саме місце виклику (`needs` у `callModel`), і саме тому їх чотири,
 * а не сорок: видів виклику стільки ж, скільки профілів.
 */
export const PROFILE_ABILITIES: Record<ProfileKey, Ability> = {
  // Пише сценарій у файл і читає джерела — інструменти й веб.
  script: "agent",
  // Будує композицію Remotion: файли, збірка, лінт.
  scenes: "agent",
  // Дивиться на кадри мініатюри — без картинок тут нема про що говорити.
  thumb: "vision",
  // Картка публікації: усе потрібне вже в промпті.
  publish: "text",
};

export const PROFILE_TITLES: Record<ProfileKey, string> = {
  script: "Сценарій",
  scenes: "Сцени",
  thumb: "Мініатюра",
  publish: "Опис для YouTube",
};

/** Частковий вибір моделі з конфігу: чого немає — береться з типового. */
export type ProfilePatch = { provider?: ProviderId; model?: string; effort?: string | null };

/** Рівні міркування, які приймає `claude --effort`. */
export const EFFORT_LEVELS = ["low", "medium", "high", "xhigh", "max"] as const;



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
  /**
   * Типовий вибір моделі на кожен вид виклику.
   *
   * Секції може не бути зовсім — тоді типовим лишається те, що в `claude`, і
   * це підписка. Так конфіг, написаний до появи чужих провайдерів, працює далі
   * без єдиної правки.
   */
  assistant?: {
    defaults?: Partial<Record<ProfileKey, ProfilePatch>>;
    /**
     * Готові набори моделей на всі види виклику одразу.
     *
     * Вибір моделі — це чотири рішення, які мають сенс лише разом: сильна
     * модель на сцени й слабка на сценарій дає гірший результат, ніж рівна
     * пара посередині. А щоб порівняти два таких набори, їх треба перемикати
     * цілком — інакше порівнюються не набори, а те, що встигло змінитись між
     * ними.
     *
     * Живуть у конфігу, а не в базі, навмисно: це не налаштування на день, а
     * записаний дослід, який має пережити і перезапуск, і чисту базу.
     */
    presets?: {
      id: string;
      label: string;
      note?: string;
      profiles: Partial<Record<ProfileKey, ProfilePatch>>;
    }[];
    /**
     * Скільки разів перепитати провайдера, коли він відповів помилкою.
     *
     * Ті самі чотири числа, що й у налаштуваннях pi, і з тим самим змістом:
     * затримка росте вдвічі від `baseDelayMs` і впирається в `maxAgentDelayMs`.
     */
    retry?: {
      enabled?: boolean;
      maxRetries?: number;
      baseDelayMs?: number;
      maxAgentDelayMs?: number;
      sharedPoolDelayMs?: number;
      maxStallMs?: number;
    };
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
  /**
   * Аналітика власного каналу.
   *
   * Обхід коштує три одиниці квоти з десяти тисяч на добу, тож ходити можна
   * часто. Сенсу в цьому, втім, мало: числа YouTube оновлює із затримкою в
   * години, а крива будується по днях.
   */
  analytics?: {
    /** Через скільки годин оновлювати самому. 0 або відсутнє — лише кнопкою. */
    sweepHours?: number;
    /** Скільки днів історії тримати. Старіше прибирається обходом. */
    historyDays?: number;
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
  return fill(key, config.assistant?.defaults?.[key]);
}

/** Частковий вибір, доповнений типовим: у пресеті може бути названо не все. */
function fill(key: ProfileKey, patch: ProfilePatch | undefined): Profile {
  return {
    provider: patch?.provider ?? "anthropic",
    model: patch?.model ?? config.claude.models[key] ?? "sonnet",
    effort: patch?.effort === undefined ? (config.claude.effort?.[key] ?? null) : patch.effort,
    overridden: false,
  };
}

/**
 * Набори моделей із конфігу — розгорнуті до повного вибору на кожен вид.
 *
 * Розгортаються тут, а не в панелі: пресет, у якому названо два кроки з
 * чотирьох, мусить означати те саме, що й той, у якому названо всі чотири, —
 * інакше «застосувати» лишало б половину вибору від попереднього набору, і
 * порівняння двох пресетів перестало б бути порівнянням.
 */
export function modelPresets(): ProfilePreset[] {
  return (config.assistant?.presets ?? []).map((preset) => ({
    id: preset.id,
    label: preset.label,
    note: preset.note ?? null,
    profiles: Object.fromEntries(
      PROFILE_KEYS.map((key) => {
        const { provider, model, effort } = fill(key, preset.profiles[key]);
        return [key, { provider, model, effort }];
      }),
    ),
  }));
}

/**
 * Політика перепитування чужих провайдерів.
 *
 * Безкоштовна модель відмовляє часто й не по справі: «rate limit» раз на
 * хвилину, «provider returned error» на ровному місці, обрив з'єднання посеред
 * потоку. Падати на першій такій відповіді означає втратити годину роботи
 * кроку через секундну заминку на чужому боці.
 *
 * Числа за замовчуванням — сто спроб, старт із десяти секунд, стеля десять
 * хвилин. Це майже дві години очікування в найгіршому разі, і саме так це й
 * задумано: крок сцен однаково йде годинами, а ліміт безкоштовної моделі
 * відпускає сам.
 */
export function retryPolicy(): {
  enabled: boolean;
  maxRetries: number;
  baseDelayMs: number;
  maxAgentDelayMs: number;
  sharedPoolDelayMs: number;
  maxStallMs: number;
} {
  const own = config.assistant?.retry ?? {};
  return {
    enabled: own.enabled !== false,
    maxRetries: own.maxRetries ?? 100,
    baseDelayMs: own.baseDelayMs ?? 10_000,
    maxAgentDelayMs: own.maxAgentDelayMs ?? 600_000,
    // П'яте число — не з налаштувань pi, а наше: стеля паузи для відмов
    // спільного пулу. Чому воно потрібне окремо, написано в `retry.ts`.
    sharedPoolDelayMs: own.sharedPoolDelayMs ?? 30_000,
    // Скільки терпіти глухий простій поспіль. Далі крок падає з лімітом, і
    // автодоводка бере його за чверть години — замість години очікування.
    maxStallMs: own.maxStallMs ?? 600_000,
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
