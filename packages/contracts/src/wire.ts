/**
 * Договір сервера — рівно те, що приходить по HTTP, без жодних домішок.
 *
 * Тут немає похідних і зручних полів: усе, що обчислюється з цих даних, живе
 * в моделях сутностей інтерфейсу. Так видно, що змінилось на сервері, коли
 * перестало збиратись.
 *
 * Словник станів і кроків — у сусідніх файлах: ними говорять обидві сторони,
 * а не лише відповіді.
 */

import type { Ability, ModelInfo, Profile, ProviderId, ProviderState } from "./models";
import type {
  JobStatus,
  MusicMode,
  QueueSlot,
  ScriptMode,
  StepStatus,
  ThumbMode,
} from "./job";
import type { Lane, StepKey, StepMode } from "./steps";
import type { ChannelClient, ChannelSettingKey, ChannelSettings, Privacy } from "./channel";
import type { ThumbImage } from "./thumb-templates";

export type JobState = {
  /** Мілісекунди Unix: коли запланована задача стане в чергу. Є лише поки вона `scheduled`. */
  startAt?: number;
  videoNo?: number;
  scriptPath?: string;
  /** Джерела з хвоста сценарію — у файлі їх уже немає, в описі будуть. */
  scriptSources?: { n: number; title: string; url: string }[];
  voiceSec?: number;
  voiceWav?: string;
  /** Чанки озвучки, замовлені новим дублем, — крок перегенерує їх наступним заходом. */
  voiceRegen?: number[];
  /** Фрагменти, текст яких змінено після озвучки: номер → текст блоку до першої правки. */
  voiceEdits?: Record<string, string>;
  /** Фрагменти, відмічені галочкою на переозвучку, хоч текст у них і не мінявся. */
  voiceMarked?: number[];
  /** Скільки дублів кожного замовленого чанка генерувати наступним прогоном. */
  voiceTakes?: number;
  /** Обраний дубль: номер чанка → номер дубля; наступний прогін підставляє його в склейку. */
  voiceChoose?: Record<string, number>;
  musicWav?: string;
  musicMp3?: string;
  renderPath?: string;
  stills?: string[];
  acts?: { id: number; start: number; end: number; text: string }[];
  /** Правка композиції, яку ще не внесли, — крок візьме її наступним заходом. */
  scenesFix?: string;
  /** Знімок екрана до тієї правки, якщо його додали. */
  scenesFixShot?: string;
  /** Модель, обрана саме для цієї правки. Порожньо — модель кроку. */
  scenesFixProfile?: { provider?: ProviderId; model: string; effort: string | null };
  /** Композицію прийнято як є: крок доведеться без жодного виклику моделі. */
  scenesAccepted?: boolean;
  /** Помилку кроку сцен віддано моделі лагодити («Виправити»); крок візьме її наступним заходом. */
  scenesRepair?: string;
  /** Шаблон мініатюри (id). Порожньо — шаблон за замовчуванням. */
  thumbTemplate?: string | null;
  /** Свій напис мініатюри — дослівно. Порожньо — напис за шаблоном. */
  thumbTop?: string;
  thumbBottom?: string;
  /** Дописка в кінець промпту мініатюри. */
  thumbExtra?: string;
  /** Свої картинки для кадру — референсами після шаблонних. */
  thumbImages?: ThumbImage[];
  thumbPath?: string;
  thumbCandidates?: string[];
  thumbPick?: number;
  /** Кадри серії, узяті в A/B-тест поруч з обраним, — B і C. */
  thumbTest?: string[];
  /** Назви для A/B-тесту поруч із головною — B і C. */
  publishTitleTest?: string[];
  publishVideoId?: string;
  publishUrl?: string;
  publishedAt?: number;
  publishStatus?: string;
};

/** Картка відео: те, що людина бачить перед публікацією, і те, що поїде. */
export type VideoCard = {
  title: string;
  description: string;
  tags: string[];
  privacy: Privacy;
  publishAt: string | null;
  categoryId: string;
  madeForKids: boolean;
  /**
   * Вмикати монетизацію. Через API вона не їде — YouTube такого поля не має:
   * після вивантаження крок дає посилання на вкладку монетизації в Studio.
   */
  monetize: boolean;
  /**
   * Назви B і C для A/B-тесту в YouTube Studio — кожна під своєю мініатюрою
   * тесту, у тому самому порядку; порожня — «як у A». На канал через API вони
   * не їдуть: тест запускає людина, і в набір потрапляють лише для неї.
   */
  titleTest: string[];
};

/**
 * A/B-тест назви й мініатюри викладеного відео.
 *
 * Сам тест іде в YouTube Studio — API для нього немає. Тут набір, з яким його
 * запускають, і те, що з нього лишилось на відео після тесту.
 */
export type AbTest = {
  videoId: string;
  jobId: string;
  url: string;
  studioUrl: string;
  /** Файли мініатюр, варіант A перший. */
  thumbs: string[];
  /**
   * Назви — по одній на мініатюру, у тому самому порядку: варіант — це
   * картинка з назвою під нею. Порожня — «як у A».
   */
  titles: string[];
  createdAt: number;
  /** Людина сказала, що запустила тест у Studio. `null` — ще ні. */
  launchedAt: number | null;
  /** Коли тест уже мав скінчитись: через два тижні після запуску. */
  dueAt: number | null;
  /** Остання перевірка того, що стоїть на відео. */
  checkedAt: number | null;
  /** Чому остання перевірка не вдалась. */
  problem: string | null;
  /** Підсумок записано. */
  decidedAt: number | null;
  /** Номер варіанта, що лишився на відео; `null` після підсумку — не з набору. */
  keptThumb: number | null;
  keptTitle: number | null;
};

/**
 * Стан згоди каналу.
 *
 * `ok` — вантажити можна. `broken` — згода є, але Google її більше не приймає
 * (відкликали, протухла): потрібна нова, і сказати про це треба до кнопки
 * «Опублікувати», а не відмовою посеред вивантаження. `off` — канал від'єднали
 * руками: він лишився в списку разом зі своїми відео й історією, але ключа до
 * нього немає.
 */
export type ChannelState = "ok" | "broken" | "off";

/** Підключений канал — такий, яким його показує перемикач і налаштування. */
export type YouTubeChannel = {
  id: string;
  title: string;
  /** `@handle` — те, що людина впізнає швидше за назву. */
  handle: string | null;
  /** Аватар каналу. */
  thumb: string | null;
  url: string;
  /**
   * Google-акаунт, через який канал підключено.
   *
   * `null` — згоду видали до того, як пошту почали питати; перепідключення її
   * покаже. Для переподключення це не дрібниця: Google пропонує вибір акаунта,
   * і без пошти перед очима легко обрати не той.
   */
  email: string | null;
  state: ChannelState;
  /** Чому згода не діє — словами. `null`, коли все гаразд або канал від'єднано. */
  problem: string | null;
  /** Згода дає право правити викладене — без нього дату виходу не перенести. */
  canManage: boolean;
  /**
   * Згода дає доступ до YouTube Analytics: час перегляду, утримання, джерела,
   * аудиторія. Без нього на сторінці аналітики — лише лічильники.
   */
  canAnalyze: boolean;
  /** Згода дає бачити дохід: окремий скоуп, без якого Google не віддає грошових звітів. */
  canSeeRevenue: boolean;
  /** Згода дає класти субтитри: `captions.insert` не пускає навіть із правом правити відео. */
  canCaption: boolean;
  connectedAt: number | null;
  /** Пошта для «Business Inquiries» в описі кожного відео каналу. `null` — блоку не буде. */
  contactEmail: string | null;
  /** Пошта для опису взята з `config.json`, а не задана каналу окремо. */
  contactInherited: boolean;
  /** Скільки відео заведено для цього каналу. */
  jobs: number;
  /** Мова, категорія, приватність, стиль підкладки й ніша — свої в кожного каналу. */
  settings: ChannelSettings;
  /** Що з цього взято з `config.json`, а не задано каналу окремо. */
  inherited: ChannelSettingKey[];
  /**
   * Тека каналу у відео-аппі — шлях від кореня монорепо. Заводиться, щойно
   * канал підключили; `null` — ще не завелась, і її заведе перше ж відео.
   */
  app: string | null;
  /** Тека взята з `config.json` — так живе канал із часів, коли він був один. */
  appInherited: boolean;
  /** Через який проєкт Google Cloud канал ходить у YouTube — від цього залежить квота. */
  client: ChannelClient;
};

/**
 * Канали й те, котрий із них зараз обраний. Мережу цей ендпоінт не чіпає.
 *
 * `channel` і `connected` — про активний канал: їх питають найчастіше, і
 * шукати активний у списку на кожному екрані немає за що.
 */
export type YouTubeStatus = {
  /** Є client_id і client_secret — інакше підключати нема чим. */
  configured: boolean;
  channels: YouTubeChannel[];
  /** Активний канал: на нього заводяться нові відео, його видно в списку й аналітиці. */
  active: string | null;
  channel: YouTubeChannel | null;
  /** Активний канал на ходу — можна вантажити. */
  connected: boolean;
  redirectUri: string;
  credentialsFile: string;
  scopes: string[];
  /** Що не так із налаштуванням застосунку (не каналу). */
  problem: string | null;
  /**
   * Власні проєкти Google Cloud, чиї клієнти вже завантажено, — лише id, без
   * секретів. Через будь-який із них можна підключити ще один канал.
   */
  clients: { clientId: string; project: string }[];
};

/** Одна витрата квоти: що зробили, коли й за скільки. */
export type QuotaEntry = {
  id: number;
  ts: number;
  op: string;
  /** Людською мовою: «вивантаження відео», а не `videos.insert`. */
  label: string;
  cost: number;
  jobId: string | null;
  note: string | null;
};

/**
 * Квота Data API на сьогодні.
 *
 * `spent` — це те, що нарахували МИ САМІ: залишку Google не віддає жодним
 * запитом. Тому число тут — нижня межа витрат, а `exhausted` важливіший за
 * будь-яку арифметику: він означає, що Google уже відмовив.
 */
export type QuotaState = {
  /**
   * Проєкт Google Cloud, чия це квота. `null` — спільний із `config.json`:
   * його ділять усі канали, що не мають свого.
   */
  project: string | null;
  limit: number;
  spent: number;
  left: number;
  day: string;
  resetAt: number;
  exhausted: boolean;
  uploadCost: number;
  uploadsLeft: number;
  entries: QuotaEntry[];
  history: { day: string; spent: number }[];
  since: number | null;
};

/** Джерело, з якого пишеться текст: адреса й побажання до неї. */
export type Reference = {
  url: string;
  note: string;
};

export type Job = {
  id: string;
  title: string;
  description: string;
  /** Посилання, задані при створенні. Крок сценарію читає саме їх. */
  refs: Reference[];
  target_sec: number;
  slug: string | null;
  composition_id: string | null;
  voice: string;
  music_mode: MusicMode;
  music_track: string | null;
  /** Хто написав текст. `manual` — його вставили руками при створенні. */
  script_mode: ScriptMode;
  /** Хто робить мініатюру. `manual` — картинку приносить людина. */
  thumb_mode: ThumbMode;
  /** JSON-масив шляхів, відібраних наперед у формі створення. */
  music_pool_json: string;
  music_duration_sec: number | null;
  status: JobStatus;
  cost_usd: number;
  error: string | null;
  created_at: number;
  state: JobState;
  script_session_id: string | null;
  scenes_session_id: string | null;
  /**
   * Канал, для якого робиться відео, — на нього воно й поїде.
   *
   * `null` — задачу завели, коли каналу ще не було; тоді вона йде за активним
   * і прив'язується в мить публікації.
   */
  channel_id: string | null;
  /**
   * Тека каналу, у якій лежать файли цього відео. Записується в мить створення
   * й далі не міняється. `null` — тека з `config.json`.
   */
  video_app: string | null;
};

/** Доля відео на каналі — рівно те, що видно ззовні оркестратора. */
export type JobPublish = {
  videoId: string | null;
  url: string | null;
  /** Приватність, з якою відео лягло на канал. */
  privacy: Privacy | null;
  publishedAt: number | null;
  /** ISO-час відкладеної публікації: коли воно саме стане публічним. */
  scheduledAt: string | null;
  /** Мініатюра доїхала окремим запитом — він міг і впасти. */
  thumbOk: boolean;
};

export type JobSummary = {
  id: string;
  title: string;
  status: JobStatus;
  target_sec: number;
  cost_usd: number;
  created_at: number;
  error: string | null;
  /** Фактична довжина відео; `null` — озвучки ще не було. */
  durationSec: number | null;
  thumb: string | null;
  /** Ключ кешу для мініатюри: шлях сталий, а файл за ним перемальовується. */
  thumbAt: number;
  /** Прогноз залишку роботи; `null` — задача не жива або рахувати нема з чого. */
  leftSec: number | null;
  /** Мілісекунди Unix: коли запланована задача стане в чергу; `null` — не `scheduled`. */
  startAt: number | null;
  publish: JobPublish;
  /** `error` заповнене лише в кроці, який упав, — картка показує його підказкою. */
  steps: { key: StepKey; status: StepStatus; mode: StepMode; error: string | null }[];
  /** Смуга й місце в ній; `null` — задача не стоїть у жодній черзі. */
  queue: QueueSlot | null;
};

export type Step = {
  key: StepKey;
  mode: StepMode;
  status: StepStatus;
  interacted: number;
  started_at: number | null;
  finished_at: number | null;
  /** Скільки крок реально працював. Паузу на підтвердження сюди не рахують. */
  worked_ms: number;
  /** Людина дозволила запуск дорогого кроку. Не те саме, що згода з результатом. */
  started_ok: number;
  cost_usd: number;
  error: string | null;
  artifacts: Record<string, unknown>;
};

/** Швидкість кроку за минулими прогонами й прогноз для конкретної задачі. */
export type StepStat = {
  key: StepKey;
  runs: number;
  medianSec: number | null;
  minSec: number | null;
  maxSec: number | null;
  /** Секунд роботи на хвилину готового відео. `null` — крок не масштабується. */
  perMinute: number | null;
  estimateSec: number | null;
};

export type Estimate = {
  steps: StepStat[];
  totalSec: number | null;
  /** Скільки лишилось: тільки кроки, які ще не зроблені. */
  leftSec: number | null;
};

/**
 * Замітка до задачі — те, що написала людина, а не конвеєр.
 *
 * `shots` — шляхи до картинок на диску; показуються через `/api/file`, як і
 * решта файлів керованих проєктів.
 */
export type JobNote = {
  id: string;
  text: string;
  shots: string[];
  created_at: number;
};

export type JobDetail = {
  job: Job;
  steps: Step[];
  estimate: Estimate;
  notes: JobNote[];
  queue: QueueSlot | null;
};

/**
 * Чанк озвучки задачі: де він у фінальному файлі, що в ньому сказано і як його
 * оцінив QC. Окремим запитом, а не в артефактах кроку: тексти чанків — це весь
 * сценарій, і їхати з кожною карткою задачі йому нема чого.
 */
export type VoiceChunk = {
  id: number;
  /** Секунди у фінальному файлі. */
  start: number;
  end: number;
  text: string;
  /** Файл самого чанка — його слухають окремо від склейки. */
  wav: string;
  similarity: number | null;
  problems: string[];
  /**
   * Блок сценарію, з якого зроблено чанк, — те, що правиться. `null` — блоки
   * не збігаються з чанками один до одного (довгий блок чанкер ділить), і правити
   * фрагмент тут нема як.
   */
  script: string | null;
  /** Текст змінено після озвучки: аудіо ще старе, чанк треба перегенерувати. */
  edited: boolean;
  /** Текст блоку до першої правки — щоб повернути. Є лише в `edited`. */
  original: string | null;
  /** Дублі чанка, з яких можна вибрати; порожньо — дубль один. */
  takes: VoiceChunkTake[];
  /** Котрий дубль зараз у склейці. `null` — дублів немає. */
  take: number | null;
};

/**
 * Один із кількох дублів чанка озвучки — окремий прохід моделі з власним seed.
 * Не плутати з `VoiceTake` — записом пісочниці голосу.
 */
export type VoiceChunkTake = {
  take: number;
  wav: string;
  duration: number | null;
  similarity: number | null;
  problems: string[];
  /** Саме він зараз у склейці. */
  chosen: boolean;
};

/**
 * Крок, яким задача зайнята просто зараз, — у розрізі часу, а не результату.
 *
 * `startedAt` — мітка, а не тривалість: лічильник тікає у вкладці, інакше він
 * смикався б на кожній відповіді сервера. `workedMs` — минулі заходи того ж
 * кроку (перезапуск сервера, повтор після зриву), і додавати їх треба до
 * власного відліку від мітки.
 */
export type PulseStep = {
  key: StepKey;
  status: StepStatus;
  startedAt: number | null;
  workedMs: number;
  /** Скільки крок працює разом із поточним заходом — на мить відповіді. */
  ranMs: number;
  /** Скільки такий крок зазвичай триває на такому відео. */
  expectedSec: number | null;
  /** На скількох минулих прогонах побудовано прогноз. */
  runs: number;
};

export type PulseJob = {
  id: string;
  title: string;
  status: JobStatus;
  queue: QueueSlot | null;
  step: PulseStep | null;
  /** Прогноз залишку самої задачі — без тих, хто стоїть попереду. */
  leftSec: number | null;
  /** Скільки їй ще стояти, поки дійде черга; `null` — вона нікуди не стоїть. */
  startsInSec: number | null;
  /** Коли має закінчитись, з урахуванням черги; `null` — рахувати нема з чого. */
  etaAt: number | null;
  /** Крок стоїть на людині — сам конвеєр із цього місця не рушить. */
  needsYou: boolean;
};

/** Стан усього сервера одним знімком: хто працює, хто чекає й доки це все. */
export type Pulse = {
  /** Час сервера на мить відповіді — щоб було з чим звіряти мітки. */
  now: number;
  running: PulseJob | null;
  /** У порядку обслуговування: перший піде наступним. */
  queue: PulseJob[];
  /** Спинені на людині — вони не в черзі й самі не рушать. */
  blocked: PulseJob[];
  /** Скільки лишилось до кінця всієї черги. */
  totalLeftSec: number | null;
  etaAt: number | null;
};

export type Health = {
  ok: boolean;
  problems: string[];
  running: string | null;
  queued: string[];
};

export type Track = {
  name: string;
  path: string;
  durationSec: number | null;
  caption: string | null;
  bpm: number | null;
  /** Шлях треку, з рецепту якого зроблено цей; `null` — трек самостійний. */
  extendedFrom: string | null;
  fits?: boolean;
  /** Скільки задач посилаються на трек і скільки з них зараз у роботі. */
  usedBy?: number;
  activeUse?: number;
};

/** Еталон мініатюр — файл із теки `thumb-refs`, референс для моделей картинок. */
export type ThumbRef = {
  name: string;
  path: string;
  bytes: number;
};

/**
 * Параметр моделі картинок OpenRouter, як його описує `/api/v1/images/models`:
 * перелік значень, діапазон чи прапорець. Невідомий вид приходить як `other` —
 * панель його показує, але поля під нього не малює.
 */
export type ImageParamSpec =
  | { kind: "enum"; values: string[]; default?: string }
  | { kind: "range"; min: number | null; max: number | null; step?: number; default?: number }
  | { kind: "boolean"; default?: boolean }
  | { kind: "other"; raw: string };

/** Рядок ціни постачальника: що рахують, за яку одиницю й скільки. */
export type ImagePrice = {
  /** `output_image`, `input_image`, `input_reference`… */
  billable: string;
  /** `image`, `megapixel`, `token`, `request`. */
  unit: string;
  usd: number;
  /** Ярус ціни: `2k`, `4k`, `low_1k`, `high_resolution`. */
  variant?: string;
};

/** Постачальник, що обслуговує модель, — з `/images/models/{id}/endpoints`. */
export type ImageProvider = {
  /** Ключ для `provider.options`. */
  slug: string;
  name: string;
  prices: ImagePrice[];
  /** Власні параметри постачальника — ідуть у `provider.options[slug]`. */
  passthrough: string[];
};

/** Модель OpenRouter, що вміє віддавати картинки. */
export type ImageModel = {
  id: string;
  name: string;
  description: string;
  /** Unix-секунди появи в каталозі — «нове» зверху серед необраних. */
  created: number | null;
  /**
   * Токенні ціни загального каталогу: ключ → долари за одиницю. Запасні —
   * справжні ціни кадру лежать у `providers`.
   */
  pricing: Record<string, number>;
  inputModalities: string[];
  params: Record<string, ImageParamSpec>;
  providers: ImageProvider[];
  /** Сторінка моделі на openrouter.ai. */
  link: string;
  /** Місце в OpenRouter за використанням за тиждень (1 — найпопулярніша); `null` — у рейтингу немає. */
  popularity: number | null;
  favorite: boolean;
};

export type ImageModels = {
  models: ImageModel[];
  /** Чи є ключ OpenRouter — без нього каталог видно, а прогін ні. */
  hasKey: boolean;
  fetchedAt: number | null;
  /** Каталог не прийшов — чому. Список тоді зі старого знімка або порожній. */
  error: string | null;
};

/** Один збережений кадр пісочниці OpenRouter разом із тим, як його отримали. */
export type ImageShot = {
  path: string;
  model: string;
  prompt: string;
  params: Record<string, string | number | boolean>;
  /** Параметри постачальника (`provider.options`). */
  options?: Record<string, unknown>;
  /** Картинки-референси, з якими малювали. */
  refs?: string[];
  /** Задача, з якої взято значення змінних шаблону (`prompt` лежить зі змінними). */
  from?: string;
  /** Файли бібліотеки, що пішли референсами після `refs`, — їхні назви. */
  library?: string[];
  /** Ціна запиту в доларах, якщо OpenRouter її назвав. */
  cost: number | null;
  createdAt: number;
  width?: number;
  height?: number;
  /** Скільки пікселів віддала модель, коли кадр довелось підрізати до `size`. */
  native?: { width: number; height: number };
};

/** Пісочниця OpenRouter: один прогін на сервері, за ним стежать опитуванням. */
export type ImageLab = {
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  progress: { done: number; total: number; etaSec?: number; message?: string } | null;
  log: { ts: number; level: string; message: string }[];
  error: string | null;
  model: string | null;
  count: number;
  /** Кадри поточного (чи останнього) прогону. */
  shots: ImageShot[];
  /** Скільки доларів коштував прогін — сума того, що назвав OpenRouter. */
  spent: number;
};

/** Постачальник моделі мовлення — з `/models/{id}/endpoints`. */
export type VoiceProvider = {
  /** Ключ для `provider.options`: `google-ai-studio`, `azure`, `deepinfra`. */
  slug: string;
  name: string;
  /** Долари за знак тексту; `null` — постачальник рахує токенами. */
  perChar: number | null;
  /** Токенні ціни — за токен тексту й токен звуку; `null` — рахує знаками. */
  perToken: { input: number; output: number } | null;
  /** Бере еталонний запис і говорить цим голосом (`input_references`). */
  cloning: boolean;
};

/** Модель OpenRouter, що озвучує текст (`output_modalities=speech`). */
export type VoiceModel = {
  id: string;
  name: string;
  description: string;
  created: number | null;
  /** Голоси з каталогу; порожньо — модель бере довільний ідентифікатор або свій типовий. */
  voices: string[];
  providers: VoiceProvider[];
  link: string;
  /** Місце в OpenRouter за використанням за тиждень (1 — найпопулярніша); `null` — у рейтингу немає. */
  popularity: number | null;
  favorite: boolean;
};

export type VoiceModels = {
  models: VoiceModel[];
  hasKey: boolean;
  fetchedAt: number | null;
  error: string | null;
};

/** Еталонний голос каналу — запис і його текст для моделей, що клонують голос. */
export type VoiceSample = {
  name: string;
  /** `anchor.wav` у даних озвучки. */
  path: string;
  text: string;
  durationSec: number | null;
  language: string | null;
};

/** Голос локальної озвучки — той, що обирають у задачі; разом із тим, хто ним говорить. */
export type VoiceAnchor = VoiceSample & {
  /** Доданий на сторінці «Голос» — його можна й перейменувати, й прибрати; вбудовані лишаються. */
  removable: boolean;
  /** Голос із `config.json` — ним говорять задачі, де голос не обирали. */
  isDefault: boolean;
  /** Тривалість у перевіреному діапазоні 6–18 с; поза ним голос працює гірше. */
  goodLength: boolean;
  usedBy: number;
  /** Задачі, що ще в роботі: поки вони є, голос не прибирається. */
  activeUse: number;
};

/** Один збережений запис пісочниці голосу разом із тим, як його отримали. */
export type VoiceTake = {
  path: string;
  model: string;
  text: string;
  /** Голос моделі; `null` — її типовий. */
  voice: string | null;
  /** Еталонний голос каналу, яким модель говорила. */
  clone?: string;
  speed?: number;
  /** Параметри постачальника (`provider.options`). */
  options?: Record<string, Record<string, unknown>>;
  /** Хто озвучив — з заголовка відповіді або зі статистики генерації. */
  provider?: string;
  durationSec: number | null;
  bytes: number;
  /** Ціна, яку назвав OpenRouter; доходить секунд за десять після запису. */
  cost: number | null;
  /** Оцінка за каталогом — поки справжньої ціни немає. */
  estimate: number | null;
  generationId?: string;
  createdAt: number;
  /** Зерно локальної Qwen3-TTS: з ним той самий текст тим самим голосом звучить так само. */
  seed?: number;
  /** Чанки локальної Qwen3-TTS, на яких QC має зауваження й після ретраїв. */
  problems?: string[];
  /** Запис по частинах: кожна — окремий запит; сам запис — їхня склейка. */
  parts?: VoicePart[];
};

/** Частина запису по частинах — як її записали, перевірили й де вона в склейці. */
export type VoicePart = {
  /** З одиниці. */
  index: number;
  text: string;
  /** Звук частини як його віддав постачальник — його слухають окремо від склейки. */
  path: string;
  /** Секунди у склеєному записі. */
  start: number;
  end: number;
  /** Тривалість проти очікуваної за темпом: далеко від 1 — пропущений шматок чи зациклення. */
  ratio: number;
  /** Зауваження перевірки, як у чанків локальної озвучки: `too_short(0.62)`, `silence(3.1s)`. */
  problems: string[];
  /** Скільки разів частину записували: перший раз і переробки браку. */
  attempts: number;
  /** Зі скількох запитів склеєна: постачальник не встигав озвучити її одним. Немає — з одного. */
  pieces?: number;
  createdAt: number;
};

/** Пісочниця голосу: один прогін на сервері, за ним стежать опитуванням. */
export type VoiceLab = {
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  progress: { done: number; total: number; etaSec?: number; message?: string } | null;
  log: { ts: number; level: string; message: string }[];
  error: string | null;
  model: string | null;
  count: number;
  /** Записи поточного (чи останнього) прогону. */
  takes: VoiceTake[];
  /** Скільки коштував прогін: справжні ціни, а де їх ще немає — оцінки. */
  spent: number;
};

/** Генерація підкладки поза задачею — стан єдиного прогону на сервері. */
export type MusicBench = {
  running: boolean;
  name: string | null;
  prompt: string | null;
  targetSec: number | null;
  /** Зразок, якщо це довша версія: ім'я треку, з якого взято рецепт. */
  source: string | null;
  startedAt: number | null;
  finishedAt: number | null;
  progress: { done: number; total: number; etaSec?: number; message?: string } | null;
  log: { ts: number; level: string; message: string }[];
  error: string | null;
  result: { path: string; name: string; durationSec: number } | null;
};

export type LogEvent = {
  id: number;
  step_key: string | null;
  ts: number;
  level: string;
  message: string;
};

export type ClaudeCall = {
  id: number;
  step_key: StepKey;
  label: string;
  session_id: string | null;
  model: string | null;
  ts: number;
  duration_ms: number;
  cost_usd: number;
  num_turns: number;
  in_tokens: number;
  out_tokens: number;
  cache_write: number;
  cache_read: number;
};

export type LivePhase = "starting" | "thinking" | "writing" | "tool" | "waiting" | "done";

/**
 * Пауза перед новою спробою: провайдер відмовив, ми чекаємо.
 *
 * Окрема фаза, бо без неї знімок весь час простою показував «піднімається» —
 * тобто рівно те, що показує здоровий виклик у перші секунди. Відрізнити
 * «щойно почали» від «стоїмо двадцяту хвилину» було неможливо, і дивитись
 * доводилось у журнал.
 */
export type LiveRetry = {
  attempt: number;
  of: number;
  /** Коли піде наступна спроба — щоб інтерфейс міг показати зворотний відлік. */
  until: number;
  /** Чим саме відмовили, коротко. */
  why: string;
};


export type LiveCall = {
  jobId: string;
  stepKey: StepKey;
  label: string;
  model: string | null;
  effort: string | null;
  sessionId: string | null;
  startedAt: number;
  phase: LivePhase;
  tool: string | null;
  /** Заповнене лише у фазі очікування. */
  retry: LiveRetry | null;
  turns: number;
  /**
   * Коли від моделі востаннє щось прийшло.
   *
   * Фаза каже «думає», але не каже, чи вона справді думає. Провайдери, які
   * шифрують міркування, не шлють жодного значущого байта, і лічильники
   * стоять — на екрані це не відрізнити від зависання. Тут час, а час іде
   * завжди: якщо він росте, рух припинився.
   */
  movedAt: number;

  usage: {
    input: number;
    output: number;
    cacheWrite: number;
    cacheRead: number;
    thinking: number;
  };
};

/**
 * Готовий набір моделей на всі види виклику одразу.
 *
 * Вибір моделі — це чотири рішення, і сенс вони мають лише разом. Пресет
 * перемикає всі чотири одним рухом; саме так один набір можна чесно порівняти
 * з іншим, а не з тим, що лишилось від попереднього.
 */
export type ProfilePreset = {
  id: string;
  label: string;
  /** Чим цей набір відрізняється — рядок для людини, не для коду. */
  note: string | null;
  profiles: Record<string, { provider: ProviderId; model: string; effort: string | null }>;
};

export type ProfilesPayload = {
  profiles: Record<string, Profile>;
  /** Набори моделей — їх заводять, правлять і прибирають у налаштуваннях. */
  presets: ProfilePreset[];
  titles: Record<string, string>;
  /** Що кожен вид виклику вимагає від моделі: текст, картинки чи інструменти. */
  abilities: Record<string, Ability>;
  efforts: string[];
  /** Каталог усіх провайдерів одним списком — фільтрує його панель. */
  models: ModelInfo[];
  providers: ProviderState[];
  /** Коли прайс Claude звірено: ціни підписки живуть у коді, а не приходять. */
  pricedAt: string;
};

export type SessionTool = { name: string; brief: string };

export type SessionEntry = {
  i: number;
  role: "user" | "assistant" | "system";
  ts: number | null;
  text: string;
  tools: SessionTool[];
  usage: { input: number; output: number; cacheWrite: number; cacheRead: number } | null;
  model: string | null;
};

export type SessionPage = {
  sessionId: string;
  file: string;
  bytes: number;
  total: number;
  from: number;
  entries: SessionEntry[];
};

export type StudioStatus = {
  running: boolean;
  url: string;
  startedAt: number | null;
  /** Тека каналу, з якої піднято Studio: композиції інших каналів він не бачить. */
  app: string | null;
};

export type PurgeTarget = {
  label: string;
  path: string;
  kind: "dir" | "file";
  bytes: number;
};

export type PurgePlan = {
  targets: PurgeTarget[];
  edits: { label: string; path: string }[];
  /** Знайдене, але недоторкане — з причиною. */
  kept: string[];
  bytes: number;
  running: boolean;
};

export type PurgeResult = {
  removed: string[];
  edited: string[];
  failed: { path: string; error: string }[];
  notes: string[];
};

// ── тренди ──────────────────────────────────────────────────────────────────

export type TrendSort =
  | "heat"
  | "outlier"
  | "growth"
  | "views"
  | "fresh"
  | "channel"
  | "duration"
  | "engagement";

/**
 * Напрям порядку — і дошки трендів, і стрічки новин. Без нього — природний:
 * числа спаданням, назви абеткою.
 */
export type SortDir = "asc" | "desc";

export type TrendVideo = {
  id: string;
  url: string;
  title: string;
  thumb: string | null;
  channelId: string;
  channelTitle: string;
  channelUrl: string;
  publishedAt: number;
  ageHours: number;
  durationSec: number;
  isShort: boolean;
  views: number;
  likes: number | null;
  comments: number | null;
  hidden: boolean;
  /** Скільки медіан свого каналу набрало відео. `null` — бази ще немає. */
  outlier: number | null;
  vph: number;
  /** Переглядів на годину між двома останніми обходами. */
  growth: number | null;
  /** Понад одиницю — набирає швидше, ніж у середньому за життя. */
  rising: number | null;
  engagement: number | null;
  heat: number;
  /** Теми зі списку інтересу, згадані в назві, — з тим, як вони зараз ідуть. */
  topics: TopicMark[];
};

export type TrendChannel = {
  id: string;
  title: string;
  url: string;
  handle: string | null;
  thumb: string | null;
  subs: number | null;
  enabled: boolean;
  addedAt: number;
  checkedAt: number | null;
  median: number | null;
  sample: number;
  error: string | null;
  fresh: number;
};

export type TrendSweepRow = {
  id: number;
  started_at: number;
  finished_at: number | null;
  reason: string;
  channels: number;
  videos: number;
  fresh: number;
  units: number;
  error: string | null;
};

export type TrendSweep = {
  running: boolean;
  done: number;
  total: number;
  channel: string | null;
  startedAt: number;
  last: TrendSweepRow | null;
  cost: number;
  affordable: boolean;
  nextAt: number | null;
};

export type TrendBoard = {
  videos: TrendVideo[];
  channels: TrendChannel[];
  sweep: TrendSweep;
  quota: { spent: number; left: number; limit: number };
  /** `days: 0` — без вікна: усе, що ще лежить у базі. */
  window: { days: number; matureDays: number; shortMaxSec: number; halfLifeDays: number };
  /** `shown` — скільки відео пройшло фільтри, а не скільки на сторінці. */
  counts: { shown: number; hidden: number; noBase: number };
  /** Де ми в списку: скільки пропущено, скільки на сторінці, скільки всього. */
  page: { offset: number; limit: number; total: number };
};

export type TrendSweepResult = {
  channels: number;
  videos: number;
  fresh: number;
  units: number;
  problems: string[];
};

/** Канал, знайдений пошуком, — ще не в списку, але вже з повною карткою. */
export type TrendCandidate = {
  id: string;
  title: string;
  uploads: string;
  handle: string | null;
  thumb: string | null;
  subs: number | null;
  videoCount: number | null;
  description: string | null;
  /** Уже в списку — тоді додавати нема чого. */
  known: boolean;
};

export type TrendDiscovery = {
  query: string;
  candidates: TrendCandidate[];
  /** `page` — зі сторінки видачі, безкоштовно; `api` — за сто одиниць. */
  source: "page" | "api";
  units: number;
  /** Сторінка не прочиталась: лишився тільки платний шлях, і на нього треба згода. */
  needsApi: boolean;
};

// ── інтерес до тем ──────────────────────────────────────────────────────────

/** `wiki` — перегляди статті, `hn` — бали дописів на Hacker News. */
export type InterestSource = "wiki" | "hn";

/** Як ряд іде зараз: останній тиждень проти чотирьох попередніх. */
export type InterestMomentum = {
  /** 0,8 — це +80 %. `null` — нема з чим порівняти. */
  change: number | null;
  rising: boolean;
  falling: boolean;
};

export type InterestSeries = InterestMomentum & {
  source: InterestSource;
  /** Стаття чи фраза пошуку. */
  key: string;
  url: string;
  /** Суми по тижнях, від старшого до найновішого. `null` — тижня не знаємо. */
  weekly: (number | null)[];
  lastWeek: number | null;
  checkedAt: number | null;
  error: string | null;
};

/** Як тема заходить у ніші: відео конкурентів про неї за останні `days` днів. */
export type InterestNiche = {
  days: number;
  videos: number;
  /** Типовий множник цих відео до медіани свого каналу. */
  median: number | null;
  top: { id: string; title: string; url: string; outlier: number | null } | null;
};

export type InterestTopic = {
  id: number;
  title: string;
  addedAt: number;
  series: InterestSeries[];
  /** Найсильніший ріст серед джерел або, якщо не росте ніде, зміна першого з числом. */
  lead: (InterestMomentum & { source: InterestSource }) | null;
  niche: InterestNiche;
};

export type InterestBoard = {
  topics: InterestTopic[];
  weeks: number;
  /** Початок останньої доби останнього тижня, мс. Тижні рахуються назад від неї. */
  end: number;
  refreshing: boolean;
  /** Скільки тем можна тримати. */
  limit: number;
};

export type InterestLookup = {
  query: string;
  wiki: { title: string; description: string | null; url: string }[];
  /** Джерело, яке не відповіло, — решта кандидатів при цьому є. */
  problems: string[];
};

export type InterestRefreshResult = { read: number; failed: string[] };

/** Тема на картці відео: чи росте те, про що воно. */
export type TopicMark = InterestMomentum & {
  id: number;
  title: string;
  source: InterestSource | null;
};

// ── стрічка джерел ──────────────────────────────────────────────────────────

export type StorySort =
  | "heat"
  | "outlier"
  | "growth"
  | "score"
  | "comments"
  | "fresh"
  | "source"
  /** Оцінка під канал; без оцінки — у кінці. */
  | "fit";

export type NewsStory = {
  id: string;
  sourceId: string;
  sourceTitle: string;
  /** Вид джерела (`NewsSource.kind`) — щоб назвати бал своїм словом: у GitHub це зірки. */
  sourceKind: string;
  title: string;
  url: string;
  discussion: string | null;
  author: string | null;
  publishedAt: number;
  ageHours: number;
  firstSeen: number;
  score: number | null;
  comments: number | null;
  hidden: boolean;
  /**
   * У скільки разів помітніше за типове для свого джерела. У GitHub — темпом:
   * зірок за добу життя репозиторію проти типового темпу.
   */
  outlier: number | null;
  growth: number | null;
  rising: number | null;
  heat: number;
  /** Короткий зміст, якщо його вже складали; `null` — ще ні. */
  summary: StorySummary | null;
  /**
   * Наскільки новина пасує тематиці каналу, чия це стрічка. `null` — ще не
   * оцінено або оцінено з іншою нішею, ніж тепер.
   */
  fit: StoryFit | null;
  /** Остання невдала спроба «коротко» зі стрічки цього каналу; `null` — не було або вже вдалось. */
  summaryError: StorySummaryError | null;
  /**
   * Як набирались бали від публікації — для маленького графіка в стрічці. Поки
   * лише Hacker News; `null` — замірів немає: інше джерело або історія старша
   * за збирач.
   */
  trail: StoryTrail | null;
};

/** Бали історії від публікації до її віку, але не далі двох діб. */
export type StoryTrail = {
  /**
   * Точка `i` з `n` — на `spanHours·(i/(n−1))²` від публікації: перші години
   * розтягнуті. `null` — у цю мить збирач не дивився: сервер стояв.
   */
  points: (number | null)[];
  /**
   * Місце на головній Hacker News (1–30) у ті самі миті, що й `points`.
   * `null` — не на головній, а там, де `points` теж `null`, — не дивились.
   */
  ranks: (number | null)[];
  /** Скільки годин від публікації охоплює графік. */
  spanHours: number;
  /** Найвище місце в рейтингу Hacker News (1–500); `null` — туди не потрапляла. */
  bestRank: number | null;
};

/**
 * Хід однієї історії для великого графіка: ті самі `StoryTrail`, лише густіше,
 * і типовий хід на тій самій густій сітці повних двох діб, що й
 * `NewsBoard.typicalTrail`. `trail: null` — замірів немає.
 */
export type StoryTrailDetail = {
  trail: StoryTrail | null;
  typical: (number | null)[] | null;
};

/** Невдала спроба «коротко»: що відповів сервер чи модель і коли. Лежить, доки наступна не вдасться. */
export type StorySummaryError = {
  message: string;
  at: number;
};

/**
 * Відповідність новини тематиці нашого каналу.
 *
 * Своя в кожного каналу: зміст статті один, а пасувати вона може одному й не
 * пасувати другому. Оцінюється з нішею каналу й назвами його відео.
 */
export type StoryFit = {
  /** 0–10: 10 — готова тема для каналу, 0 — не про те. */
  score: number;
  /** Чому так — коротко, словами моделі. */
  why: string;
  /** Вірусність з того самого виклику; `null` — оцінено ще до неї або модель її не дала. */
  viral: StoryViral | null;
  /** Доступність з того самого виклику; `null` — оцінено ще до неї або модель її не дала. */
  access: StoryAccess | null;
  model: string;
  modelTitle: string;
  createdAt: number;
};

/**
 * Чи можна те, про що новина, спробувати руками: `now` — уже зараз, `announced`
 * — оголошено, але ще закрито, `rumor` — чутки чи витік, `none` — не про продукт.
 */
export type StoryAccessKind = "now" | "announced" | "rumor" | "none";

export type StoryAccess = {
  kind: StoryAccessKind;
  /** Де взяти або що заважає — коротко, словами моделі. */
  how: string;
};

/** Скільки переглядів могло б зібрати швидке відео про новину — незалежно від теми каналу. */
export type StoryViral = {
  /** 0–10: 10 — шукатиме вся аудиторія, 0 — нема за що зачепитись. */
  score: number;
  /** Чому так — коротко, словами моделі. */
  why: string;
};

/** Що повертає кнопка «коротко»: зміст і оцінка для каналу, чия стрічка. */
export type StoryDigest = {
  summary: StorySummary;
  fit: StoryFit | null;
  /** Чому оцінки немає, словами: немає каналу чи ніші, модель її не дала. */
  fitNote: string | null;
};

/**
 * Короткий зміст новини — щоб зрозуміти, про що вона, не відкриваючи.
 *
 * Складається лише на прохання, кнопкою біля новини, і лежить у базі: вдруге
 * та сама кнопка показує готове, а не кличе модель знову.
 */
export type StorySummary = {
  /** Про що це — одним реченням. */
  gist: string;
  /** Головне — кількома пунктами. */
  points: string[];
  /**
   * З чого складено. `discussion` — пост і коментарі з Hacker News чи Lobsters:
   * або сайт статті її не віддав, або статті й немає — є лише обговорення.
   * `post` — пост людини на X разом із процитованим і сторінкою за посиланням.
   */
  basis: "article" | "discussion" | "post";
  /** Звідки насправді взято текст: у Techmeme це стаття, на яку він посилається. */
  sourceUrl: string;
  provider: ProviderId;
  /** Модель, як її називає каталог. */
  model: string;
  /** Її назва для людини — та, що була в каталозі, коли зміст складали. */
  modelTitle: string;
  costUsd: number;
  createdAt: number;
};

/**
 * Модель, якою складається короткий зміст новин.
 *
 * Без глибини міркування: зміст складається без розширених міркувань узагалі —
 * на п'ять рядків вони дають лише хвилину очікування.
 */
export type SummaryModel = {
  provider: ProviderId;
  model: string;
  /** Назва для людини; модель, якої каталог не знає, — її id. */
  title: string;
};

/**
 * З чого складено назви: зі звіту дослідження, з референсів, з готового тексту
 * озвучки чи — коли нічого з того немає — з самої робочої назви.
 */
export type TitleIdeasBasis = "research" | "refs" | "script" | "title";

/** Референс, як його побачив сервер: прочитано чи ні, і чому. */
export type TitleIdeasRef = {
  url: string;
  read: boolean;
  /** Заголовок сторінки чи назва відео. */
  headline: string | null;
  /** Чому не прочитано, словами. */
  why: string | null;
};

/**
 * Назва — і кут до неї: бриф, з якого пишеться сценарій, щоб відео дало саме
 * те, що назва обіцяє. Лягає в «Опис» разом із назвою. Порожній — коли
 * сценарій уже написаний і писати з кута нічого.
 */
export type TitleIdea = { title: string; angle: string };

/** Назви для нового відео — з кнопки біля поля «Назва». */
export type TitleIdeas = {
  ideas: TitleIdea[];
  basis: TitleIdeasBasis;
  /** Лише рядки з посиланнями; рядки-примітки тут не показуються. */
  refs: TitleIdeasRef[];
  /** Скільки знаків тексту дали прочитані референси — разом, без обрізання. */
  refChars: number;
  /**
   * Чи вистачить референсів на задану тривалість без води: 1–10 і чому —
   * одним реченням; `minutes` — рекомендована довжина: на скільки хвилин
   * озвучки референсів вистачає насправді (`null` — модель не сказала).
   * `null` цілком — складали не з референсів, тривалості не сказали або
   * модель не оцінила.
   */
  fill: { score: number; why: string; minutes: number | null } | null;
  provider: ProviderId;
  model: string;
  modelTitle: string;
  durationMs: number;
};

/** Що за сторінку знайшла модель: від неї залежить, наскільки їй вірити як джерелу. */
export type FoundRefKind = "announcement" | "paper" | "repo" | "docs" | "benchmark" | "news" | "analysis" | "other";

/**
 * Сторінка, яку модель знайшла для відео. `note` — що звідти взяти: лягає
 * приміткою після посилання. `opened` — модель справді відкрила її; ні —
 * адресу варто перевірити, перш ніж додавати.
 */
export type FoundRef = { url: string; title: string; kind: FoundRefKind; note: string; opened: boolean };

/** Референси, знайдені моделлю з кнопки біля поля «Референси». */
export type FoundRefs = {
  found: FoundRef[];
  /** Від чого шукала: від референсів (і звіту), чи — коли їх немає — від назви й опису. */
  basis: TitleIdeasBasis;
  refs: TitleIdeasRef[];
  provider: ProviderId;
  model: string;
  modelTitle: string;
  durationMs: number;
};

/**
 * Оцінка назви з кутом — з кнопки біля поля «Назва»: чи напишеться з
 * матеріалу форми змістовний сценарій, що виконає їхню обіцянку.
 */
export type TitleCheck = {
  /** 1–10. */
  score: number;
  /** Одне речення — чому така оцінка. */
  verdict: string;
  /** Обіцянки, за якими в матеріалі є факти. */
  has: string[];
  /** Обіцянки без фактів у матеріалі або прогалини на таку довжину. */
  missing: string[];
  /** Як підсилити назву чи кут; порожньо — нічого міняти не треба. */
  fix: string;
  basis: TitleIdeasBasis;
  refs: TitleIdeasRef[];
  provider: ProviderId;
  model: string;
  modelTitle: string;
  durationMs: number;
};

export type NewsSource = {
  id: string;
  kind: string;
  title: string;
  url: string;
  enabled: boolean;
  /** Дзвіночок: нове з цього джерела йде в підписки. */
  notify: boolean;
  addedAt: number;
  checkedAt: number | null;
  /** Типовий бал; у GitHub — типовий темп, зірок за добу. */
  median: number | null;
  sample: number;
  error: string | null;
  fresh: number;
};

export type NewsSweepRow = {
  id: number;
  started_at: number;
  finished_at: number | null;
  reason: string;
  sources: number;
  stories: number;
  fresh: number;
  error: string | null;
};

export type NewsBoard = {
  stories: NewsStory[];
  sources: NewsSource[];
  sweep: {
    running: boolean;
    done: number;
    total: number;
    source: string | null;
    startedAt: number;
    last: NewsSweepRow | null;
    /**
     * Межа «нового»: новина з `firstSeen` пізніше — принесена останнім
     * обходом. `null` — обходів менше двох, підсвічувати нема чого.
     */
    newSince: number | null;
    nextAt: number | null;
  };
  /** `days: 0` — без вікна: усе, що ще лежить у базі. */
  window: { days: number };
  /** `new` — скільки у вікні принесено останнім обходом, без інших відборів. */
  counts: { hidden: number; new: number };
  /** Де ми в стрічці: скільки пропущено, скільки на сторінці, скільки всього пройшло фільтри. */
  page: { offset: number; limit: number; total: number };
  /**
   * Чи є під що оцінювати новини — ніша каналу або його відео. Ні — оцінки
   * не буде в жодної, і «бракує» означає лише зміст.
   */
  rateable: boolean;
  /**
   * Хід типової історії Hacker News, що потрапила на головну за останній
   * тиждень: медіана балів у точках повних двох діб — як `StoryTrail.points`
   * при `spanHours` 48. `null` у точці — замало історій, щоб казати «типово»;
   * `null` цілком — таких історій ще немає.
   */
  typicalTrail: (number | null)[] | null;
};

export type NewsSweepResult = {
  sources: number;
  stories: number;
  fresh: number;
  problems: string[];
};

/** Де живе людина, за якою стежимо. Поки лише X; далі — інші майданчики. */
export type PeoplePlatform = "x";

/**
 * Порядок стрічки людей: `fresh` — свіжі першими (за замовчуванням),
 * `outlier` — множник вподобань проти типового поста людини, далі — числа як
 * є, `length` — знаків у пості, `person` — за ім'ям.
 */
export type PeopleSort = "fresh" | "outlier" | "likes" | "views" | "replies" | "length" | "person";

/** Людина в списку нашого каналу: її акаунт на майданчику. */
export type PeopleAccount = {
  /** `x:<handle>` у нижньому регістрі. */
  id: string;
  platform: PeoplePlatform;
  /** Як пише сама людина: `karpathy`, без `@`. */
  handle: string;
  name: string;
  avatar: string | null;
  /** Профіль на майданчику. */
  url: string;
  followers: number | null;
  enabled: boolean;
  /** Дзвіночок: нові пости людини йдуть у підписки. */
  notify: boolean;
  addedAt: number;
  checkedAt: number | null;
  error: string | null;
  /** Своя зноска «хто це» — пишеться рукою, спільна для всіх каналів. */
  note: string | null;
  /** Опис із профілю на майданчику — як його написала сама людина. */
  bio: string | null;
  /** Скільки її постів у вікні стрічки. */
  fresh: number;
  /** Коли вийшов її найсвіжіший відомий пост. */
  lastPostAt: number | null;
  /** Типовий пост — медіана з дозрілих постів; з ним порівнюється кожен. `null` — бази ще немає. */
  median: PeopleMetrics | null;
  /** Скільки дозрілих постів у базі. */
  sample: number;
};

/** Числа поста, з якими порівнюють: вподобання, перегляди, відповіді. */
export type PeopleMetrics = {
  likes: number | null;
  views: number | null;
  replies: number | null;
};

/** Чужий пост, який процитували. */
export type PeopleQuote = {
  name: string;
  handle: string;
  text: string;
  url: string;
};

export type PeopleMedia = {
  kind: "photo" | "video" | "gif";
  /** Картинка або кадр відео. */
  thumb: string;
};

export type PeoplePost = {
  /** `x:<id поста>`. */
  id: string;
  accountId: string;
  platform: PeoplePlatform;
  handle: string;
  name: string;
  avatar: string | null;
  url: string;
  /** Повний текст, посилання t.co розгорнуті. */
  text: string;
  publishedAt: number;
  firstSeen: number;
  /** Закріплений у профілі: буває й давнім. */
  pinned: boolean;
  quote: PeopleQuote | null;
  media: PeopleMedia[];
  likes: number | null;
  reposts: number | null;
  replies: number | null;
  quotes: number | null;
  bookmarks: number | null;
  views: number | null;
  /** У скільки разів більше за типовий пост цієї людини — по кожному числу. */
  outlier: PeopleMetrics;
  /** Переклад українською, якщо його вже складали з нинішнього тексту; `null` — ще ні. */
  translation: PeopleTranslation | null;
  /** Короткий зміст, як у новин, — якщо його вже складали з нинішнього тексту; `null` — ще ні. */
  summary: StorySummary | null;
  /** Наскільки пост пасує тематиці каналу, чия це стрічка; `null` — ще не оцінено з нинішньою нішею. */
  fit: StoryFit | null;
  /** Остання невдала спроба «коротко» зі стрічки цього каналу; `null` — не було або вже вдалось. */
  summaryError: StorySummaryError | null;
};

/** Переклад поста українською — складений моделлю на прохання, спільний для всіх каналів. */
export type PeopleTranslation = {
  text: string;
  /** Переклад процитованого поста; `null` — цитати немає або модель її не дала. */
  quote: string | null;
  modelTitle: string;
  at: number;
};

export type PeopleSweepRow = {
  id: number;
  started_at: number;
  finished_at: number | null;
  reason: string;
  accounts: number;
  posts: number;
  fresh: number;
  error: string | null;
};

/**
 * Таймер обходу людей, який можна вибрати, хвилинами; 0 — лише кнопкою.
 * Частіше за десять — ні: X бачить усі запити з однієї адреси, і обхід
 * кожні кілька хвилин — це вже не людина.
 */
export const PEOPLE_SWEEP_MINUTES = [0, 10, 15, 30, 60, 120, 240] as const;

export type PeopleBoard = {
  posts: PeoplePost[];
  accounts: PeopleAccount[];
  sweep: {
    running: boolean;
    done: number;
    total: number;
    /** Кого читаємо просто зараз. */
    account: string | null;
    startedAt: number;
    last: PeopleSweepRow | null;
    /** Межа «нового»: пост із `firstSeen` пізніше — принесений останнім обходом. `null` — обходів менше двох. */
    newSince: number | null;
    nextAt: number | null;
    /** Таймер обходу цього каналу, хвилинами; 0 — лише кнопкою. */
    every: number;
  };
  /** `days: 0` — без вікна: усе, що ще лежить у базі. */
  window: { days: number };
  /** `new` — скільки у вікні принесено останнім обходом, без інших відборів. */
  counts: { new: number };
  page: { offset: number; limit: number; total: number };
  /** Чи є під що оцінювати пости — як `NewsBoard.rateable`. */
  rateable: boolean;
};

export type PeopleSweepResult = {
  accounts: number;
  posts: number;
  fresh: number;
  problems: string[];
};

/** Скільки людей додалось і що не вдалось — по одній на рядок. */
export type PeopleAdded = {
  added: number;
  problems: string[];
};

// ── підписки: що принесли люди й джерела з дзвіночком ──────────────────────

/**
 * Принесене підписками: пост людини чи матеріал джерела з дзвіночком.
 * `at` — коли ми його вперше побачили; за цим і порядок.
 */
export type InboxItem =
  | { kind: "post"; id: string; at: number; post: PeoplePost; account: PeopleAccount | null }
  | { kind: "story"; id: string; at: number; story: NewsStory };

export type InboxBoard = {
  /** Непрочитане, свіже першим. */
  items: InboxItem[];
  /** Скільки непрочитаного всього — і на сторінці, і поза нею. */
  unread: number;
  /**
   * Найпізніше «вперше побачено» серед непрочитаного — межа для «усе
   * прочитано»: принесене після відповіді нею не накривається. `null` — читати нічого.
   */
  upTo: number | null;
  /** Скільки людей і джерел каналу з дзвіночком. */
  following: { people: number; sources: number };
  page: { offset: number; limit: number; total: number };
};

// ── Telegram: куди падають дзвіночки й задачі, що чекають ───────────────────

/**
 * Бот у Telegram і чат, у який він пише. Токен назад не віддається — лише
 * ім'я бота, яке він назвав сам.
 */
export type TelegramState = {
  /** Бот, чий токен збережено. `null` — токена немає. */
  bot: { username: string; name: string } | null;
  /** Чат, куди йдуть повідомлення. `null` — ще не прив'язано. */
  chat: { title: string; linkedAt: number } | null;
  /** Посилання для прив'язки, поки воно чинне: відкрити й натиснути Start. */
  link: { url: string; expiresAt: number } | null;
  /** Остання невдача доставки; `null` — не було або вже минулося. */
  problem: string | null;
  /** Скільки повідомлень пішло і коли останнє. */
  sent: { count: number; lastAt: number | null };
};

/**
 * Незакінчена форма нового відео.
 *
 * У списку — без тіла: текст озвучки важить більше за все інше в чернетці
 * разом, а щоб вибрати потрібну, його читати не треба.
 */
export type DraftRow = {
  id: string;
  /** Назва майбутнього відео; порожня — чернетку почали не з неї. */
  title: string;
  /** Перші рядки написаного — підпис, за яким чернетку впізнають у списку. */
  hint: string;
  created_at: number;
  updated_at: number;
};

/** Та сама чернетка з тілом: `body` — форма, як її зберегли. */
export type DraftDetail = DraftRow & { body: unknown };
