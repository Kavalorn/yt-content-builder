import type { JobStatus, MusicMode, ScriptMode, StepStatus, ThumbImage, ThumbMode } from "@ycb/contracts";
import type { Profile, ProfileKey, ProviderId, StepKey, StepMode } from "../../../platform/config";
import type { CaptionsState } from "./captions";

export type { JobStatus, MusicMode, ScriptMode, StepStatus, ThumbMode } from "@ycb/contracts";

/** Довільний стан, який кроки передають один одному. Пишеться в `jobs.state_json`. */
export type JobState = {
  /**
   * Коли запланована задача стане в чергу (мілісекунди Unix). Живе, поки
   * задача `scheduled`: старт — хоч вартовим, хоч кнопкою — її знімає.
   */
  startAt?: number;
  /** Порядковий номер відео: `yt-video-<N>` у base_assets. */
  videoNo?: number;
  scriptPath?: string;
  /** Джерела, дописані в кінець сценарію блоком `SOURCES_JSON`. */
  scriptSources?: { n: number; title: string; url: string }[];
  scriptChars?: number;
  scriptBlocks?: number;
  estimatedSec?: number;
  /** Реальна тривалість озвучки — від неї рахується музика й композиція. */
  voiceSec?: number;
  voiceWav?: string;
  toonPath?: string;
  timelineCsv?: string;
  /**
   * Чанки озвучки, замовлені новим дублем, — номери з плану.
   *
   * Живе, доки крок їх не перегенерує: обірваний прогін знайде замовлення на
   * місці. Повна переозвучка його знімає.
   */
  voiceRegen?: number[];
  /**
   * Фрагменти озвучки, текст яких змінено після неї: номер чанка → текст блоку
   * сценарію до першої правки. Правка лягає в сам сценарій, тож будь-який прогін
   * озвучки перегенерує ці чанки (сервіс бачить, що текст розійшовся) — і знімає позначку.
   */
  voiceEdits?: Record<string, string>;
  /**
   * Фрагменти, відмічені галочкою на переозвучку без правки тексту. Живуть, доки
   * прогін озвучки їх не перегенерує: обірваний прогін лишає відмітки на місці.
   */
  voiceMarked?: number[];
  /** Скільки дублів кожного замовленого чанка генерувати наступним прогоном; 1 — не пишеться. */
  voiceTakes?: number;
  /**
   * Обраний дубль: номер чанка → номер дубля. Наступний прогін ставить його в
   * склейку — без генерації — і знімає замовлення.
   */
  voiceChoose?: Record<string, number>;
  /**
   * Опис сцен написав крок «Сценарій сцен», а не сценарист. Такий опис крок
   * пише наново на кожному своєму прогоні; опис сценариста — лишає. Сценарист,
   * переписуючи текст, знімає позначку разом зі старим файлом.
   */
  sceneNotesOwn?: boolean;
  /**
   * Опис сцен вставила людина. Крок «Сценарій сцен» його лишає; «перезапустити»
   * цього кроку віддає опис моделі. Сценарист, переписуючи текст, знімає й цю позначку.
   */
  sceneNotesManual?: boolean;
  /** Опис сцен дасть людина: крок «Сценарій сцен» не кличе модель, а чекає тексту. */
  storyboardManual?: boolean;
  musicWav?: string;
  musicMp3?: string;
  acts?: { id: number; start: number; end: number; text: string }[];
  renderPath?: string;
  renderFps?: number;

  /**
   * Правка композиції, замовлена словами: «в акті 3 підпис налазить на графік».
   *
   * Живе рівно до того моменту, коли крок її внесе, — і тільки після вдалого
   * виклику. Обірваний лімітом крок має знайти її на місці й спробувати ще раз.
   */
  scenesFix?: string;
  /** Знімок екрана до цієї правки — те саме місце, тільки пальцем. */
  scenesFixShot?: string;
  /** Модель і глибина, на яких іде ЦЯ правка. */
  scenesFixProfile?: { provider?: ProviderId; model: string; effort: string | null };
  /** Внесені правки — панель показує їх списком, моделі вони не йдуть. */
  scenesFixLog?: { at: number; text: string; shot?: string }[];
  /** Композицію прийнято як є: на цьому кроці модель більше не кличемо. */
  scenesAccepted?: boolean;
  /**
   * Помилка, з якою впав крок сцен, — після кнопки «Виправити». Крок віддасть
   * її моделі промптом лагодження наступним заходом. Як і правка, живе до
   * вдалого виклику.
   */
  scenesRepair?: string;

  /**
   * Шаблон мініатюри (id), обраний при створенні задачі: кадр малює модель
   * OpenRouter за його промптом і референсами. Порожньо — шаблон за
   * замовчуванням на момент кроку.
   */
  thumbTemplate?: string | null;
  /** Скільки кадрів домалювати наступним прогоном. Порожньо — число з шаблону. */
  thumbCount?: number;
  /**
   * Свій напис — верхній і нижній рядок дослівно. Порожньо — напис складає
   * модель за шаблоном. Рядок іде в кінець промпту й заміняє рядок шаблону.
   */
  thumbTop?: string;
  thumbBottom?: string;
  /** Дописка людини в самий кінець промпту — діє на кожен наступний прогін. */
  thumbExtra?: string;
  /**
   * Свої картинки для кадру й що з кожною робити. Лежать у `refs/` теки
   * мініатюр задачі; моделі йдуть одразу після референсів шаблону.
   */
  thumbImages?: ThumbImage[];
  /** Уся серія, найстарші кадри перші. */
  thumbCandidates?: string[];
  thumbPick?: number;
  thumbPath?: string;
  thumbJpg?: string;
  /** Мініатюру вставили руками — крок її не перемальовує, поки не попросять. */
  thumbCustom?: boolean;
  /**
   * Кадри серії для A/B-тесту поруч з обраним — B і C, шляхами.
   *
   * Шляхами, а не номерами: «очистити серію» зсуває номери, а файли на диску
   * лишаються ті самі. Обраний кадр сюди не входить — він і є A.
   */
  thumbTest?: string[];

  /** Назва на каналі. Порожньо — береться назва задачі. */
  publishTitle?: string;
  publishDescription?: string;
  publishTags?: string[];
  publishPrivacy?: "private" | "unlisted" | "public";
  /** ISO-час відкладеної публікації; разом із ним відео вантажиться прихованим. */
  publishAt?: string | null;
  publishCategoryId?: string;
  publishMadeForKids?: boolean;
  /** Вмикати монетизацію: це робиться в Studio, API такого поля не має. */
  publishMonetize?: boolean;
  /**
   * Коли людина позначила, що монетизацію в Studio ввімкнено. Поки відео
   * просить монетизації без цієї позначки, задача не закривається.
   */
  publishMonetizedAt?: number;
  /** Людина побачила, що саме поїде, і натиснула «Опублікувати». */
  publishConfirmed?: boolean;
  /** Назви, які запропонувала модель, — показуються як варіанти під полем. */
  publishTitleIdeas?: string[];
  /** Варіанти першого рядка опису з «Опис і теги» — людина обирає один під полем. */
  publishHookIdeas?: string[];
  /**
   * Усе, що з першого рядка вже показували з останнього «Опис і теги», — щоб
   * «Ще варіанти» не повертали відкинутого кілька кругів тому.
   */
  publishHookSeen?: string[];
  /** Назви B і C для A/B-тесту в Studio. На канал через API не їдуть. */
  publishTitleTest?: string[];
  publishVideoId?: string;
  publishUrl?: string;
  publishedAt?: number;
  /** Приватність, з якою відео насправді лягло на канал. */
  publishStatus?: string;
  /** Чи доїхала мініатюра — окремий запит після відео, і він може впасти сам. */
  publishThumbOk?: boolean;
  /** Субтитри — теж окремий запит після відео: файл, скільки реплік і чи лягли. */
  publishCaptions?: CaptionsState;

  /** Коли впало через вичерпаний ліміт. */
  limitedAt?: number;
  /** Коли пробувати далі. Знімається перед самою спробою. */
  limitRetryAt?: number;
  /** Скільки разів уже пробували після ліміту. */
  limitTries?: number;
  /** Текст, у якому модель повідомила про ліміт, — з нього береться година. */
  limitMessage?: string;
};

export type Job = {
  id: string;
  title: string;
  description: string;
  target_sec: number;
  slug: string | null;
  composition_id: string | null;
  voice: string;
  music_mode: MusicMode;
  music_track: string | null;
  /** Хто пише текст: модель чи людина. */
  script_mode: ScriptMode;
  /** Текст, вставлений людиною при створенні. Порожньо — його пише модель. */
  script_text: string;
  /** Ім'я файлу звіту дослідження, з яким завели задачу. */
  research_doc_name: string;
  /** Текст того звіту — на ньому модель пише сценарій. Порожньо — звіту немає. */
  research_doc_text: string;
  /** Хто робить мініатюру: модель OpenRouter за шаблоном чи людина своїм файлом. */
  thumb_mode: ThumbMode;
  /** Наперед відібрані треки (JSON-масив шляхів) — з них крок бере сам. */
  music_pool_json: string;
  /** Джерела для сценарію (JSON-масив `{url, note}`), задані при створенні. */
  refs_json: string;
  music_duration_sec: number | null;
  status: JobStatus;
  state_json: string;
  cost_usd: number;
  error: string | null;
  created_at: number;
  updated_at: number;
  /**
   * Сліди минулого: жоден рядок коду їх не читає, але вони лежать у таблиці з
   * першого відео й досі їдуть у відповідь `/api/jobs/:id`. Прибирати їх — це
   * міграція плюс правка інтерфейсу; поки що вони просто є, і тип про це чесно
   * каже.
   */
  research: number;
  scenes_primed: number;
  /** Спільна сесія фази «сценарій»: ресёрч → текст → фактчек. */
  script_session_id: string | null;
  /** Спільна сесія фази «сцени»: план → каркас → акти → консолідація → лінт. */
  scenes_session_id: string | null;
  /** Перекриття моделей і рівнів міркування, задані в інтерфейсі. */
  profiles_json: string;
  /** Канал, на який поїде відео. `null` — задача йде за обраним каналом. */
  channel_id: string | null;
  /**
   * Тека каналу, у якій лежать файли цього відео. Записується в мить створення
   * й далі не міняється. `null` — тека з конфігу.
   */
  video_app: string | null;
};

export type JobStep = {
  job_id: string;
  key: StepKey;
  idx: number;
  mode: StepMode;
  status: StepStatus;
  interacted: number;
  /** Крок перезапущено вручну — артефакти на диску не рахуються за готовність. */
  redo: number;
  /** Людина дозволила ЗАПУСК цього кроку. */
  started_ok: number;
  started_at: number | null;
  finished_at: number | null;
  /** Скільки крок реально ПРАЦЮВАВ, у мілісекундах. */
  worked_ms: number;
  cost_usd: number;
  artifacts_json: string;
  error: string | null;
};

/**
 * Рівень рядка журналу.
 *
 * `talk` — репліки самої моделі: пишуться, лише коли ввімкнена галочка біля
 * журналу, і стоять окремо, бо їх на порядок більше, ніж усього іншого разом.
 */
export type LogLevel = "info" | "warn" | "error" | "debug" | "talk";

export type JobEvent = {
  id: number;
  job_id: string;
  step_key: string | null;
  ts: number;
  level: string;
  message: string;
};

/**
 * Замітка до задачі.
 *
 * `shots` — шляхи до картинок на диску, найдавніша перша. Порожній список
 * нормальний: замітка з самого тексту — найчастіший випадок.
 */
export type JobNote = { id: string; text: string; shots: string[]; created_at: number };

export type Draft = {
  id: string;
  title: string;
  hint: string;
  body_json: string;
  created_at: number;
  updated_at: number;
};

/** Рядок списку: без тіла, бо текст озвучки важить більше за все інше разом. */
export type DraftRow = Omit<Draft, "body_json">;

export type ProfileOverrides = Partial<Record<ProfileKey, Partial<Profile>>>;

/** Фаза зі спільною сесією моделі: сценарій або сцени. */
export type SessionPhase = "script" | "scenes";
