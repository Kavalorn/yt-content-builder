/**
 * Контракт сервера — рівно те, що приходить по HTTP, без жодних домішок.
 *
 * Тут немає похідних і зручних полів: усе, що обчислюється з цих даних, живе
 * в моделях сутностей. Так видно, що змінилось на сервері, коли перестало
 * збиратись.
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
export type StepMode = "auto" | "confirm";

/**
 * Смуга черги — чого саме задача чекає: `main` — свого місця в конвеєрі,
 * `render` — рендеру, `tail` — мініатюри й публікації. Працює завжди одна
 * задача, тож смуга задає лише пріоритет: `tail`, далі `render`, далі `main`.
 */
export type Lane = "main" | "render" | "tail";

/** `place` 0 — працює просто зараз; 1 і далі — скільки задач піде перед нею. */
export type QueueSlot = { lane: Lane; place: number };
export type MusicMode = "pick" | "random" | "generate";
/** Хто пише текст: модель за описом і джерелами (`write`) чи сама людина. */
export type ScriptMode = "write" | "manual";

/**
 * Хто робить мініатюру: Krea 2 Turbo за промптом людини (`krea`) чи людина
 * цілком, своїм файлом (`manual`).
 *
 * `manual` — спосіб пройти крок, коли картинка вже намальована в редакторі:
 * там немає ні генерації, ні п'яти хвилин відеокарти, лише файл із комп'ютера.
 */
export type ThumbMode = "krea" | "manual";

export type JobStatus =
  | "pending"
  | "running"
  | "waiting"
  | "done"
  | "failed"
  | "cancelled";

export type StepStatus =
  | "pending"
  | "running"
  | "waiting"
  | "awaiting_input"
  | "done"
  | "failed"
  | "skipped";

export type JobState = {
  videoNo?: number;
  scriptPath?: string;
  /** Джерела з хвоста сценарію — у файлі їх уже немає, в описі будуть. */
  scriptSources?: { n: number; title: string; url: string }[];
  voiceSec?: number;
  voiceWav?: string;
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
  scenesFixProfile?: { model: string; effort: string | null };
  /** Композицію прийнято як є: крок доведеться без жодного виклику моделі. */
  scenesAccepted?: boolean;
  thumbPrompt?: string;
  thumbPath?: string;
  thumbCandidates?: string[];
  thumbPick?: number;
  publishVideoId?: string;
  publishUrl?: string;
  publishedAt?: number;
  publishStatus?: string;
};

/** Приватність на каналі. `private` — свідомий типовий вибір. */
export type Privacy = "private" | "unlisted" | "public";

/** Картка відео: те, що людина бачить перед публікацією, і те, що поїде. */
export type VideoCard = {
  title: string;
  description: string;
  tags: string[];
  privacy: Privacy;
  publishAt: string | null;
  categoryId: string;
  madeForKids: boolean;
};

/** Стан підключення каналу. Мережу цей ендпоінт не чіпає. */
export type YouTubeStatus = {
  configured: boolean;
  connected: boolean;
  channel: { id: string; title: string; url: string } | null;
  redirectUri: string;
  credentialsFile: string;
  scopes: string[];
  connectedAt: number | null;
  /** Згода дає право правити викладене — без нього дату виходу не перенести. */
  canManage: boolean;
  problem: string | null;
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

/**
 * Еталон стилю мініатюр — файл із теки `thumb-refs`.
 *
 * `used` каже, чи цей файл справді доїжджає до моделі: у промпт іде лише перша
 * четвірка за абеткою, бо кожна картинка коштує токенів.
 */
export type ThumbRef = {
  name: string;
  path: string;
  bytes: number;
  used: boolean;
};

/** Пісочниця мініатюр: та сама генерація, що в кроці, тільки без задачі. */
export type ThumbBench = {
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  progress: { done: number; total: number; etaSec?: number; message?: string } | null;
  log: { ts: number; level: string; message: string }[];
  error: string | null;
  prompt: string | null;
  width: number;
  height: number;
  /** Токени зображення — саме в них міряється ціна вибраного розміру. */
  tokens: number;
  /** Скільки кадрів замовлено — щоб було видно, скількох іще чекати. */
  count: number;
  /** Готові кадри. Дописуються по одному, щойно модель їх віддає. */
  candidates: string[];
  /**
   * Місце в спільній із задачами черзі: 0 — працює зараз, 1 і далі — скільки
   * прогонів попереду, `null` — у черзі його немає.
   */
  place: number | null;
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

export type LivePhase = "starting" | "thinking" | "writing" | "tool" | "done";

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
  turns: number;
  usage: {
    input: number;
    output: number;
    cacheWrite: number;
    cacheRead: number;
    thinking: number;
  };
};

export type Profile = { model: string; effort: string | null; overridden: boolean };

/** Що це за модель: сила, призначення й ціна за мільйон токенів. */
export type ModelInfo = {
  id: string;
  title: string;
  power: number;
  rank: string;
  purpose: string;
  price: { input: number; output: number; cacheRead: number };
  contextK: number;
};

export type ProfilesPayload = {
  profiles: Record<string, Profile>;
  titles: Record<string, string>;
  efforts: string[];
  models: ModelInfo[];
  /** Коли прайс звірено — ціни живуть у коді, а не приходять від Anthropic. */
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

export type StudioStatus = { running: boolean; url: string; startedAt: number | null };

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

export type TrendSort = "heat" | "growth" | "views" | "fresh";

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
};

export type TrendPhrase = {
  text: string;
  videos: number;
  weight: number;
  channels: number;
  ids: string[];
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
  phrases: TrendPhrase[];
  channels: TrendChannel[];
  sweep: TrendSweep;
  quota: { spent: number; left: number; limit: number };
  window: { days: number; matureDays: number; shortMaxSec: number; halfLifeDays: number };
  /** Необов'язковий крок із моделлю ввімкнено в конфігу. */
  ideas: boolean;
  /** `shown` — скільки відео пройшло фільтри, а не скільки на сторінці. */
  counts: { shown: number; hidden: number; noBase: number };
  /** Де ми в списку: скільки пропущено, скільки на сторінці, скільки всього. */
  page: { offset: number; limit: number; total: number };
};

export type TrendIdea = { title: string; angle: string; why: string };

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

// ── стрічка джерел ──────────────────────────────────────────────────────────

/** Чи вже взявся хтось у ніші за цю тему. */
export type CoverageStatus = "open" | "starting" | "covered";
export type StorySort = "heat" | "growth" | "fresh";

export type CoveringVideo = {
  id: string;
  title: string;
  url: string;
  channelTitle: string;
  publishedAt: number;
  /** Слова, за якими новина зійшлася з відео. */
  shared: string[];
};

export type NewsStory = {
  id: string;
  sourceId: string;
  sourceTitle: string;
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
  /** У скільки разів помітніше за типове для свого джерела. */
  outlier: number | null;
  growth: number | null;
  rising: number | null;
  heat: number;
  covered: CoveringVideo[];
  status: CoverageStatus;
  matched: string[];
  /** За скільки днів новина випередила перше відео про неї. */
  leadDays: number | null;
};

export type NewsSource = {
  id: string;
  kind: string;
  title: string;
  url: string;
  enabled: boolean;
  addedAt: number;
  checkedAt: number | null;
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
    nextAt: number | null;
  };
  window: { days: number; videoDays: number };
  counts: { open: number; starting: number; covered: number; hidden: number };
  /** Виміряне випередження стрічки над відео — не обіцяне, а з власних даних. */
  lead: { medianDays: number | null; samples: number };
  /** Скільки каналів у ніші. Без них колонка «чи зняли» нічого не означає. */
  channels: number;
};

export type NewsSweepResult = {
  sources: number;
  stories: number;
  fresh: number;
  problems: string[];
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
