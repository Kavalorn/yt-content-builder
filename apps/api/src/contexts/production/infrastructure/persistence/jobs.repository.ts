import { legacyDb } from "../../../../platform/database/connection";
import {
  config,
  defaultProfile,
  PROFILE_KEYS,
  STEP_KEYS,
  type Profile,
  type ProfileKey,
  type StepKey,
  type StepMode,
} from "../../../../platform/config";
import type { Reference } from "../../domain/refs";

/**
 * Уся довговічна пам'ять пайплайну. Ключове тут не схема, а те, навіщо вона:
 * прогін 20-хвилинного відео триває години, тож перезапуск сервера посеред
 * озвучки не має коштувати нічого. Стан кроку живе в базі, артефакти — на диску,
 * і крок сам вирішує, чи він уже зроблений.
 */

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
  /** Крок завершився, але його режим — з підтвердженням. */
  | "waiting"
  /** Крок не може працювати, поки людина щось не обере (наприклад, трек). */
  | "awaiting_input"
  | "done"
  | "failed"
  | "skipped";

export type MusicMode = "pick" | "random" | "generate";

/**
 * Звідки береться текст для озвучки.
 *
 * `write` — його пише модель за назвою, описом і джерелами. `manual` — текст
 * дала людина, і крок лише кладе його на диск та міряє довжину: ні виклику
 * Claude, ні опису з джерелами тут не потрібно.
 */
export type ScriptMode = "write" | "manual";

/**
 * Звідки береться мініатюра.
 *
 * `krea` — серію кадрів малює Krea 2 Turbo за промптом, який написала людина, і
 * вона ж обирає придатний. `manual` — картинку дає людина цілком: крок не
 * займає відеокарту й нічого не генерує, а лише чекає файл, вписує його в
 * 1280×720 і кладе поруч jpeg.
 *
 * Режим окремий від `auto`/`confirm` навмисно. Ті кажуть, КОЛИ спинитись, а
 * цей — ЧИ взагалі є що запускати: коли картинка вже намальована в редакторі,
 * п'ять хвилин відеокарти нема за що витрачати.
 */
export type ThumbMode = "krea" | "manual";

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
  scenesFixProfile?: { model: string; effort: string | null };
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
  /** Спільна сесія фази «сценарій»: ресёрч → текст → фактчек. */
  script_session_id: string | null;
  /** Спільна сесія фази «сцени»: план → каркас → акти → консолідація → лінт. */
  scenes_session_id: string | null;
  /** Перекриття моделей і рівнів міркування, задані в інтерфейсі. */
  profiles_json: string;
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
export const db = legacyDb;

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
 */
function backfillSteps() {
  db.transaction(() => {
    const insert = db.query(
      `INSERT OR IGNORE INTO job_steps (job_id, key, idx, mode, status)
       VALUES (?, ?, ?, ?, 'pending')`,
    );
    const jobs = db.query<{ id: string }, []>(`SELECT id FROM jobs`).all();
    for (const { id } of jobs) {
      STEP_KEYS.forEach((key, idx) => {
        insert.run(id, key, idx, config.defaultStepModes[key] ?? "auto");
      });
    }

    const setIdx = db.query(`UPDATE job_steps SET idx = ? WHERE key = ? AND idx != ?`);
    STEP_KEYS.forEach((key, idx) => setIdx.run(idx, key, idx));
  })();
}

backfillSteps();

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
}): Job {
  const ts = now();

  db.transaction(() => {
    db.query(
      `INSERT INTO jobs (id, title, description, target_sec, voice,
                         music_mode, music_track, music_pool_json, music_duration_sec,
                         refs_json, script_mode, script_text, thumb_mode, profiles_json,
                         created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      input.id,
      input.title,
      input.description,
      input.targetSec,
      input.voice,
      input.musicMode,
      input.musicTrack,
      JSON.stringify(input.musicPool ?? []),
      input.musicDurationSec,
      JSON.stringify(input.refs ?? []),
      input.scriptMode ?? "write",
      input.scriptText ?? "",
      input.thumbMode ?? "krea",
      JSON.stringify(input.profiles ?? {}),
      ts,
      ts,
    );

    const insertStep = db.query(
      `INSERT INTO job_steps (job_id, key, idx, mode) VALUES (?, ?, ?, ?)`,
    );
    STEP_KEYS.forEach((key, idx) => {
      insertStep.run(input.id, key, idx, input.modes[key] ?? "auto");
    });
  })();

  return getJob(input.id)!;
}

export function getJob(id: string): Job | null {
  return db.query<Job, [string]>(`SELECT * FROM jobs WHERE id = ?`).get(id);
}

export function listJobs(): Job[] {
  return db.query<Job, []>(`SELECT * FROM jobs ORDER BY created_at DESC`).all();
}

export function setJobStatus(id: string, status: JobStatus, error?: string | null) {
  db.query(`UPDATE jobs SET status = ?, error = ?, updated_at = ? WHERE id = ?`).run(
    status,
    error ?? null,
    now(),
    id,
  );
}

export function getState(id: string): JobState {
  const row = db.query<{ state_json: string }, [string]>(
    `SELECT state_json FROM jobs WHERE id = ?`,
  ).get(id);
  return row ? (JSON.parse(row.state_json) as JobState) : {};
}

/** Часткове злиття — кроки дописують свої поля, не знаючи про чужі. */
export function patchState(id: string, patch: JobState): JobState {
  const merged = { ...getState(id), ...patch };
  db.query(`UPDATE jobs SET state_json = ?, updated_at = ? WHERE id = ?`).run(
    JSON.stringify(merged),
    now(),
    id,
  );
  return merged;
}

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
    >
  >,
) {
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (keys.length === 0) return;
  const sets = keys.map((k) => `${k} = ?`).join(", ");
  db.query(`UPDATE jobs SET ${sets}, updated_at = ? WHERE id = ?`).run(
    ...keys.map((k) => patch[k] as string | number | null),
    now(),
    id,
  );
}

export function addCost(id: string, stepKey: StepKey, usd: number) {
  if (!usd) return;
  db.transaction(() => {
    db.query(`UPDATE jobs SET cost_usd = cost_usd + ?, updated_at = ? WHERE id = ?`)
      .run(usd, now(), id);
    db.query(`UPDATE job_steps SET cost_usd = cost_usd + ? WHERE job_id = ? AND key = ?`)
      .run(usd, id, stepKey);
  })();
}

/**
 * Замітка до задачі.
 *
 * `shots` — шляхи до картинок на диску, найдавніша перша. Порожній список
 * нормальний: замітка з самого тексту — найчастіший випадок.
 */
export type JobNote = { id: string; text: string; shots: string[]; created_at: number };

type NoteRow = { id: string; text: string; shots_json: string; created_at: number };

const noteOf = (row: NoteRow): JobNote => ({
  id: row.id,
  text: row.text,
  shots: JSON.parse(row.shots_json) as string[],
  created_at: row.created_at,
});

/** Замітки задачі, найновіша перша: писали останнє — читають першим. */
export function listNotes(jobId: string): JobNote[] {
  return db
    .query<NoteRow, [string]>(
      `SELECT id, text, shots_json, created_at FROM job_notes
       WHERE job_id = ? ORDER BY created_at DESC, rowid DESC`,
    )
    .all(jobId)
    .map(noteOf);
}

export function addNote(jobId: string, text: string, shots: string[]): JobNote {
  const note: JobNote = {
    id: crypto.randomUUID(),
    text,
    shots,
    created_at: Date.now(),
  };

  db.query(
    `INSERT INTO job_notes (id, job_id, text, shots_json, created_at) VALUES (?, ?, ?, ?, ?)`,
  ).run(note.id, jobId, note.text, JSON.stringify(note.shots), note.created_at);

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
    .query<NoteRow, [string, string]>(
      `SELECT id, text, shots_json, created_at FROM job_notes WHERE job_id = ? AND id = ?`,
    )
    .get(jobId, noteId);
  if (!row) return null;

  db.query(`DELETE FROM job_notes WHERE id = ?`).run(noteId);
  return noteOf(row);
}

export function deleteJob(id: string) {
  db.query(`DELETE FROM jobs WHERE id = ?`).run(id);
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
    .query<{ n: number }, [string, string]>(
      `SELECT COUNT(*) AS n FROM jobs WHERE id != ? AND music_track = ?`,
    )
    .get(jobId, trackPath);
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
    .query<{ music_track: string; total: number; active: number }, []>(
      `SELECT music_track,
              COUNT(*) AS total,
              SUM(status IN ('pending', 'running', 'waiting')) AS active
         FROM jobs
        WHERE music_track IS NOT NULL
        GROUP BY music_track`,
    )
    .all();

  return new Map(
    rows.map((r) => [r.music_track.toLowerCase(), { total: r.total, active: r.active }]),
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
  db.transaction(() => {
    db.query(`UPDATE jobs SET music_track = ?, updated_at = ? WHERE music_track = ?`).run(
      newPath,
      now(),
      oldPath,
    );

    // Шлях у стані й пулі лежить усередині JSON, де слеші вже екрановані, тож
    // шукати його через LIKE марно — задач тут десятки, дешевше перебрати.
    const rows = db
      .query<{ id: string; state_json: string; music_pool_json: string }, []>(
        `SELECT id, state_json, music_pool_json FROM jobs`,
      )
      .all();

    for (const row of rows) {
      const state = JSON.parse(row.state_json) as JobState;
      if (state.musicWav === oldPath) state.musicWav = newPath;

      let pool: string[] = [];
      try {
        const parsed = JSON.parse(row.music_pool_json || "[]");
        if (Array.isArray(parsed)) pool = parsed.map((p) => (p === oldPath ? newPath : p));
      } catch {
        pool = [];
      }

      db.query(`UPDATE jobs SET state_json = ?, music_pool_json = ? WHERE id = ?`).run(
        JSON.stringify(state),
        JSON.stringify(pool),
        row.id,
      );
    }
  })();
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

const DRAFT_ROW = `id, title, hint, created_at, updated_at`;

export function listDrafts(): DraftRow[] {
  return db.query<DraftRow, []>(`SELECT ${DRAFT_ROW} FROM drafts ORDER BY updated_at DESC`).all();
}

export function getDraft(id: string): Draft | null {
  return db.query<Draft, [string]>(`SELECT * FROM drafts WHERE id = ?`).get(id);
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

  db.query(
    `INSERT INTO drafts (id, title, hint, body_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title,
       hint = excluded.hint,
       body_json = excluded.body_json,
       updated_at = excluded.updated_at`,
  ).run(id, input.title, input.hint, JSON.stringify(input.body), ts, ts);

  return getDraft(id)!;
}

/** `false` — чернетки вже не було: її прибрали в іншій вкладці. */
export function deleteDraft(id: string): boolean {
  return db.query(`DELETE FROM drafts WHERE id = ?`).run(id).changes > 0;
}


// ── профілі викликів ────────────────────────────────────────────────────────

export type ProfileOverrides = Partial<Record<ProfileKey, Partial<Profile>>>;

function readOverrides(jobId: string): ProfileOverrides {
  const row = db
    .query<{ profiles_json: string }, [string]>(
      `SELECT profiles_json FROM jobs WHERE id = ?`,
    )
    .get(jobId);
  if (!row) return {};
  try {
    return JSON.parse(row.profiles_json) as ProfileOverrides;
  } catch {
    return {};
  }
}

/**
 * Яка модель і який рівень міркування піде на цей виклик.
 *
 * Конфіг задає основу, задача її перекриває. Порядок саме такий, а не навпаки:
 * конфіг — це «як зазвичай», а перекриття в базі — свідоме рішення людини для
 * конкретного відео, і воно має перемагати.
 */
export function resolveProfile(jobId: string, key: ProfileKey): Profile {
  const base = defaultProfile(key);
  const over = readOverrides(jobId)[key];
  if (!over) return base;
  return {
    model: over.model ?? base.model,
    effort: over.effort === undefined ? base.effort : over.effort,
  };
}

/** Усі профілі задачі — для інтерфейсу, з уже застосованими перекриттями. */
export function listProfiles(jobId: string): Record<string, Profile & { overridden: boolean }> {
  const over = readOverrides(jobId);
  const out: Record<string, Profile & { overridden: boolean }> = {};
  for (const key of PROFILE_KEYS) {
    out[key] = { ...resolveProfile(jobId, key), overridden: over[key] !== undefined };
  }
  return out;
}

/** Профілі з конфігу, без прив'язки до задачі — для форми створення. */
export function defaultProfiles(): Record<string, Profile & { overridden: boolean }> {
  const out: Record<string, Profile & { overridden: boolean }> = {};
  for (const key of PROFILE_KEYS) out[key] = { ...defaultProfile(key), overridden: false };
  return out;
}

export function setProfile(jobId: string, key: ProfileKey, patch: Partial<Profile>) {
  const over = readOverrides(jobId);
  over[key] = { ...over[key], ...patch };
  db.query(`UPDATE jobs SET profiles_json = ?, updated_at = ? WHERE id = ?`)
    .run(JSON.stringify(over), now(), jobId);
}

/** Скинути перекриття до того, що в конфігу. */
export function clearProfile(jobId: string, key: ProfileKey) {
  const over = readOverrides(jobId);
  delete over[key];
  db.query(`UPDATE jobs SET profiles_json = ?, updated_at = ? WHERE id = ?`)
    .run(JSON.stringify(over), now(), jobId);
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
  db.query(`UPDATE jobs SET ${SESSION_COLUMN[phase]} = ?, updated_at = ? WHERE id = ?`)
    .run(id, now(), jobId);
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
    .query<{ n: number }, [string, string]>(
      `SELECT COUNT(*) AS n FROM jobs
        WHERE script_session_id = ? OR scenes_session_id = ?`,
    )
    .get(sessionId, sessionId);

  return (row?.n ?? 0) > 0;
}

// ── steps ───────────────────────────────────────────────────────────────────

export function listSteps(jobId: string): JobStep[] {
  return db
    .query<JobStep, [string]>(`SELECT * FROM job_steps WHERE job_id = ? ORDER BY idx`)
    .all(jobId);
}

export function getStep(jobId: string, key: StepKey): JobStep | null {
  return db
    .query<JobStep, [string, string]>(
      `SELECT * FROM job_steps WHERE job_id = ? AND key = ?`,
    )
    .get(jobId, key);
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
  db.query(
    `UPDATE job_steps
        SET worked_ms = worked_ms + (? - started_at)
      WHERE job_id = ? AND key = ?
        AND status = 'running' AND ? != 'running' AND started_at IS NOT NULL`,
  ).run(ts, jobId, key, status);

  db.query(
    `UPDATE job_steps
        SET status = ?,
            error = ?,
            started_at = COALESCE(?, started_at),
            finished_at = ?
      WHERE job_id = ? AND key = ?`,
  ).run(status, error ?? null, started, finished, jobId, key);

  db.query(`UPDATE jobs SET updated_at = ? WHERE id = ?`).run(ts, jobId);
}

export function setStepMode(jobId: string, key: StepKey, mode: StepMode) {
  db.query(`UPDATE job_steps SET mode = ? WHERE job_id = ? AND key = ?`)
    .run(mode, jobId, key);
}

export function setStepInteracted(jobId: string, key: StepKey, value = true) {
  db.query(`UPDATE job_steps SET interacted = ? WHERE job_id = ? AND key = ?`)
    .run(value ? 1 : 0, jobId, key);
}

/** Дозвіл на запуск дорогого кроку. Одноразовий: `resetFrom` його знімає. */
export function setStepStarted(jobId: string, key: StepKey, value = true) {
  db.query(`UPDATE job_steps SET started_ok = ? WHERE job_id = ? AND key = ?`)
    .run(value ? 1 : 0, jobId, key);
}

export function setStepArtifacts(jobId: string, key: StepKey, artifacts: unknown) {
  db.query(`UPDATE job_steps SET artifacts_json = ? WHERE job_id = ? AND key = ?`)
    .run(JSON.stringify(artifacts), jobId, key);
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
  db.query(
    `UPDATE job_steps
        SET status = 'pending', error = NULL, started_at = NULL, finished_at = NULL,
            worked_ms = 0, interacted = 0, started_ok = 0, redo = 1
      WHERE job_id = ? AND idx >= ?`,
  ).run(jobId, idx);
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
  const holes = alive.map(() => "?").join(", ");

  db.query(
    `UPDATE job_steps
        SET worked_ms = worked_ms + MAX(0, COALESCE(
              (SELECT MAX(e.ts) FROM events e
                WHERE e.job_id = job_steps.job_id AND e.step_key = job_steps.key),
              (SELECT j.updated_at FROM jobs j WHERE j.id = job_steps.job_id),
              started_at
            ) - started_at)
      WHERE status = 'running' AND started_at IS NOT NULL
        ${alive.length ? `AND job_id NOT IN (${holes})` : ""}`,
  ).run(...alive);
}

/** Прапорець одноразовий: наступний прохід уже має право пропускати готове. */
export function clearRedo(jobId: string, key: StepKey) {
  db.query(`UPDATE job_steps SET redo = 0 WHERE job_id = ? AND key = ?`).run(jobId, key);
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
    .query<{ id: number }, [string, string | null, number, string, string]>(
      `INSERT INTO events (job_id, step_key, ts, level, message)
       VALUES (?, ?, ?, ?, ?) RETURNING id`,
    )
    .get(jobId, stepKey, ts, level, message)!.id;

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
    .query<JobEvent, [string, number, number]>(
      `SELECT * FROM (
         SELECT * FROM events WHERE job_id = ? AND id > ? ORDER BY id DESC LIMIT ?
       ) ORDER BY id`,
    )
    .all(jobId, afterId, limit);
}
