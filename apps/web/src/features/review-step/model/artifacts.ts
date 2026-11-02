import type { AbTest, Reference, Step, Track, VideoCard, YouTubeChannel } from "@/shared/api";

/**
 * Артефакти кроків.
 *
 * Сервер зберігає їх одним JSON-полем, тож типів у нього немає — форма кожного
 * артефакту задана тим, що крок кладе в `setArtifacts`. Описи зібрані тут, а не
 * розсипані по компонентах, щоб зміну в кроці було видно в одному місці.
 */

export type ScriptArtifacts = {
  scriptPath?: string;
  /** Текст дала людина — моделі на цьому кроці не було. */
  manual?: boolean;
  refs?: Reference[];
  /** Ті з джерел, з яких модель справді отримала текст. */
  refsRead?: string[];
  /**
   * Відкриті, але не прочитані: 404, пейвол, сторінка, яку малює JavaScript.
   * У прогонах до появи поля його немає — там усе відкрите стоїть прочитаним.
   */
  refsFailed?: { url: string; why: string }[];
  /** Сторінки, яких людина не давала: модель знайшла й прочитала їх сама. */
  refsFound?: string[];
  /**
   * Скільки тексту дали на сценарій (`chars`) проти потрібного (`needed`).
   * `thin` — менше півтора сценарію; `find` — добір джерел був увімкнений.
   * `retold` — знаки в субтитрах чужих відео: переказ, у `chars` не входить.
   * Немає — обсягу не знали (сторінку дочитувала модель) або писали з пам'яті.
   */
  material?: { chars: number; retold?: number; needed: number; thin: boolean; find: boolean };
  /**
   * Джерела, дописані в кінець сценарію блоком `SOURCES_JSON`.
   *
   * Не те саме, що `refs`: ті дала людина на вході, а ці прийшли з текстом. У
   * файлі їх уже немає — вони зрізані, щоб не поїхати в озвучку, — і далі їхнє
   * єдине місце це опис під таймкодами.
   */
  sources?: { n: number; title: string; url: string }[];
  chars?: number;
  blocks?: number;
  chunks?: number;
  estimatedSec?: number;
  targetSec?: number;
  /** Звіт дослідження, з яким завели задачу, — і чи модель відкрила його файл. */
  research?: { name: string; chars: number; read: boolean };
  /**
   * Опис сцен, який модель написала разом із текстом: що показати в кожному
   * блоці й на яких фактах. Немає — сцени будуються з самої начитки.
   */
  sceneNotesPath?: string;
  sceneNotesSections?: number;
  /** Оцінка тексту як ролика для каналу — кнопкою «Оцінити». Нове «Переписати» її прибирає. */
  review?: ScriptReviewArtifact;
  /** Текст до правки за оцінкою — щоб повернути його одним збереженням. */
  beforeFixPath?: string;
};

/**
 * Крок «Сценарій сцен». `by: "script"` — опис уже написав сценарист, і крок
 * його лишив; `"model"` — крок написав його з самого тексту.
 */
export type StoryboardArtifacts = {
  sceneNotesPath?: string;
  sections?: number;
  blocks?: number;
  by?: "script" | "model" | "manual";
  /** Ручний режим задачі: крок чекає опису від людини. `sceneNotesPath` тоді — заготовка для поля. */
  manual?: boolean;
};

/** Зауваження оцінки: що не так і що переписати. `block` — з одиниці; `null` — про весь текст. */
export type ScriptIssue = { title: string; detail: string; quote: string; block: number | null };

export type ScriptReviewArtifact = {
  /** Від 1 до 10; `null` — модель числа не дала. */
  score: number | null;
  verdict: string;
  strengths: string[];
  issues: ScriptIssue[];
  at: number;
  model: string | null;
  /** Коли переписано за цією оцінкою — і за якими зауваженнями, з нуля. */
  fixedAt?: number;
  fixed?: number[];
};

export type VoiceArtifacts = {
  mp3?: string | null;
  wav?: string;
  durationSec?: number;
  sentences?: number;
  words?: number;
  problems?: number[];
  /**
   * Чанки, згенеровані останнім прогоном наново, — коли він переробляв частину
   * озвучки (дубль, правка, відмічені) чи все на замовлення. Після першої озвучки немає.
   */
  regenerated?: number[];
};

export type MusicArtifacts = {
  mode?: string;
  neededSec?: number;
  chosen?: string;
  track?: Track;
  tracks?: Track[];
  /** Що було відібрано наперед — заповнюється, коли крок усе одно спинився. */
  pool?: string[];
  /** Трек узято з наперед відібраних, а не обрано вручну. */
  fromPool?: boolean;
  caption?: string;
  durationSec?: number;
};

export type AssetsArtifacts = {
  voiceStatic?: string;
  bedStatic?: string;
  /** Бренди з тексту: чий знак додано в бібліотеку, чий уже був і чий не знайшовся. */
  logos?: BrandLogo[];
  /** Чому знаки не шукались: сценарію немає, модель не відповіла. */
  logosError?: string;
};

/**
 * `added` — знак знайдено й покладено в бібліотеку; `exists` — уже був, і текст
 * його називає; `linked` — уже був, але текст називає бренд інакше, і до файлу
 * дописано назву; `failed` — не знайшовся ніде.
 */
export type BrandLogo = {
  name: string;
  status: "added" | "linked" | "exists" | "failed";
  /** Назви, за якими знак знайдуть у тексті цього відео. */
  aliases: string[];
  file?: { set: string; name: string; path: string };
  /** `claude` — знак замінено на вибраний із того, що знайшов Claude; `manual` — на свій файл. */
  source?: "simple-icons" | "wikidata" | "site" | "claude" | "manual";
  why?: string;
  /** Коли знак замінено: файл часто зветься так само, і без цього браузер показав би старий. */
  replacedAt?: number;
};

export type ScenesArtifacts = {
  acts?: { act: number; start: number; end: number }[];
  compositionId?: string;
  /** Правки, які вже внесли руками, — найдавніша перша. */
  fixes?: { at: number; text: string; shot?: string }[];
  /** Крок пройшов без моделі: композицію прийняли як є. */
  accepted?: boolean;
  /** Ліміт прийшов уже після роботи — крок дорахував сам, без догенерації. */
  limitedAfterWork?: boolean;
};

export type RenderArtifacts = {
  path?: string;
  bytes?: number;
  frames?: number | null;
  elapsedSec?: number;
  fps?: number | null;
};

export type ThumbArtifacts = {
  /** Серію намальовано за шаблоном: чим, з яким промптом і скільки коштувало. */
  recipe?: {
    id: string;
    name: string;
    model: string;
    /** Промпт із підставленими змінними — рівно те, що бачила модель. */
    prompt: string;
    missing: string[];
    unknown: string[];
    refs: number;
    /** Файли бібліотеки, що пішли референсами; старі прогони цього поля не мають. */
    library?: string[];
    spent: number;
  };
  /** Крок пройшов у режимі `авто` з перевіркою напису: кадр обрав Клод. */
  auto?: boolean;
  /** Чим Клод пояснив свій вибір. */
  verdict?: string;
  /** За скільки пачок знайшовся придатний кадр. */
  rounds?: number;
  /** Уся серія кадрів, найстарші перші. */
  candidates?: string[];
  pick?: number;
  /** Кадри серії для A/B-тесту поруч з обраним — B і C. */
  test?: string[];
  path?: string | null;
  jpg?: string | null;
  /** Мініатюру вставили руками — згенерованих кадрів може й не бути. */
  custom?: boolean;
  /** Крок працював у ручному режимі: моделі в ньому не було. */
  manual?: boolean;
  source?: string;
  dir?: string | null;
  /**
   * Коли головну мініатюру змінювали востаннє. Шлях сталий, а файл за ним
   * переписують — обмін із варіантом, своя картинка, — тож версія картинки
   * береться звідси.
   */
  at?: number;
};

/**
 * Публікація. Тут два стани в одному типі: до вивантаження — те, що поїде
 * (`card`, `video`, `thumb`), після — те, що вже на каналі (`videoId`, `url`).
 * Розрізняє їх наявність `videoId`, і саме за ним панель вирішує, що малювати.
 */
export type PublishArtifacts = {
  video?: { path: string; bytes: number; durationSec: number | null };
  /** `at` — коли файл мініатюри змінювали: мітка версії для адреси картинки. */
  thumb?: { path: string | null; jpg: string | null; ready: boolean; at?: number };
  card?: VideoCard;
  /** Канал задачі — свіжий, а не той, що записав крок. `null` — жодного каналу немає. */
  channel?: YouTubeChannel | null;
  connected?: boolean;
  configured?: boolean;
  authProblem?: string | null;
  /** Назви, які запропонувала модель. */
  titleIdeas?: string[];
  /** Варіанти першого рядка опису з «Опис і теги»; опис складено з першого. */
  hookIdeas?: string[];
  /** До вивантаження: кадри B і C, відібрані в A/B-тест на кроці мініатюри. */
  testThumbs?: string[];
  /** Після вивантаження: набір для A/B-тесту в Studio. `null` — тестувати нічого. */
  abTest?: AbTest | null;
  /** Чому картку не можна вивантажити просто зараз. */
  problems?: string[];
  videoId?: string;
  url?: string;
  studioUrl?: string;
  publishedAt?: number;
  privacyStatus?: string;
  scheduledAt?: string | null;
  uploadStatus?: string | null;
  thumbOk?: boolean;
  /**
   * Субтитри зі сценарію й часу озвучки. До вивантаження — що поїде, після —
   * чи лягли (`at`). Немає — відео публікувалось раніше за субтитри.
   */
  captions?: {
    file: string | null;
    language: string;
    cues: number;
    at: number | null;
    problem: string | null;
    consent?: boolean;
  } | null;
  /**
   * Монетизація викладеного відео. API її не вмикає, тож тут — де вмикати в
   * Studio й чи людина позначила, що ввімкнула (`at`). `wanted: false` — для
   * цього відео від неї відмовились. Немає — не просили.
   */
  monetize?: { wanted: boolean; at: number | null; studioUrl: string } | null;
  /**
   * Таймкоди вже є — тобто озвучка пройшла й секції відомі.
   *
   * Від цього залежить, чи є сенс кликати модель: опис із розділами пишеться
   * по секціях начитки, і без них вийшов би переказ брифу за гроші.
   */
  chaptersReady?: boolean;
};

export const artifactsOf = <T>(step: Step): T => step.artifacts as T;
