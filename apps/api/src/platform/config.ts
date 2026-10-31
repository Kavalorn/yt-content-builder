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
  storyboard: "Сценарій сцен",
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
 * що передає саме місце виклику (`needs` у `ModelCallService.call`), і саме тому їх чотири,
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



export type ServiceName = "tts" | "music" | "enhance";

export type ServiceConfig = {
  port: number;
  data: string;
  /** Через скільки секунд простою сервіс вивантажує модель з VRAM. 0 — ніколи. */
  idleUnloadSec?: number;
};

export type Config = {
  port: number;
  /**
   * Python-аппи монорепо (`apps/tts|music|enhance`) — HTTP-сервіси, які сервер
   * піднімає сам на першому виклику. `data` — де лежать їхні виходи, голоси й
   * ваги: це гігабайти, і в репозиторій вони не входять.
   */
  services: Record<ServiceName, ServiceConfig>;
  /**
   * Відео-аппа — один Remotion-проєкт на всі канали (`root`, від кореня
   * монорепо): залежності й конфіг Remotion у неї спільні, а все інше в
   * кожного каналу своє — тека `channels/<ім'я>` зі своїми композиціями,
   * компонентами, `public/`, ассетами й конституцією.
   *
   * Теку канал дістає, щойно його підключили. `channel` — тека каналу з
   * часів, коли канал був один, і задач без каналу.
   */
  video: { root: string; channel: string };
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
     * Звідси — лише перший засів. Далі набори заводять, правлять і
     * прибирають у налаштуваннях, і живуть вони в базі: інакше видалений у
     * панелі набір повертався б із кожним перезапуском.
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
    /**
     * Опис треку для ACE-Step. Підкладка має не заважати голосу — цього досить.
     *
     * Стиль підкладки в кожного каналу свій і правиться в його налаштуваннях;
     * звідси — перше значення нового каналу.
     */
    caption: string;
    bpm: number;
  };
  render: { concurrency: number };
  /**
   * Мініатюра: кадри малює модель OpenRouter за шаблоном зі сторінки «Мініатюри».
   *
   * `rounds` — скільки пачок кадрів дозволено в режимі `авто` з перевіркою
   * напису Клодом, поки крок не спиниться й не покличе людину. Межа потрібна
   * тому, що кожна пачка — це платні кадри, а не безплатна спроба.
   *
   * `refsDir` — тека з еталонами мініатюр, референсами для моделей картинок.
   * Клоду вони не йдуть. Відносний шлях рахується від кореня проєкту.
   */
  thumb: {
    rounds: number;
    refsDir: string;
  };
  /**
   * Бібліотека наборів: теки файлів (логотипи, фото продуктів) з інструкцією,
   * які кроки «Сцени» й «Мініатюра» беруть самі, коли відео про це говорить.
   * Відносний шлях рахується від кореня проєкту; порожньо — `library`.
   */
  library?: { dir: string };
  /**
   * YouTube. Тут лише те, що не є секретом: сам client_secret лежить окремим
   * файлом поза git, бо цей конфіг у git якраз є.
   *
   * Мова, категорія й приватність — у кожного каналу свої, і правляться в
   * налаштуваннях каналу. Звідси вони беруться як перші значення нового
   * каналу, а каналу з часів, коли канал був один, — доки їх йому не змінять.
   */
  youtube: {
    /**
     * Файл із консолі Google Cloud — спільний проєкт, через який канали
     * підключаються за замовчуванням. Відносний шлях рахується від кореня
     * проєкту. Каналу можна дати й власний проєкт — зі своєю квотою.
     */
    credentialsFile: string;
    /** Має збігатись із записаним у консолі. Порожньо — береться з порту сервера. */
    redirectUri: string;
    /** Категорія YouTube для нового каналу: 28 — «Наука і технології». */
    categoryId: string;
    /** Мова відео нового каналу: йде в defaultLanguage і defaultAudioLanguage. */
    language: string;
    /** Приватність нового каналу. Свідомо `private`. */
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
     * Добова квота Data API спільного проєкту. 10 000 — те, що Google дає без
     * прохання; більше буває лише після схваленої заявки, і тоді число тут
     * перестає збігатись із дійсністю мовчки. Власні проєкти каналів рахуються
     * за тими ж 10 000.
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
    /**
     * Ніша словами.
     *
     * У кожного каналу своя, і правиться в його налаштуваннях; ця — для
     * каналу з часів, коли канал був один.
     */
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
    /**
     * Через скільки хвилин знімати часові ряди Hacker News — бали, коментарі й
     * місце на головній кожної нової історії. 0 — не знімати.
     */
    hnMinutes?: number;
  };
  /**
   * Люди, за якими стежимо (поки на X). Профіль без входу віддає лише п'ять
   * останніх постів, тож обходити треба частіше, ніж людина встигає написати
   * шостий. Розділу може не бути: тоді діють типові числа.
   */
  people?: {
    /** Скільки днів тримати пост на стрічці. */
    windowDays?: number;
    /** Через скільки хвилин обходити. 0 — лише кнопкою. */
    sweepMinutes?: number;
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
 * Частковий вибір, розгорнутий до повного на кожен вид.
 *
 * Розгортається тут, а не в панелі: пресет, у якому названо два кроки з
 * чотирьох, мусить означати те саме, що й той, у якому названо всі чотири, —
 * інакше «застосувати» лишало б половину вибору від попереднього набору, і
 * порівняння двох пресетів перестало б бути порівнянням.
 */
export function expandProfiles(
  patches: Partial<Record<ProfileKey, ProfilePatch>>,
): ProfilePreset["profiles"] {
  return Object.fromEntries(
    PROFILE_KEYS.map((key) => {
      const { provider, model, effort } = fill(key, patches[key]);
      return [key, { provider, model, effort }];
    }),
  );
}

/**
 * Набори моделей із конфігу.
 *
 * Лише засів: з першої ж правки в панелі набори живуть у базі, і конфіг їх
 * більше не перекриває — інакше видалений набір воскресав би з кожним
 * перезапуском.
 */
export function configPresets(): ProfilePreset[] {
  return (config.assistant?.presets ?? []).map((preset) => ({
    id: preset.id,
    label: preset.label,
    note: preset.note ?? null,
    profiles: expandProfiles(preset.profiles),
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

/**
 * Відео-аппа — один Remotion-проєкт на всі канали: тут залежності,
 * `remotion.config.ts`, лінт і `tsconfig`, спільні для всіх.
 */
export const VIDEO_ROOT = path.resolve(REPO_ROOT, config.video.root);

/**
 * Тека каналу у відео-аппі — шляхи, які потрібні майже кожному кроку.
 *
 * Своє в кожного каналу все, крім залежностей: композиції, `src/shared/`,
 * `public/`, ассети, рендери й конституція. Сесії моделі працюють саме тут —
 * і бачать лише `CLAUDE.md` свого каналу.
 *
 * `rel` — те, що записано в базі: шлях від кореня монорепо, а поза ним —
 * абсолютний. Відносний тому, що база переживає переїзд репозиторію в іншу
 * теку, а абсолютний шлях у ній — ні.
 */
export type VideoApp = {
  rel: string;
  root: string;
  baseAssets: string;
  publicDir: string;
  publicAudio: string;
  src: string;
  /** Точка входу Remotion: у кожного каналу свій `Root.tsx`. */
  entry: string;
  out: string;
  claudeMd: string;
};

/** Як шлях до теки каналу записується в базу. */
export function appRel(target: string): string {
  const root = path.resolve(REPO_ROOT, target);
  const rel = path.relative(REPO_ROOT, root);
  return rel && !rel.startsWith("..") && !path.isAbsolute(rel) ? rel.split(path.sep).join("/") : root;
}

export function videoAppAt(target: string): VideoApp {
  const root = path.resolve(REPO_ROOT, target);
  return {
    rel: appRel(root),
    root,
    baseAssets: path.join(root, "base_assets"),
    publicDir: path.join(root, "public"),
    publicAudio: path.join(root, "public", "audio"),
    src: path.join(root, "src"),
    entry: path.join(root, "src", "index.ts"),
    out: path.join(root, "out"),
    claudeMd: path.join(root, "CLAUDE.md"),
  };
}

/**
 * Тека з конфігу — для всього, що не належить жодному каналу: задач, заведених
 * до появи каналів, каналу з тих часів і бібліотечних інструментів сторінок
 * «Мініатюри» й «Музика».
 */
export const defaultVideoApp = videoAppAt(path.join(VIDEO_ROOT, "channels", config.video.channel));

/**
 * Де живуть теки каналів: тут їх шукають і сюди кладуть нові.
 *
 * `YCB_CHANNELS_DIR` — для тестів: заведення теки пише файли, і робити це в
 * справжній відео-аппі означало б лишати там сміття після кожного прогону.
 */
export const CHANNELS_DIR = process.env.YCB_CHANNELS_DIR
  ? path.resolve(process.env.YCB_CHANNELS_DIR)
  : path.join(VIDEO_ROOT, "channels");

/**
 * Тека секретів — поза git.
 *
 * Функцією, а не константою: тести підміняють її змінною оточення вже після
 * того, як модуль конфігу завантажено.
 */
export const secretsDir = (): string =>
  process.env.YCB_SECRETS_DIR ?? path.join(REPO_ROOT, ".secrets");

export const ttsProject = {
  root: config.services.tts.data,
  outputProjects: path.join(config.services.tts.data, "output", "projects"),
  voices: path.join(config.services.tts.data, "output", "voices"),
  records: path.join(config.services.tts.data, "records"),
};

/** Еталони стилю каналу — референси для моделей картинок OpenRouter. */
export const thumbRefsDir = path.resolve(REPO_ROOT, config.thumb.refsDir ?? "thumb-refs");

/**
 * Бібліотека наборів — тека на набір.
 *
 * `YCB_LIBRARY_DIR` — для тестів: заведення набору пише теки й файли, і робити
 * це в справжній бібліотеці означало б лишати там сміття після кожного прогону.
 */
export const assetLibraryDir = process.env.YCB_LIBRARY_DIR
  ? path.resolve(process.env.YCB_LIBRARY_DIR)
  : path.resolve(REPO_ROOT, config.library?.dir ?? "library");

export const musicProject = {
  root: config.services.music.data,
  outputs: path.join(config.services.music.data, "outputs"),
  checkpoints: path.join(config.services.music.data, "checkpoints"),
};

/**
 * Пісочниця покращення голосу: ваги моделей і все, що через них прогнали.
 * `uploads/` — свої записи, `runs/` — прогін на теку: вирізаний фрагмент,
 * результат моделі й опис.
 */
export const enhanceProject = {
  root: config.services.enhance.data,
  uploads: path.join(config.services.enhance.data, "sandbox", "uploads"),
  runs: path.join(config.services.enhance.data, "sandbox", "runs"),
};

/** Перевірка на старті: усе, без чого пайплайн не поїде взагалі. */
export function assertProjects(): string[] {
  const problems: string[] = [];

  const required: [string, string][] = [
    [
      `${config.video.root}/node_modules (npm ci у ${config.video.root})`,
      path.join(VIDEO_ROOT, "node_modules", "@remotion", "cli", "package.json"),
    ],
    [defaultVideoApp.rel, defaultVideoApp.root],
    [`${defaultVideoApp.rel}/CLAUDE.md`, defaultVideoApp.claudeMd],
    ["apps/tts/.venv", path.join(REPO_ROOT, "apps", "tts", ".venv")],
    ["apps/music/.venv", path.join(REPO_ROOT, "apps", "music", ".venv")],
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
