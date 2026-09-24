import { and, asc, desc, eq, gt, gte, isNotNull, ne, notInArray, or, sql } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import { drafts, events, jobNotes, jobSteps, jobs } from "./schema";
import {
  config,
  defaultProfile,
  PROFILE_KEYS,
  STEP_KEYS,
  type Profile,
  type ProfileKey,
  type ProviderId,
  type StepKey,
  type StepMode,
} from "../../../../platform/config";
import { settingsService } from "../../../settings/public-api";
import type {
  JobStatus,
  MusicMode,
  ScriptMode,
  StepStatus,
  ThumbMode,
} from "@ycb/contracts";
import type { Reference } from "../../domain/refs";

/**
 * Уся довговічна пам'ять пайплайну. Ключове тут не схема, а те, навіщо вона:
 * прогін 20-хвилинного відео триває години, тож перезапуск сервера посеред
 * озвучки не має коштувати нічого. Стан кроку живе в базі, артефакти — на диску,
 * і крок сам вирішує, чи він уже зроблений.
 */

/**
 * Стани й режими описані в `@ycb/contracts`: їх однаково читають сервер і
 * інтерфейс. Репозиторій пропускає їх наскрізь — решта коду бере типи звідси,
 * бо тут же лежать і рядки, у яких вони трапляються.
 */
export type {
  JobStatus,
  MusicMode,
  ScriptMode,
  StepStatus,
  ThumbMode,
} from "@ycb/contracts";

/** Довільний стан, який кроки передають один одному. Пишеться в `jobs.state_json`. */
export type JobState = {
  /** Порядковий номер відео: `yt-video-<N>` у base_assets. */
  videoNo?: number;
  scriptPath?: string;
  /**
   * Джерела, дописані в кінець сценарію блоком `SOURCES_JSON`.
   *
   * З файлу вони зрізаються ще на кроці сценарію — інакше поїхали б в озвучку
   * й були б прочитані вголос, — і живуть далі тут. Потрібні рівно в одному
   * місці: в описі під таймкодами.
   */
  scriptSources?: { n: number; title: string; url: string }[];
  scriptChars?: number;
  scriptBlocks?: number;
  estimatedSec?: number;
  /** Реальна тривалість озвучки — від неї рахується музика й композиція. */
  voiceSec?: number;
  voiceWav?: string;
  toonPath?: string;
  timelineCsv?: string;
  musicWav?: string;
  musicMp3?: string;
  acts?: { id: number; start: number; end: number; text: string }[];
  renderPath?: string;
  renderFps?: number;
  stills?: string[];

  // ── сцени ────────────────────────────────────────────────────────────────
  /**
   * Правка композиції, замовлена словами: «в акті 3 підпис налазить на графік».
   *
   * Живе рівно до того моменту, коли крок її внесе, — і тільки після вдалого
   * виклику. Обірваний лімітом крок має знайти її на місці й спробувати ще раз.
   */
  scenesFix?: string;
  /**
   * Знімок екрана до цієї правки — те саме місце, тільки пальцем.
   *
   * Словами описати кадр буває довше, ніж показати: «підпис налазить на графік»
   * стосується одного з чотирьох підписів, і модель шукала б навмання. Файл
   * лежить на диску, а моделі йде його шлях — відкриває вона його сама.
   *
   * Живе рівно стільки ж, скільки й `scenesFix`: знімається тільки після
   * вдалого виклику, разом із текстом.
   */
  scenesFixShot?: string;
  /**
   * Модель і глибина, на яких іде ЦЯ правка.
   *
   * Порожньо — правка йде на моделі кроку, і це типовий випадок. Поле існує
   * тому, що ціна тут не головне: правка дрібна на вигляд, але це та сама
   * композиція, і слабша модель уміє зламати її рівно так само, як написати.
   * Тому вибір за людиною, а не за арифметикою.
   *
   * Живе стільки ж, скільки сама правка: знімається разом із нею.
   */
  scenesFixProfile?: { provider?: ProviderId; model: string; effort: string | null };
  /** Внесені правки — панель показує їх списком, моделі вони не йдуть. */
  scenesFixLog?: { at: number; text: string; shot?: string }[];
  /**
   * Композицію прийнято як є: на цьому кроці модель більше не кличемо.
   *
   * Ставиться руками з панелі й живе до кінця кроку. Сенс рівно один — зупинити
   * догенерацію: коли на диску вже є те, що влаштовує, кожен наступний виклик
   * переписує зроблене за свої гроші. Крок при цьому не стає «пропущеним»: він
   * так само перевіряє збірку й знімає кадри, просто робить це без моделі.
   *
   * Знімається сам, коли крок дійшов до кінця, і навмисно — коли просять
   * правку або переписати наново: обидва ці прохання і Є проханням кликати
   * модель.
   */
  scenesAccepted?: boolean;

  // ── мініатюра ────────────────────────────────────────────────────────────
  /**
   * Промпт для Krea 2 Turbo — англійською, разом із написом, який має бути на
   * кадрі. Пише його людина: текст на мініатюрі модель мусить відтворити
   * буквально, і переказувати його через ще одну модель нема сенсу.
   */
  thumbPrompt?: string;
  /**
   * Два рядки тексту, які мають бути на кадрі, — верхній і нижній.
   *
   * Живуть окремо від промпта, хоч і входять у нього. Не для показу: саме за
   * ними Клод у режимі `авто` звіряє готовий кадр по літерах, а виловлювати їх
   * назад із англійського абзацу регуляркою по лапках — спосіб рано чи пізно
   * звірити кадр не з тим текстом.
   */
  thumbTop?: string;
  thumbBottom?: string;
  /** Скільки кадрів домалювати наступним прогоном. Порожньо — число з конфігу. */
  thumbCount?: number;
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

  // ── публікація ───────────────────────────────────────────────────────────
  /** Назва на каналі. Порожньо — береться назва задачі. */
  publishTitle?: string;
  publishDescription?: string;
  publishTags?: string[];
  publishPrivacy?: "private" | "unlisted" | "public";
  /** ISO-час відкладеної публікації; разом із ним відео вантажиться прихованим. */
  publishAt?: string | null;
  publishCategoryId?: string;
  publishMadeForKids?: boolean;
  /**
   * Людина побачила, що саме поїде, і натиснула «Опублікувати».
   *
   * Прапорець одноразовий і знімається одразу після вивантаження. Без нього
   * крок нічого не робить — саме це не дає конвеєру залити відео на канал без
   * людини, у якому б режимі крок не стояв.
   */
  publishConfirmed?: boolean;
  /** Назви, які запропонувала модель, — показуються як варіанти під полем. */
  publishTitleIdeas?: string[];
  /** Назви B і C для A/B-тесту в Studio. На канал через API не їдуть. */
  publishTitleTest?: string[];
  publishVideoId?: string;
  publishUrl?: string;
  publishedAt?: number;
  /** Приватність, з якою відео насправді лягло на канал. */
  publishStatus?: string;
  /** Чи доїхала мініатюра — окремий запит після відео, і він може впасти сам. */
  publishThumbOk?: boolean;

  // ── ліміт моделі ─────────────────────────────────────────────────────────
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
  /** Хто робить мініатюру: Krea 2 Turbo за промптом чи людина своїм файлом. */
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
   * Відео-аппа, у якій лежать файли цього відео. Записується в мить створення
   * з аппи каналу й далі не міняється. `null` — аппа з конфігу.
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
  /**
   * Людина дозволила ЗАПУСК цього кроку.
   *
   * Не те саме, що `interacted`: той означає «результат бачив і згоден», а це —
   * «починай». Дорогі кроки питають двічі й про різне: рендер годину займає
   * відеокарту, і питати про нього після того, як він відпрацював, пізно.
   */
  started_ok: number;
  started_at: number | null;
  finished_at: number | null;
  /**
   * Скільки крок реально ПРАЦЮВАВ, у мілісекундах.
   *
   * Не те саме, що `finished_at - started_at`. Крок із підтвердженням
   * закінчується не тоді, коли зробив роботу, а тоді, коли людина натиснула
   * «продовжити», — і різниця між цим буває нічною. У картці такий крок
   * показував «959 хв», хоч працював чотири.
   *
   * Тому час накопичується при кожному виході зі стану `running`: у сумі
   * виходить робота, а не очікування, і повторні спроби додаються до неї.
   */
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
 * З'єднання з базою.
 *
 * Схему тепер веде Drizzle (`platform/database/migrations`), а не цей файл:
 * раніше тут стояли `CREATE TABLE IF NOT EXISTS` на чотирнадцять таблиць і
 * десяток `ADD COLUMN`, які виконувались на кожному імпорті модуля. Порівняти
 * таку схему з реальною базою можна було тільки очима.
 */
/**
 * Рядок таблиці — рядком, яким його знає решта коду.
 *
 * Імена полів тут ті самі, що в базі, і це не недогляд: вони їдуть у відповідь
 * `/api/jobs/:id` як є, тож перейменування було б зміною договору, а не
 * охайністю. Порядок теж збережений, колонка за колонкою: у JSON він видимий, а
 * звіряється договір текстом.
 */
const toJob = (r: typeof jobs.$inferSelect): Job => ({
  id: r.id,
  title: r.title,
  description: r.description,
  target_sec: r.targetSec,
  slug: r.slug,
  composition_id: r.compositionId,
  voice: r.voice,
  research: r.research,
  music_mode: r.musicMode as MusicMode,
  music_track: r.musicTrack,
  music_duration_sec: r.musicDurationSec,
  status: r.status as JobStatus,
  state_json: r.stateJson,
  cost_usd: r.costUsd,
  error: r.error,
  created_at: r.createdAt,
  updated_at: r.updatedAt,
  script_session_id: r.scriptSessionId,
  scenes_session_id: r.scenesSessionId,
  scenes_primed: r.scenesPrimed,
  profiles_json: r.profilesJson,
  music_pool_json: r.musicPoolJson,
  refs_json: r.refsJson,
  script_mode: r.scriptMode as ScriptMode,
  script_text: r.scriptText,
  thumb_mode: r.thumbMode as ThumbMode,
  channel_id: r.channelId,
  video_app: r.videoApp,
});

const toStep = (r: typeof jobSteps.$inferSelect): JobStep => ({
  job_id: r.jobId,
  key: r.key as StepKey,
  idx: r.idx,
  mode: r.mode as StepMode,
  status: r.status as StepStatus,
  interacted: r.interacted,
  started_at: r.startedAt,
  finished_at: r.finishedAt,
  cost_usd: r.costUsd,
  artifacts_json: r.artifactsJson,
  error: r.error,
  redo: r.redo,
  worked_ms: r.workedMs,
  started_ok: r.startedOk,
});

const toEvent = (r: typeof events.$inferSelect): JobEvent => ({
  id: r.id,
  job_id: r.jobId,
  step_key: r.stepKey,
  ts: r.ts,
  level: r.level as LogLevel,
  message: r.message,
});

const toDraft = (r: typeof drafts.$inferSelect): Draft => ({
  id: r.id,
  title: r.title,
  hint: r.hint,
  body_json: r.bodyJson,
  created_at: r.createdAt,
  updated_at: r.updatedAt,
});

/**
 * Догін кроків на живих задачах.
 *
 * `job_steps` заповнюється один раз, у `createJob`. Список кроків росте, і в
 * задачі, створеній до появи нового ключа, рядка просто немає — а цикл прогону
 * бере його як обов'язковий. Тобто будь-який повторний запуск старої задачі
 * спотикався б на порожньому рядку. `INSERT OR IGNORE` по первинному ключу
 * робить догін ідемпотентним: на другому старті сервера це нуль записів.
 *
 * Заразом вирівнюється `idx`: за ним іде і порядок у картці, і каскад
 * `resetFrom`, який шукає позицію в `STEP_KEYS`. Розійтись їм не можна.
 *
 * Кличе це `AppModule` під час запуску, а не сам файл під час імпорту. Різниця
 * не косметична: імпорт репозиторію не повинен писати в базу. Поки писав,
 * будь-який тест, що просто згадав сусідній модуль, тихо правив робочу базу —
 * і одного разу правив саме її, бо схема там та сама.
 */
export function backfillSteps() {
  db.transaction((tx) => {
    for (const { id } of tx.select({ id: jobs.id }).from(jobs).all()) {
      STEP_KEYS.forEach((key, idx) => {
        tx.insert(jobSteps)
          .values({
            jobId: id,
            key,
            idx,
            mode: config.defaultStepModes[key] ?? "auto",
            status: "pending",
          })
          .onConflictDoNothing()
          .run();
      });
    }

    STEP_KEYS.forEach((key, idx) => {
      tx.update(jobSteps)
        .set({ idx })
        .where(and(eq(jobSteps.key, key), ne(jobSteps.idx, idx)))
        .run();
    });
  });
}

const now = () => Date.now();

// ── jobs ────────────────────────────────────────────────────────────────────

export function createJob(input: {
  id: string;
  title: string;
  description: string;
  targetSec: number;
  voice: string;
  musicMode: MusicMode;
  musicTrack: string | null;
  /** Наперед відібрані треки: крок вибере з них сам, замість питати. */
  musicPool?: string[];
  musicDurationSec: number | null;
  /** Посилання, з яких писати текст. Порожньо — модель пише з пам'яті. */
  refs?: Reference[];
  /** `manual` — текст уже написаний людиною, моделі тут робити нічого. */
  scriptMode?: ScriptMode;
  /** Сам текст: потрібен лише в ручному режимі. */
  scriptText?: string;
  /** `manual` — мініатюру дасть людина файлом, моделі тут робити нічого. */
  thumbMode?: ThumbMode;
  modes: Record<StepKey, StepMode>;
  /** Перекриття моделей, обрані ще у формі створення. */
  profiles?: ProfileOverrides;
  /** Канал, для якого відео. */
  channelId?: string | null;
  /** Аппа, у якій відео робитиметься. Порожньо — аппа з конфігу. */
  videoApp?: string | null;
}): Job {
  const ts = now();

  db.transaction((tx) => {
    tx.insert(jobs)
      .values({
        id: input.id,
        title: input.title,
        description: input.description,
        targetSec: input.targetSec,
        voice: input.voice,
        musicMode: input.musicMode,
        musicTrack: input.musicTrack,
        musicPoolJson: JSON.stringify(input.musicPool ?? []),
        musicDurationSec: input.musicDurationSec,
        refsJson: JSON.stringify(input.refs ?? []),
        scriptMode: input.scriptMode ?? "write",
        scriptText: input.scriptText ?? "",
        thumbMode: input.thumbMode ?? "krea",
        profilesJson: JSON.stringify(input.profiles ?? {}),
        channelId: input.channelId ?? null,
        videoApp: input.videoApp ?? null,
        costUsd: 0,
        createdAt: ts,
        updatedAt: ts,
      })
      .run();

    STEP_KEYS.forEach((key, idx) => {
      tx.insert(jobSteps)
        .values({ jobId: input.id, key, idx, mode: input.modes[key] ?? "auto" })
        .run();
    });
  });

  return getJob(input.id)!;
}

export function getJob(id: string): Job | null {
  const row = db.select().from(jobs).where(eq(jobs.id, id)).get();
  return row ? toJob(row) : null;
}

export function listJobs(): Job[] {
  return db.select().from(jobs).orderBy(desc(jobs.createdAt)).all().map(toJob);
}

/**
 * Задачі без каналу — під канал.
 *
 * Лише ті, у кого каналу немає зовсім: задачу, заведену для іншого каналу,
 * тихо переписати на цей означало б відправити її відео не туди.
 */
export function adoptUnbound(channelId: string): number {
  return db
    .update(jobs)
    .set({ channelId })
    .where(sql`${jobs.channelId} IS NULL`)
    .run().changes;
}

/** Скільки задач у кожного каналу. Ключ `null` — задачі без каналу. */
export function jobsPerChannel(): Map<string | null, number> {
  const rows = db
    .select({ channel: jobs.channelId, n: sql<number>`count(*)` })
    .from(jobs)
    .groupBy(jobs.channelId)
    .all();
  return new Map(rows.map((r) => [r.channel, r.n]));
}

export function setJobStatus(id: string, status: JobStatus, error?: string | null) {
  db.update(jobs)
    .set({ status, error: error ?? null, updatedAt: now() })
    .where(eq(jobs.id, id))
    .run();
}

export function getState(id: string): JobState {
  const row = db.select({ stateJson: jobs.stateJson }).from(jobs).where(eq(jobs.id, id)).get();
  return row ? (JSON.parse(row.stateJson) as JobState) : {};
}

/** Часткове злиття — кроки дописують свої поля, не знаючи про чужі. */
export function patchState(id: string, patch: JobState): JobState {
  const merged = { ...getState(id), ...patch };
  db.update(jobs)
    .set({ stateJson: JSON.stringify(merged), updatedAt: now() })
    .where(eq(jobs.id, id))
    .run();
  return merged;
}

/**
 * Поля, які дозволено правити ззовні, — і їхні імена в таблиці.
 *
 * Список закритий навмисно: `patchJob` приймає те, що прийшло з кроку, і без
 * цієї таблиці будь-яке зайве поле поїхало б у `UPDATE` як є.
 */
const PATCHABLE = {
  slug: "slug",
  composition_id: "compositionId",
  music_mode: "musicMode",
  music_track: "musicTrack",
  music_duration_sec: "musicDurationSec",
  thumb_mode: "thumbMode",
  script_session_id: "scriptSessionId",
  scenes_session_id: "scenesSessionId",
  channel_id: "channelId",
  video_app: "videoApp",
} as const;

export function patchJob(
  id: string,
  patch: Partial<
    Pick<
      Job,
      | "slug"
      | "composition_id"
      | "music_mode"
      | "music_track"
      | "music_duration_sec"
      | "thumb_mode"
      | "script_session_id"
      | "scenes_session_id"
      | "channel_id"
      | "video_app"
    >
  >,
) {
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (keys.length === 0) return;

  const set: Partial<typeof jobs.$inferInsert> = { updatedAt: now() };
  for (const key of keys) {
    Object.assign(set, { [PATCHABLE[key]]: patch[key] });
  }

  db.update(jobs).set(set).where(eq(jobs.id, id)).run();
}

export function addCost(id: string, stepKey: StepKey, usd: number) {
  if (!usd) return;
  db.transaction((tx) => {
    tx.update(jobs)
      .set({ costUsd: sql`${jobs.costUsd} + ${usd}`, updatedAt: now() })
      .where(eq(jobs.id, id))
      .run();
    tx.update(jobSteps)
      .set({ costUsd: sql`${jobSteps.costUsd} + ${usd}` })
      .where(and(eq(jobSteps.jobId, id), eq(jobSteps.key, stepKey)))
      .run();
  });
}

/**
 * Замітка до задачі.
 *
 * `shots` — шляхи до картинок на диску, найдавніша перша. Порожній список
 * нормальний: замітка з самого тексту — найчастіший випадок.
 */
export type JobNote = { id: string; text: string; shots: string[]; created_at: number };

type NoteRow = typeof jobNotes.$inferSelect;

const noteOf = (row: NoteRow): JobNote => ({
  id: row.id,
  text: row.text,
  shots: JSON.parse(row.shotsJson) as string[],
  created_at: row.createdAt,
});

/** Замітки задачі, найновіша перша: писали останнє — читають першим. */
export function listNotes(jobId: string): JobNote[] {
  return db
    .select()
    .from(jobNotes)
    .where(eq(jobNotes.jobId, jobId))
    .orderBy(desc(jobNotes.createdAt), desc(sql`rowid`))
    .all()
    .map(noteOf);
}

export function addNote(jobId: string, text: string, shots: string[]): JobNote {
  const note: JobNote = {
    id: crypto.randomUUID(),
    text,
    shots,
    created_at: Date.now(),
  };

  db.insert(jobNotes)
    .values({
      id: note.id,
      jobId,
      text: note.text,
      shotsJson: JSON.stringify(note.shots),
      createdAt: note.created_at,
    })
    .run();

  return note;
}

/**
 * Прибрати замітку й сказати, що в ній було.
 *
 * Повертає видалене, а не `void`: картинки лежать файлами, і той, хто стирає
 * рядок, має дізнатись, які саме файли лишились без господаря.
 */
export function deleteNote(jobId: string, noteId: string): JobNote | null {
  const row = db
    .select()
    .from(jobNotes)
    .where(and(eq(jobNotes.jobId, jobId), eq(jobNotes.id, noteId)))
    .get();
  if (!row) return null;

  db.delete(jobNotes).where(eq(jobNotes.id, noteId)).run();
  return noteOf(row);
}

export function deleteJob(id: string) {
  db.delete(jobs).where(eq(jobs.id, id)).run();
}

/**
 * Чи тримається за цей файл ще хтось.
 *
 * Каталог підкладок у Ace-Step спільний: трек, згенерований під одне відео,
 * наступне могло просто обрати зі списку. Видалити його разом із першою
 * задачею означало б забрати звук у другої.
 */
export function trackUsedByOthers(jobId: string, trackPath: string): boolean {
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(jobs)
    .where(and(ne(jobs.id, jobId), eq(jobs.musicTrack, trackPath)))
    .get();
  return (row?.n ?? 0) > 0;
}

/**
 * Скільки задач посилається на трек і чи є серед них жива.
 *
 * Питання не академічне: перейменувати підкладку під ногами в задачі, що саме
 * рендериться, означає віддати їй шлях, якого вже немає.
 */
export function trackUsage(): Map<string, { total: number; active: number }> {
  const rows = db
    .select({
      track: jobs.musicTrack,
      total: sql<number>`count(*)`,
      active: sql<number>`sum(${jobs.status} IN ('pending', 'running', 'waiting'))`,
    })
    .from(jobs)
    .where(isNotNull(jobs.musicTrack))
    .groupBy(jobs.musicTrack)
    .all();

  return new Map(
    rows.map((r) => [String(r.track).toLowerCase(), { total: r.total, active: r.active }]),
  );
}

/**
 * Перейменування треку в усіх слідах, які лишила база.
 *
 * Шлях лежить у трьох місцях: обраний трек задачі, її стан (звідти його бере
 * розкладка ассетів) і пул, відібраний наперед. Оновити лише перший означало б
 * лишити задачу з коректною карткою й битим станом.
 */
export function retargetTrack(oldPath: string, newPath: string) {
  db.transaction((tx) => {
    tx.update(jobs)
      .set({ musicTrack: newPath, updatedAt: now() })
      .where(eq(jobs.musicTrack, oldPath))
      .run();

    // Шлях у стані й пулі лежить усередині JSON, де слеші вже екрановані, тож
    // шукати його через LIKE марно — задач тут десятки, дешевше перебрати.
    const rows = tx
      .select({ id: jobs.id, stateJson: jobs.stateJson, poolJson: jobs.musicPoolJson })
      .from(jobs)
      .all();

    for (const row of rows) {
      const state = JSON.parse(row.stateJson) as JobState;
      if (state.musicWav === oldPath) state.musicWav = newPath;

      let pool: string[] = [];
      try {
        const parsed = JSON.parse(row.poolJson || "[]");
        if (Array.isArray(parsed)) pool = parsed.map((p) => (p === oldPath ? newPath : p));
      } catch {
        pool = [];
      }

      tx.update(jobs)
        .set({ stateJson: JSON.stringify(state), musicPoolJson: JSON.stringify(pool) })
        .where(eq(jobs.id, row.id))
        .run();
    }
  });
}

// ── наскрізні налаштування ──────────────────────────────────────────────────

/** Підкладки, відібрані для автовибору. Порожньо — крок питатиме щоразу. */
// ── чернетки нового відео ───────────────────────────────────────────────────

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

export function listDrafts(): DraftRow[] {
  return db
    .select({
      id: drafts.id,
      title: drafts.title,
      hint: drafts.hint,
      created_at: drafts.createdAt,
      updated_at: drafts.updatedAt,
    })
    .from(drafts)
    .orderBy(desc(drafts.updatedAt))
    .all();
}

export function getDraft(id: string): Draft | null {
  const row = db.select().from(drafts).where(eq(drafts.id, id)).get();
  return row ? toDraft(row) : null;
}

/**
 * Зберегти чернетку: нову або ту саму.
 *
 * `id` приходить від форми й означає «це та сама чернетка, яку відкривали»:
 * друге натискання «зберегти» має оновити її, а не покласти поруч копію. Якщо
 * id немає або запис за ним уже прибрали — заводиться нова.
 */
export function saveDraft(input: {
  id?: string | null;
  title: string;
  hint: string;
  body: unknown;
}): Draft {
  const ts = now();
  const id = input.id && getDraft(input.id) ? input.id : crypto.randomUUID();

  db.insert(drafts)
    .values({
      id,
      title: input.title,
      hint: input.hint,
      bodyJson: JSON.stringify(input.body),
      createdAt: ts,
      updatedAt: ts,
    })
    .onConflictDoUpdate({
      target: drafts.id,
      set: {
        title: sql`excluded.title`,
        hint: sql`excluded.hint`,
        bodyJson: sql`excluded.body_json`,
        updatedAt: sql`excluded.updated_at`,
      },
    })
    .run();

  return getDraft(id)!;
}

/** `false` — чернетки вже не було: її прибрали в іншій вкладці. */
export function deleteDraft(id: string): boolean {
  return db.delete(drafts).where(eq(drafts.id, id)).run().changes > 0;
}


// ── профілі викликів ────────────────────────────────────────────────────────

export type ProfileOverrides = Partial<Record<ProfileKey, Partial<Profile>>>;

function readOverrides(jobId: string): ProfileOverrides {
  const row = db
    .select({ profilesJson: jobs.profilesJson })
    .from(jobs)
    .where(eq(jobs.id, jobId))
    .get();
  if (!row) return {};
  try {
    return JSON.parse(row.profilesJson) as ProfileOverrides;
  } catch {
    return {};
  }
}

/**
 * Типовий вибір: конфіг, поверх нього — те, що обрали в налаштуваннях.
 *
 * Два шари, а не один, бо це різні за природою рішення. Конфіг — шар машини:
 * що встановлено й чим запускати. Налаштування — рішення людини, яка дивиться
 * на рахунок, і міняють його з панелі, а не редактором.
 */
export function configuredProfile(key: ProfileKey): Profile {
  const base = defaultProfile(key);
  const saved = settingsService.assistantDefaults()[key];
  if (!saved) return base;

  return {
    // Модель без провайдера — це вибір, зроблений до появи чужих провайдерів.
    provider: (saved.provider as Profile["provider"]) ?? (saved.model ? "anthropic" : base.provider),
    model: saved.model ?? base.model,
    effort: saved.effort === undefined ? base.effort : saved.effort,
    overridden: false,
  };
}

/**
 * Яка модель і який рівень міркування піде на цей виклик.
 *
 * Типовий вибір задає основу, задача її перекриває. Порядок саме такий, а не
 * навпаки: типове — це «як зазвичай», а перекриття в базі — свідоме рішення
 * людини для конкретного відео, і воно має перемагати.
 */
export function resolveProfile(jobId: string, key: ProfileKey): Profile {
  const base = configuredProfile(key);
  const over = readOverrides(jobId)[key];
  if (!over) return base;
  return {
    // Перекриття, записане до появи чужих провайдерів, знає лише модель — і це
    // модель підписки: іншої тоді не було.
    provider: over.provider ?? (over.model ? "anthropic" : base.provider),
    model: over.model ?? base.model,
    effort: over.effort === undefined ? base.effort : over.effort,
    overridden: true,
  };
}

/** Усі профілі задачі — для інтерфейсу, з уже застосованими перекриттями. */
export function listProfiles(jobId: string): Record<string, Profile> {
  const over = readOverrides(jobId);
  const out: Record<string, Profile> = {};
  for (const key of PROFILE_KEYS) {
    out[key] = { ...resolveProfile(jobId, key), overridden: over[key] !== undefined };
  }
  return out;
}

/** Типові профілі, без прив'язки до задачі — для форми створення й налаштувань. */
export function defaultProfiles(): Record<string, Profile> {
  const out: Record<string, Profile> = {};
  for (const key of PROFILE_KEYS) out[key] = configuredProfile(key);
  return out;
}

export function setProfile(jobId: string, key: ProfileKey, patch: Partial<Profile>) {
  const over = readOverrides(jobId);
  over[key] = { ...over[key], ...patch };
  db.update(jobs)
    .set({ profilesJson: JSON.stringify(over), updatedAt: now() })
    .where(eq(jobs.id, jobId))
    .run();
}

/** Скинути перекриття до того, що в конфігу. */
export function clearProfile(jobId: string, key: ProfileKey) {
  const over = readOverrides(jobId);
  delete over[key];
  db.update(jobs)
    .set({ profilesJson: JSON.stringify(over), updatedAt: now() })
    .where(eq(jobs.id, jobId))
    .run();
}

// ── сесії Claude ────────────────────────────────────────────────────────────

export type SessionPhase = "script" | "scenes";

const SESSION_COLUMN: Record<SessionPhase, "script_session_id" | "scenes_session_id"> = {
  script: "script_session_id",
  scenes: "scenes_session_id",
};

/**
 * Завести сесію для виклику фази.
 *
 * Ідентифікатор вигадуємо самі й одразу пишемо в базу, ДО виклику: інакше
 * падіння процесу лишило б на диску розмову, про яку ми більше ніколи не
 * дізнаємось, а її треба вміти відкрити в переглядачі.
 *
 * Кожен виклик отримує свіжу сесію. Продовжувати нема чого: на фазу припадає
 * рівно одне звернення, а на ручному перезапуску стара стрічка була б чистим
 * збитком — заміряно, продовження коштує перезапису всього транскрипту.
 */
export function ensureSession(jobId: string, phase: SessionPhase): string {
  const id = crypto.randomUUID();
  db.update(jobs)
    .set({ [SESSION_COLUMN[phase]]: id, updatedAt: now() })
    .where(eq(jobs.id, jobId))
    .run();
  return id;
}

/**
 * Чи заводила якась задача таку стрічку розмови.
 *
 * Половина відповіді на питання «чи наша ця стрічка». Друга половина — книга
 * викликів помічника: стрічку могли завести й поза кроком, наприклад для
 * картки публікації.
 */
export function jobKnowsSession(sessionId: string): boolean {
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(jobs)
    .where(
      or(eq(jobs.scriptSessionId, sessionId), eq(jobs.scenesSessionId, sessionId)),
    )
    .get();

  return (row?.n ?? 0) > 0;
}

// ── steps ───────────────────────────────────────────────────────────────────

export function listSteps(jobId: string): JobStep[] {
  return db
    .select()
    .from(jobSteps)
    .where(eq(jobSteps.jobId, jobId))
    .orderBy(asc(jobSteps.idx))
    .all()
    .map(toStep);
}

export function getStep(jobId: string, key: StepKey): JobStep | null {
  const row = db
    .select()
    .from(jobSteps)
    .where(and(eq(jobSteps.jobId, jobId), eq(jobSteps.key, key)))
    .get();
  return row ? toStep(row) : null;
}

export function setStepStatus(
  jobId: string,
  key: StepKey,
  status: StepStatus,
  error?: string | null,
) {
  const ts = now();
  const started = status === "running" ? ts : null;
  const finished = status === "done" || status === "failed" || status === "skipped" ? ts : null;

  // Вихід із роботи — єдиний момент, коли відомо, скільки її було. Пауза на
  // підтвердження сюди не входить: у `waiting` крок уже нічого не робить.
  if (status !== "running") {
    db.update(jobSteps)
      .set({ workedMs: sql`${jobSteps.workedMs} + (${ts} - ${jobSteps.startedAt})` })
      .where(
        and(
          eq(jobSteps.jobId, jobId),
          eq(jobSteps.key, key),
          eq(jobSteps.status, "running"),
          isNotNull(jobSteps.startedAt),
        ),
      )
      .run();
  }

  db.update(jobSteps)
    .set({
      status,
      error: error ?? null,
      startedAt: sql`COALESCE(${started}, ${jobSteps.startedAt})`,
      finishedAt: finished,
    })
    .where(and(eq(jobSteps.jobId, jobId), eq(jobSteps.key, key)))
    .run();

  db.update(jobs).set({ updatedAt: ts }).where(eq(jobs.id, jobId)).run();
}

export function setStepMode(jobId: string, key: StepKey, mode: StepMode) {
  db.update(jobSteps)
    .set({ mode })
    .where(and(eq(jobSteps.jobId, jobId), eq(jobSteps.key, key)))
    .run();
}

export function setStepInteracted(jobId: string, key: StepKey, value = true) {
  db.update(jobSteps)
    .set({ interacted: value ? 1 : 0 })
    .where(and(eq(jobSteps.jobId, jobId), eq(jobSteps.key, key)))
    .run();
}

/** Дозвіл на запуск дорогого кроку. Одноразовий: `resetFrom` його знімає. */
export function setStepStarted(jobId: string, key: StepKey, value = true) {
  db.update(jobSteps)
    .set({ startedOk: value ? 1 : 0 })
    .where(and(eq(jobSteps.jobId, jobId), eq(jobSteps.key, key)))
    .run();
}

export function setStepArtifacts(jobId: string, key: StepKey, artifacts: unknown) {
  db.update(jobSteps)
    .set({ artifactsJson: JSON.stringify(artifacts) })
    .where(and(eq(jobSteps.jobId, jobId), eq(jobSteps.key, key)))
    .run();
}


/**
 * Скидає крок і всі наступні — для «перезапустити з цього місця».
 *
 * `redo` тут обов'язковий. `isDone` дивиться на диск і пропускає крок, чиї
 * артефакти на місці, — саме цим тримається відновлення після перезапуску
 * сервера. Але людина, яка натиснула «Переписати», просить зробити заново
 * попри те, що лежить на диску, і без цього прапорця кнопка мовчки нічого не
 * робила б: сценарій на місці, отже крок «уже готовий».
 */
export function resetFrom(jobId: string, key: StepKey) {
  const idx = STEP_KEYS.indexOf(key);
  if (idx < 0) return;
  db.update(jobSteps)
    .set({
      status: "pending",
      error: null,
      startedAt: null,
      finishedAt: null,
      workedMs: 0,
      interacted: 0,
      startedOk: 0,
      redo: 1,
    })
    .where(and(eq(jobSteps.jobId, jobId), gte(jobSteps.idx, idx)))
    .run();
}

/**
 * Закрити облік кроків, які лишились «у роботі» після падіння сервера.
 *
 * Час кроку накопичується при виході зі стану `running`, а вбитий процес нікуди
 * не виходить: рядок так і лежить у `running`, і наступний запуск просто
 * перезаписує `started_at`. Через це лічильник після перезапуску починався з
 * нуля, а година, яку крок уже відпрацював, зникала з обліку — і зі статистики
 * теж.
 *
 * Скільки він устиг, знаємо з останньої його події: кроки пишуть у стрічку
 * постійно, і остання позначка — це момент, коли він ще був живий. Час, поки
 * сервер лежав, у роботу не зараховується.
 *
 * `alive` — задачі, крок яких ЖИВИЙ, хоч рядок і в `running`. Так буває при
 * гарячому перезавантаженні: модуль перезапустився, а процес під кроком — ні.
 * Без цього списку кожна правка коду під час прогону дописувала кроку весь його
 * поточний час іще раз, і після трьох правок озвучка на сорок хвилин важила в
 * статистиці дві години.
 */
export function closeInterruptedSteps(alive: string[] = []) {
  const running = and(eq(jobSteps.status, "running"), isNotNull(jobSteps.startedAt));

  db.update(jobSteps)
    .set({
      workedMs: sql`${jobSteps.workedMs} + MAX(0, COALESCE(
        (SELECT MAX(${events.ts}) FROM ${events}
          WHERE ${events.jobId} = ${jobSteps.jobId} AND ${events.stepKey} = ${jobSteps.key}),
        (SELECT ${jobs.updatedAt} FROM ${jobs} WHERE ${jobs.id} = ${jobSteps.jobId}),
        ${jobSteps.startedAt}
      ) - ${jobSteps.startedAt})`,
    })
    .where(alive.length ? and(running, notInArray(jobSteps.jobId, alive)) : running)
    .run();
}

/** Прапорець одноразовий: наступний прохід уже має право пропускати готове. */
export function clearRedo(jobId: string, key: StepKey) {
  db.update(jobSteps)
    .set({ redo: 0 })
    .where(and(eq(jobSteps.jobId, jobId), eq(jobSteps.key, key)))
    .run();
}

// ── events ──────────────────────────────────────────────────────────────────

export function addEvent(
  jobId: string,
  stepKey: string | null,
  message: string,
  level: LogLevel = "info",
): JobEvent {
  const ts = now();
  const id = db
    .insert(events)
    .values({ jobId, stepKey, ts, level, message })
    .returning({ id: events.id })
    .get()!.id;

  return { id, job_id: jobId, step_key: stepKey, ts, level, message };
}

/**
 * Історія для щойно відкритої вкладки — саме ХВІСТ, а не початок.
 *
 * Обрізати з початку тут не можна: за один рендер набігає кілька тисяч подій, і
 * ліміт з голови показував би перші дві тисячі рядків, а живий потік ішов би
 * далі — стрічка назавжди застрягала б у минулому. Тому вибираємо з кінця й
 * повертаємо в хронологічному порядку.
 */
export function listEvents(jobId: string, afterId = 0, limit = 2000): JobEvent[] {
  return db
    .select()
    .from(events)
    .where(and(eq(events.jobId, jobId), gt(events.id, afterId)))
    .orderBy(desc(events.id))
    .limit(limit)
    .all()
    .reverse()
    .map(toEvent);
}
