import path from "node:path";
import { mkdir, readdir, unlink } from "node:fs/promises";
import index from "./ui/index.html";
import { deleteTrack, listTracks, markFitting, renameTrack } from "./catalog/music";
import { benchStatus, cancelGeneration, startGeneration, startLonger } from "./catalog/bench";
import {
  cancelThumbTest,
  startThumbTest,
  thumbBenchSnapshot,
  thumbBenchStatus,
} from "./catalog/thumb-bench";
import { listThumbRefs, removeThumbRef, saveThumbRef } from "./catalog/thumb-refs";
import {
  assertProjects,
  config,
  EFFORT_LEVELS,
  musicProject,
  videoApp,
  PROFILE_KEYS,
  PROFILE_TITLES,
  type ProfileKey,
  GATED_STEPS,
  STEP_KEYS,
  STEP_TITLES,
  thumbRefsDir,
  ttsProject,
  type StepKey,
  type StepMode,
} from "./config";
import { servicesStatus } from "./runners/service";
import {
  addCost,
  addNote,
  clearProfile,
  createJob,
  defaultProfiles,
  deleteDraft,
  deleteJob,
  deleteNote,
  getDraft,
  getJob,
  getState,
  getStep,
  patchState,
  isKnownSession,
  listCalls,
  listDrafts,
  listEvents,
  listJobs,
  listNotes,
  listProfiles,
  listSteps,
  musicPool,
  patchJob,
  resetFrom,
  retargetTrack,
  saveDraft,
  setMusicPool,
  trackUsage,
  setStepArtifacts,
  setStepInteracted,
  setStepStarted,
  setProfile,
  setStepMode,
  setStepStatus,
  type Job,
  type JobNote,
  type JobState,
  type MusicMode,
  type ProfileOverrides,
  type ScriptMode,
  type ThumbMode,
} from "./db";
import { publish, publishStateChange, subscribe } from "./events";
import { preview, previewWidth } from "./previews";
import { parseRefs, refsOf } from "./refs";
import { MODELS, PRICED_AT } from "./models";
import { autoResume, clearLimit, setAutoResume, waiting, watchLimits } from "./limits";
import { setTalk, talkOn } from "./talk";
import {
  cancel,
  currentJob,
  enqueue,
  inFlight,
  isRunning,
  queued,
  resumeInterrupted,
  slotOf,
  stopStep,
} from "./queue";
import { STOPPED_BY_HAND } from "./pipeline/run";
import { ensureSlug } from "./pipeline/naming";
import { installCustomThumb, promotePick, thumbPaths } from "./pipeline/thumb";
import {
  cardOf,
  cardPatch,
  cardProblems,
  sanitizeCard,
  sourcesOf,
  suggestCard,
} from "./pipeline/publish";
import {
  authUrl,
  completeAuth,
  disconnect as disconnectYouTube,
  refreshChannel,
  rescheduleVideo,
  youtubeStatus,
} from "./youtube";
import { quotaState } from "./quota";
import { syncPublishedQuietly } from "./publish-sync";
import {
  board,
  closeInterruptedSweeps,
  discover,
  follow,
  hide,
  ideasEnabled,
  niche,
  suggest,
  suggestIdeas,
  sweep,
  toggle,
  unfollow,
  watchTrends,
  type BoardFilters,
  type SortKey,
} from "./trends";
import {
  addFeed,
  closeInterruptedNewsSweeps,
  dropSource,
  hideStory,
  newsBoard,
  seedSources,
  sweepNews,
  toggleSource,
  watchNews,
  type StorySort,
} from "./news";
import { getLive } from "./live";
import { estimate, estimateJob } from "./stats";
import { planPurge, purgeJob } from "./purge";
import { locateSession, readSession } from "./sessions";
import { startStudio, stopStudio, studioStatus, studioUrl } from "./studio";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status });

const bad = (message: string, status = 400) => json({ error: message }, status);

/**
 * Сторінка, якою закінчується згода Google.
 *
 * Єдиний HTML, який сервер малює сам. Вкладку відкривала людина, і закривати її
 * теж має вона — але лише тоді, коли встигла прочитати, чим усе скінчилось,
 * тому автозакриття лише на вдалому підключенні.
 */
function authPage(message: string, ok: boolean): Response {
  const body = `<!doctype html>
<html lang="uk"><head><meta charset="utf-8"><title>${ok ? "Канал підключено" : "Не вийшло"}</title>
<style>
  body { margin:0; height:100vh; display:grid; place-items:center; background:#1a1e23; color:#fff;
         font:15px/1.6 ui-sans-serif, system-ui, "Segoe UI", sans-serif; }
  .box { max-width:520px; padding:28px 32px; border:1px solid #38424c; border-radius:10px;
         background:#2a323a; text-align:center; }
  b { color:${ok ? "#15f2d6" : "#ff5c5c"}; display:block; margin-bottom:8px; font-size:18px; }
  span { color:#a0aab2; font-size:13px; }
</style></head>
<body><div class="box"><b>${ok ? "Готово" : "Не вийшло"}</b>${message}<br><span>${
    ok ? "Вкладка закриється сама." : "Закрийте вкладку й спробуйте ще раз."
  }</span></div>
${ok ? "<script>setTimeout(() => window.close(), 2500)</script>" : ""}
</body></html>`;

  return new Response(body, {
    status: ok ? 200 : 400,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

/** Читати з диска дозволено лише всередині проєктів, якими керує оркестратор. */
/** Що приймається як своя мініатюра. */
const IMAGE_EXTS = [".png", ".jpg", ".jpeg", ".webp"];

/** Скільки картинок має сенс в одній замітці. Більше — це вже галерея. */
const NOTE_SHOTS_MAX = 6;

/*
 * Теки, з яких `/api/file` погоджується щось віддати.
 *
 * Три керовані проєкти — і тека еталонів мініатюр. Вона лежить у самому
 * оркестраторі, а не в чужому проєкті, тож без окремого рядка сторінка не
 * показала б жодної з картинок, які сама ж туди й поклала.
 */
const READABLE_ROOTS = [videoApp.root, ttsProject.root, musicProject.root, thumbRefsDir].map((p) =>
  path.resolve(p).toLowerCase(),
);

function isReadable(file: string): boolean {
  const resolved = path.resolve(file).toLowerCase();
  return READABLE_ROOTS.some(
    (root) => resolved === root || resolved.startsWith(root + path.sep),
  );
}

/**
 * Перекриття моделей із запиту.
 *
 * Повертає або готовий обʼєкт, або текст помилки. Перевірка одна на два входи —
 * форму створення й панель у картці задачі: інакше у формі можна було б завести
 * рівень міркування, який `claude --effort` не приймає, і дізнатись про це через
 * годину, коли до цього виклику дійде черга.
 */
function sanitizeProfiles(
  raw: unknown,
): { ok: true; value: ProfileOverrides } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, value: {} };
  if (typeof raw !== "object") return { ok: false, error: "профілі мають бути обʼєктом" };

  const out: ProfileOverrides = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!PROFILE_KEYS.includes(key as ProfileKey)) {
      return { ok: false, error: `невідомий вид виклику: ${key}` };
    }
    if (!value || typeof value !== "object") continue;

    const { model, effort } = value as { model?: unknown; effort?: unknown };
    const patch: { model?: string; effort?: string | null } = {};

    if (typeof model === "string" && model.trim()) patch.model = model.trim();
    if (effort !== undefined) {
      if (effort === null || effort === "") patch.effort = null;
      else if (typeof effort === "string" && EFFORT_LEVELS.includes(effort as never)) {
        patch.effort = effort;
      } else {
        return {
          ok: false,
          error: `рівень міркування має бути одним із: ${EFFORT_LEVELS.join(", ")}`,
        };
      }
    }

    if (Object.keys(patch).length) out[key as ProfileKey] = patch;
  }

  return { ok: true, value: out };
}

/** Лишає з переданих шляхів ті, що є в каталозі підкладок. */
async function knownTracks(paths: unknown): Promise<string[]> {
  if (!Array.isArray(paths) || paths.length === 0) return [];
  const catalog = new Map((await listTracks()).map((t) => [t.path.toLowerCase(), t.path]));
  const picked = paths
    .filter((p): p is string => typeof p === "string")
    .map((p) => catalog.get(p.toLowerCase()))
    .filter((p): p is string => Boolean(p));
  return [...new Set(picked)];
}

function jobPayload(id: string) {
  const job = getJob(id);
  if (!job) return null;

  const steps = listSteps(id);
  const state = getState(id);
  // Пройдене не входить у «лишилось» — саме ця різниця й цікавить того, хто
  // дивиться на картку посеред прогону.
  const done = new Set(steps.filter((s) => s.status === "done" || s.status === "skipped").map((s) => s.key));

  // Ручний сценарій із картки не віддається: у двадцятихвилинного відео це
  // десятки кілобайт у кожній відповіді, а на екрані все одно показується файл
  // із диска — його могли вже й виправити.
  const { script_text: _text, ...card } = job;

  return {
    job: { ...card, state, refs: refsOf(job.refs_json) },
    steps: steps.map((s) => {
      const artifacts = JSON.parse(s.artifacts_json) as Record<string, unknown>;
      return {
        ...s,
        artifacts: s.key === "publish" ? publishPreview(job, state, artifacts) : artifacts,
      };
    }),
    estimate: estimateJob(job, state, done),
    /**
     * Замітки до відео — те, що написала людина, а не конвеєр.
     *
     * Їдуть разом із карткою, а не окремим запитом: їх одиниці, вони маленькі,
     * і панель має малювати їх тим самим оновленням, що й решту задачі.
     */
    notes: listNotes(id),
    /** Смуга й місце в ній; `null` — задача не стоїть у жодній черзі. */
    queue: slotOf(id),
  };
}

/**
 * Картка публікації до того, як крок до неї дійшов.
 *
 * Панель публікації відкрита наперед — назву, опис, теги й годину виходу
 * заповнюють задовго до готового відео. Але артефакти пише сам крок, і до
 * першого його запуску їх немає взагалі: панелі не було б що показати.
 *
 * Тому картка тут не зберігається, а складається — з того самого `cardOf`, за
 * яким її збере й крок. Другої правди про те, що поїде на канал, не з'являється:
 * щойно людина натисне «Зберегти», сам маршрут покладе те саме в артефакти.
 *
 * `chaptersReady` — чи є вже таймкоди. Опис із розділами пишеться по секціях
 * начитки, а вони з'являються разом із `timeline.csv` після озвучки; доти
 * кликати модель нема з чим, і кнопки це знають.
 */
function publishPreview(
  job: Job,
  state: JobState,
  artifacts: Record<string, unknown>,
): Record<string, unknown> {
  const chaptersReady = Boolean(state.timelineCsv || state.acts?.length);

  if (artifacts.card) return { ...artifacts, chaptersReady };

  const card = cardOf(job, state);
  return {
    ...artifacts,
    card,
    titleIdeas: state.publishTitleIdeas ?? [],
    problems: cardProblems(card),
    chaptersReady,
  };
}

/** Скільки тексту чернетки лишається в підписі. Далі це вже не підпис, а цитата. */
const DRAFT_HINT_LIMIT = 160;

/**
 * Чим підписати чернетку в списку.
 *
 * Єдине місце, де сервер зазирає всередину форми, — і воно існує через те, що
 * чернетку починають із різного. Назва є не завжди: буває, що першим приносять
 * готовий текст озвучки, а назву придумують під кінець. Список із самих дат
 * змусив би відкривати чернетки по черзі, щоб згадати, котра з них про що, —
 * тобто робити руками те, за чим сюди й приходять.
 *
 * Читається захищено: у тілі рівно те, що надіслала форма, і покладатись на її
 * поля тут не можна.
 */
function draftLabels(body: Record<string, unknown>) {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

  return {
    title: text(body.title).slice(0, 200),
    // Порядок — від найзмістовнішого: якщо є текст озвучки, він і скаже про
    // відео більше за опис задуму.
    hint: (text(body.scriptText) || text(body.description) || text(body.refs))
      .replace(/\s+/g, " ")
      .slice(0, DRAFT_HINT_LIMIT),
  };
}

/**
 * Рядок списку задач.
 *
 * Список задач — головний екран, і питання до нього не «в якому статусі
 * задача», а «що це за відео і чи воно вже на каналі». Ні на одне з них назва
 * не відповідає: мініатюра лежить у стані, факт вивантаження — теж, а те, коли
 * відео стане публічним, знає лише `publishAt`.
 *
 * Прогноз рахується тільки для живих задач: у завершеної «лишилось» — нуль за
 * визначенням, а кожен виклик обходить усі минулі прогони.
 */
function jobSummary(job: Job) {
  const state = JSON.parse(job.state_json) as JobState;
  const steps = listSteps(job.id);
  const done = new Set(
    steps.filter((s) => s.status === "done" || s.status === "skipped").map((s) => s.key),
  );
  const live = job.status === "pending" || job.status === "running" || job.status === "waiting";

  return {
    id: job.id,
    title: job.title,
    status: job.status,
    target_sec: job.target_sec,
    cost_usd: job.cost_usd,
    created_at: job.created_at,
    error: job.error,
    /** Фактична довжина відео. З'являється після озвучки, до неї — ціль. */
    durationSec: state.voiceSec ?? null,
    /** Готова мініатюра, а поки її немає — обраний кандидат. */
    thumb:
      state.thumbJpg ??
      state.thumbPath ??
      state.thumbCandidates?.[state.thumbPick ?? 0] ??
      null,
    /*
     * Ключ кешу для картинки: шлях до мініатюри сталий, а файл за ним
     * перемальовується. Поки крок не завершився, годиться будь-яка правка
     * задачі — кандидати саме зараз і змінюються; після завершення ключ
     * застигає, і браузер більше не перезавантажує ту саму картинку.
     */
    thumbAt: steps.find((s) => s.key === "thumb")?.finished_at ?? job.updated_at,
    leftSec: live ? estimateJob(job, state, done).leftSec : null,
    publish: {
      videoId: state.publishVideoId ?? null,
      url: state.publishUrl ?? null,
      /** Приватність, з якою відео насправді лягло на канал. */
      privacy: state.publishStatus ?? null,
      publishedAt: state.publishedAt ?? null,
      /** ISO-час відкладеної публікації — коли відео саме стане публічним. */
      scheduledAt: state.publishAt ?? null,
      thumbOk: state.publishThumbOk ?? false,
    },
    /*
     * Текст зриву їде в список навмисно, хоч сам список його й не малює
     * рядком. Картка показує слово «помилка», і питання «яка саме» виникає
     * рівно там — а відповідь на нього коштувала відкриття задачі. Поле
     * заповнене тільки в кроці, що впав: у решти воно `null` і нічого не важить.
     */
    steps: steps.map((s) => ({ key: s.key, status: s.status, mode: s.mode, error: s.error })),
    /*
     * Місце в черзі. Статус `pending` сам по собі каже лише «колись піде», і на
     * трьох відео поспіль це однаково нічого не пояснює: смуг три, і «у черзі»
     * в кожній означає різне очікування.
     */
    queue: slotOf(job.id),
  };
}

/**
 * Що конвеєр робить із однією задачею просто зараз.
 *
 * Слот один на весь сервер, тож стан машини — це кілька чисел, а не список
 * карток: який крок працює, скільки вже йде і скільки зазвичай ішов. Заради
 * цього не варто тягнути мініатюри й публікації всіх задач, тому знімок
 * окремий від `jobSummary` і вужчий за нього.
 *
 * Час рахує вкладка, а не сервер: назовні їде МІТКА початку, а не тривалість.
 * Інакше лічильник смикався б на кожній відповіді замість того, щоб тікати
 * рівно між ними.
 */
function pulseJob(job: Job, now: number) {
  const state = JSON.parse(job.state_json) as JobState;
  const steps = listSteps(job.id);
  const done = new Set(
    steps.filter((s) => s.status === "done" || s.status === "skipped").map((s) => s.key),
  );
  const est = estimateJob(job, state, done);

  /*
   * Чим задача зайнята: робота важливіша за паузу на людині, а обидві — за
   * крок, що впав. Той самий порядок, що й у картці списку.
   *
   * Останнім — перший ще не зроблений крок: у задачі, яка тільки стоїть у
   * черзі, не працює ніщо, і без нього рядок черги казав би саме «ніщо». А
   * питання до неї одне — з чого вона почне й наскільки це довго.
   */
  const busy =
    steps.find((s) => s.status === "running") ??
    steps.find((s) => s.status === "waiting" || s.status === "awaiting_input") ??
    steps.find((s) => s.status === "failed") ??
    steps.find((s) => s.status === "pending") ??
    null;

  const stat = busy ? est.steps.find((s) => s.key === busy.key) : undefined;

  /*
   * Скільки крок працює на мить відповіді.
   *
   * `worked_ms` — це минулі заходи (перезапуск сервера, повтор після зриву), а
   * поточний захід рахується від мітки. Вкладка складе те саме сама й піде
   * далі своїм годинником; тут складене число потрібне для «лишилось».
   */
  const ranMs =
    busy === null
      ? 0
      : busy.worked_ms +
        (busy.status === "running" && busy.started_at ? now - busy.started_at : 0);

  /*
   * «Лишилось» — без уже відпрацьованого.
   *
   * Прогноз рахує кроки цілком, і на другій годині рендеру він показував би ту
   * саму цифру, що й на першій секунді. Нижче нуля не опускаємо: крок, який
   * переріс медіану, — це «ось-ось», а не «мало б скінчитись годину тому».
   */
  const leftSec =
    est.leftSec === null ? null : Math.max(0, Math.round(est.leftSec - ranMs / 1000));

  return {
    id: job.id,
    title: job.title,
    status: job.status,
    queue: slotOf(job.id),
    step: busy
      ? {
          key: busy.key,
          status: busy.status,
          /** Мітка поточного заходу; `null` — крок стоїть, і рахувати нічого. */
          startedAt: busy.status === "running" ? busy.started_at : null,
          workedMs: busy.worked_ms,
          ranMs,
          expectedSec: stat?.estimateSec ?? null,
          runs: stat?.runs ?? 0,
        }
      : null,
    leftSec,
    /** Крок стоїть на людині — сам конвеєр із цього місця не рушить. */
    needsYou: busy ? busy.status === "waiting" || busy.status === "awaiting_input" : false,
  };
}

/**
 * Уся черга одним знімком: хто працює, хто за ним і коли це скінчиться.
 *
 * Час старту кожної наступної задачі — сума залишків усіх, хто попереду: слот
 * один, паралельно не йде нічого, тож черга справді додається. Це головна
 * різниця з карткою задачі: там «лишилось» — про саму задачу, і на четвертому
 * відео в черзі воно обіцяло б сорок хвилин замість пів дня.
 *
 * Задачі, що спинились на людині, у суму не входять: вони не рухаються самі й
 * тримають не слот, а увагу. Але й мовчати про них не можна — з ними «вільно»
 * в шапці означало б, що робити нічого, хоч робота і є.
 */
function pulse() {
  const now = Date.now();
  const jobs = new Map(listJobs().map((job) => [job.id, job]));

  // Скільки роботи стоїть перед тією задачею, яку зараз рахуємо.
  let ahead = 0;
  const stack = (view: ReturnType<typeof pulseJob>) => {
    const startsInSec = ahead;
    ahead += view.leftSec ?? 0;
    return {
      ...view,
      /** Скільки задачі ще стояти, поки дійде черга. */
      startsInSec,
      /** Коли вона має закінчитись; `null` — рахувати нема з чого. */
      etaAt: view.leftSec === null ? null : now + ahead * 1000,
    };
  };

  const runningId = currentJob();
  const runningJob = runningId ? jobs.get(runningId) : undefined;
  const running = runningJob ? stack(pulseJob(runningJob, now)) : null;

  const queue = queued()
    .map((id) => jobs.get(id))
    .filter((job): job is Job => job !== undefined)
    .map((job) => stack(pulseJob(job, now)));

  const inQueue = new Set([runningId, ...queue.map((v) => v.id)]);
  const blocked = [...jobs.values()]
    .filter((job) => job.status === "waiting" && !inQueue.has(job.id))
    .map((job) => ({ ...pulseJob(job, now), startsInSec: null, etaAt: null }));

  const idle = running === null && queue.length === 0;

  return {
    now,
    running,
    queue,
    blocked,
    totalLeftSec: idle ? null : ahead,
    etaAt: idle ? null : now + ahead * 1000,
  };
}

/** Наскрізні налаштування — однакові й на читання, і у відповідь на правку. */
const settings = () => ({
  autoResumeOnLimit: autoResume(),
  logTalk: talkOn(),
  limited: waiting(),
});

const server = Bun.serve({
  port: config.port,
  idleTimeout: 0,

  routes: {
    /*
     * Одна сторінка на всі адреси.
     *
     * Екран тепер живе в адресі (`/jobs/<id>`, `/calendar`), а маршрути
     * розбирає браузер. Але відкривають ці адреси й напряму — посиланням із
     * сусідньої вкладки або перезавантаженням, — і тоді за них питають сервер.
     * Тому будь-який шлях, крім API, віддає ту саму сторінку: далі вона сама
     * розбереться, що показати.
     *
     * Явні маршрути точніші за зірочку, тож `/api/...` сюди не потрапляє; а
     * `/api/*` стоїть окремо, щоб помилка в адресі ендпоінта поверталась
     * помилкою, а не сторінкою застосунку, яку ніхто не збирався читати.
     */
    "/": index,
    "/*": index,
    "/api/*": () => bad("невідомий ендпоінт", 404),

    "/api/health": async () =>
      json({
        ok: true,
        problems: assertProjects(),
        running: currentJob(),
        queued: queued(),
        // Python-сервіси моделей: живі чи ні, чи тримають модель, чим зайняті.
        services: await servicesStatus(),
      }),

    /**
     * Пульс черги: один рядок про весь сервер.
     *
     * Питається часто — раз на дві секунди й з фонової вкладки теж, бо годує
     * заголовок вкладки, — тому не віддає нічого, крім часу: ні мініатюр, ні
     * станів публікації, ні тексту помилок. Здоров'я лишається окремо: воно
     * про те, чи сервер узагалі при собі, а це — про те, чи можна відійти.
     */
    "/api/pulse": () => json(pulse()),

    /**
     * Усе, з чим форма створення відкривається, коли задачі ще нема: моделі,
     * рівні міркування, режими кроків і голос. Один ендпоінт замість
     * дублювання цих значень в інтерфейсі — інакше зміна `config.json`
     * розходилась би з формою мовчки.
     */
    "/api/defaults": () =>
      json({
        profiles: defaultProfiles(),
        titles: PROFILE_TITLES,
        efforts: EFFORT_LEVELS,
        models: MODELS,
        pricedAt: PRICED_AT,
        stepModes: config.defaultStepModes,
        voice: config.tts.voice,
      }),

    /**
     * Наскрізні налаштування — те, що правиться з інтерфейсу, а не в конфігу.
     *
     * Разом зі значенням віддаємо список задач, які саме зараз стоять через
     * ліміт: галочка без цього списку — обіцянка, яку нічим перевірити.
     */
    "/api/settings": {
      GET: () => json(settings()),

      PATCH: async (req) => {
        const body = (await req.json()) as {
          autoResumeOnLimit?: unknown;
          logTalk?: unknown;
        };
        if (typeof body.autoResumeOnLimit === "boolean") {
          setAutoResume(body.autoResumeOnLimit);
        }
        if (typeof body.logTalk === "boolean") setTalk(body.logTalk);
        return json(settings());
      },
    },

    /**
     * Скільки це триватиме — за власними минулими прогонами.
     *
     * Форма створення питає до появи задачі, тож довжина й режим музики
     * приходять параметрами. Без них ендпоінт віддає ту саму таблицю для
     * хвилинного відео — тобто просто швидкість кроків.
     */
    "/api/stats": (req) => {
      const params = new URL(req.url).searchParams;
      const targetSec = Number(params.get("targetSec") ?? 60);
      const musicMode = (params.get("musicMode") ?? "pick") as MusicMode;

      return json(
        estimate({
          videoSec: Number.isFinite(targetSec) && targetSec > 0 ? targetSec : 60,
          musicMode,
        }),
      );
    },

    "/api/voices": async () => {
      try {
        const names = await readdir(ttsProject.voices, { withFileTypes: true });
        return json(names.filter((e) => e.isDirectory()).map((e) => e.name));
      } catch {
        return json([]);
      }
    },

    /**
     * Каталог підкладок. До кожного треку додається, скільки задач на нього
     * посилаються: без цього видалення виглядало б безневинним рядком у списку.
     */
    "/api/tracks": {
      GET: async (req) => {
        const needed = Number(new URL(req.url).searchParams.get("needed") ?? 0);
        const usage = trackUsage();
        const tracks = (needed > 0 ? markFitting(await listTracks(), needed) : await listTracks()).map(
          (t) => {
            const used = usage.get(t.path.toLowerCase());
            return { ...t, usedBy: used?.total ?? 0, activeUse: used?.active ?? 0 };
          },
        );
        return json(tracks);
      },

      PATCH: async (req) => {
        const body = (await req.json()) as { path?: string; name?: string };
        if (!body.path || !body.name) return bad("потрібні шлях і нове ім'я");

        const used = trackUsage().get(body.path.toLowerCase());
        if (used?.active) return bad("трек зайнятий задачею, що в роботі");

        try {
          const to = await renameTrack(body.path, body.name);
          retargetTrack(body.path, to);
          setMusicPool(musicPool().map((p) => (p === body.path ? to : p)));
          return json({ ok: true, path: to });
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },

      DELETE: async (req) => {
        const target = new URL(req.url).searchParams.get("path");
        if (!target) return bad("потрібен шлях треку");

        const used = trackUsage().get(target.toLowerCase());
        if (used?.active) return bad("трек зайнятий задачею, що в роботі");

        try {
          await deleteTrack(target);
          setMusicPool(musicPool().filter((p) => p !== target));
          return json({ ok: true, usedBy: used?.total ?? 0 });
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    /**
     * Пісочниця мініатюр: та сама генерація, що в кроці 7, але без задачі.
     *
     * Розмір тут приходить у запиті, а не береться з конфігу, — це і є головна
     * різниця з кроком. У задачі мініатюра завжди 1280×720, бо інших YouTube не
     * приймає; сюди ж ходять і за тим, щоб глянути, як сцена лягає в інше
     * співвідношення сторін.
     *
     * POST не чекає картинок: він лише ставить прогін у спільну з задачами
     * чергу й одразу віддає стан. Відповідь на «коли ж воно» дає GET — там і
     * місце в черзі, і кадри, які вже готові.
     */
    "/api/thumbs/bench": {
      GET: async () => json(await thumbBenchSnapshot()),

      POST: async (req) => {
        const body = (await req.json()) as {
          prompt?: string;
          count?: number;
          width?: number;
          height?: number;
        };
        try {
          return json(startThumbTest(body));
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },

      DELETE: () => {
        cancelThumbTest();
        return json(thumbBenchStatus());
      },
    },

    /**
     * Еталони стилю мініатюр: список і завантаження.
     *
     * Тека маленька й керується руками, тож і маршрут простий — без бази, без
     * ідентифікаторів, просто файли. Ім'я файлу тут значуще: у промпт іде лише
     * перша четвірка за абеткою, тому завантаження зберігає назву, яку дали, а
     * не вигадує свою.
     */
    "/api/thumbs/refs": {
      GET: async () => json(await listThumbRefs()),

      POST: async (req) => {
        const form = await req.formData().catch(() => null);
        const file = form?.get("file");
        if (!(file instanceof File)) return bad("потрібен файл у полі file");

        const ext = path.extname(file.name).toLowerCase();
        if (!IMAGE_EXTS.includes(ext)) return bad(`еталон має бути ${IMAGE_EXTS.join(", ")}`);
        if (file.size > 25_000_000) return bad("файл більший за 25 МБ");

        try {
          await saveThumbRef(file);
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
        return json(await listThumbRefs());
      },
    },

    "/api/thumbs/refs/:name": {
      DELETE: async (req) => {
        if (!(await removeThumbRef(req.params.name))) return bad("немає такого еталона", 404);
        return json(await listThumbRefs());
      },
    },

    /** Підкладки, відібрані для автовибору — одна на все господарство. */
    "/api/tracks/pool": {
      GET: () => json(musicPool()),
      PUT: async (req) => {
        const body = (await req.json()) as { tracks?: unknown };
        const pool = await knownTracks(body.tracks);
        setMusicPool(pool);
        return json(pool);
      },
    },

    /**
     * Верстак треків: старт, стан, зупинка.
     *
     * `longerThan` перемикає прогін на довшу версію названого треку: рецепт
     * (опис, темп, тональність, зерно) береться з нього, а далі це така сама
     * генерація. Верстак і стрічка спільні, тож і маршрут спільний: на
     * відеокарті все одно рівно одне місце, і два ендпоінти лише вдавали б,
     * що це не так.
     */
    "/api/tracks/bench": {
      GET: () => json(benchStatus()),

      POST: async (req) => {
        const body = (await req.json()) as {
          name?: string;
          prompt?: string;
          durationSec?: number;
          bpm?: number;
          vocal?: boolean;
          longerThan?: string;
        };
        try {
          if (typeof body.longerThan === "string" && body.longerThan) {
            return json(
              await startLonger({
                source: body.longerThan,
                durationSec: Number(body.durationSec),
                prompt: body.prompt,
              }),
            );
          }

          return json(
            await startGeneration({
              name: body.name,
              prompt: body.prompt,
              durationSec: Number(body.durationSec),
              bpm: body.bpm,
              vocal: body.vocal,
            }),
          );
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },

      DELETE: () => {
        cancelGeneration();
        return json(benchStatus());
      },
    },

    /**
     * Канал: стан підключення, згода й від'єднання.
     *
     * Ендпоінт стану навмисно не ходить у мережу — він малює екран і має
     * відповідати навіть без інтернету. Ім'я каналу береться з того, що
     * зберегли при підключенні; оновити його можна явно, через POST.
     */
    "/api/youtube": {
      GET: async () => json(await youtubeStatus()),

      POST: async () => {
        try {
          const channel = await refreshChannel();
          return json({ ...(await youtubeStatus()), channel });
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },

      DELETE: async () => {
        disconnectYouTube();
        return json(await youtubeStatus());
      },
    },

    /**
     * Скільки квоти Data API лишилось на сьогодні.
     *
     * Окремо від стану підключення, бо міняється воно з іншою швидкістю: канал
     * підключають раз і надовго, а квота тане з кожною публікацією й
     * обнуляється опівночі за тихоокеанським часом. Мережі тут теж немає —
     * число рахується з власної книги витрат, іншого джерела Google не дає.
     */
    "/api/youtube/quota": () => json(quotaState()),

    /** Посилання на згоду Google. Відкривається у вкладці, а не редиректом. */
    "/api/youtube/auth": {
      POST: async () => {
        try {
          return json({ url: await authUrl() });
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    /**
     * Сюди Google повертає людину після згоди.
     *
     * Відповідь — сторінка, а не JSON: її читає браузер, а не наш клієнт.
     * Вкладка закривається сама, і панель бачить підключення наступним же
     * опитуванням стану.
     */
    "/api/youtube/callback": async (req) => {
      const params = new URL(req.url).searchParams;
      const error = params.get("error");
      const code = params.get("code");

      if (error) return authPage(`Google відмовив: ${error}`, false);
      if (!code) return authPage("Google не передав коду згоди", false);

      try {
        const channel = await completeAuth(code, params.get("state"));
        return authPage(channel ? `Канал «${channel.title}» підключено` : "Канал підключено", true);
      } catch (err) {
        return authPage(err instanceof Error ? err.message : String(err), false);
      }
    },

    /**
     * Дошка трендів: усе, що показує сторінка, одним запитом.
     *
     * Мережі тут немає — це підрахунок над тим, що вже зібрано обходом. Тому
     * фільтри й сортування живуть у параметрах, а не в клієнті: перекласти
     * сортування на браузер означало б віддати йому й дві тисячі рядків, з
     * яких видно сотню.
     */
    "/api/trends": (req) => {
      const params = new URL(req.url).searchParams;

      const number = (name: string): number | undefined => {
        const raw = params.get(name);
        if (raw === null) return undefined;
        const value = Number(raw);
        return Number.isFinite(value) ? value : undefined;
      };

      const shorts = params.get("shorts");
      const sort = params.get("sort");

      const filters: BoardFilters = {
        days: number("days"),
        shorts: shorts === "all" || shorts === "only" || shorts === "none" ? shorts : undefined,
        sort: sort ? (sort as SortKey) : undefined,
        channelId: params.get("channel") ?? undefined,
        minOutlier: number("minOutlier"),
        withHidden: params.get("hidden") === "1",
        limit: number("limit"),
        offset: number("offset"),
      };

      return json(board(filters));
    },

    /**
     * Обійти список каналів просто зараз.
     *
     * Відповідь приходить після обходу, а не одразу: сорок каналів — це секунд
     * тридцять, і показувати весь цей час порожню дошку немає сенсу. Поки обхід
     * іде, `/api/trends` віддає його поступ, тож сторінку можна й перезавантажити.
     */
    "/api/trends/sweep": {
      POST: async () => {
        try {
          return json(await sweep("hand"));
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    /**
     * Стрічка «раніше за відео».
     *
     * Квоти YouTube не витрачає жодним боком: усі джерела тут — чужі відкриті
     * API та RSS, а не Data API. Головна колонка — не сама новина, а те, чи
     * встиг хтось у ніші зняти про неї відео.
     */
    "/api/news": (req) => {
      const params = new URL(req.url).searchParams;

      const number = (name: string): number | undefined => {
        const raw = params.get(name);
        if (raw === null) return undefined;
        const value = Number(raw);
        return Number.isFinite(value) ? value : undefined;
      };

      const status = params.get("status");
      const sort = params.get("sort");

      return json(
        newsBoard({
          days: number("days"),
          status:
            status === "open" || status === "starting" || status === "covered" || status === "all"
              ? status
              : undefined,
          sourceId: params.get("source") ?? undefined,
          sort: sort ? (sort as StorySort) : undefined,
          withHidden: params.get("hidden") === "1",
          limit: number("limit"),
        }),
      );
    },

    /** Обійти джерела просто зараз. Секунди, і жодної одиниці квоти. */
    "/api/news/sweep": {
      POST: async () => {
        try {
          return json(await sweepNews("hand"));
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    /**
     * Джерела: додати стрічку або переглянути список.
     *
     * Приймається адреса RSS чи Atom — вона перевіряється одразу, бо адреса
     * блогу й адреса його стрічки це різні речі.
     */
    "/api/news/sources": {
      GET: () => json(newsBoard({ limit: 0 }).sources),

      POST: async (req) => {
        const body = (await req.json()) as { url?: string };
        try {
          return json(await addFeed(body.url ?? ""));
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    "/api/news/sources/:id": {
      PATCH: async (req) => {
        const body = (await req.json()) as { enabled?: unknown };
        if (typeof body.enabled !== "boolean") return bad("потрібне поле enabled");
        toggleSource(decodeURIComponent(req.params.id), body.enabled);
        return json({ ok: true });
      },

      DELETE: (req) => {
        dropSource(decodeURIComponent(req.params.id));
        return json({ ok: true });
      },
    },

    /** Прибрати новину зі стрічки — або повернути. */
    "/api/news/stories/:id": {
      PATCH: async (req) => {
        const body = (await req.json()) as { hidden?: unknown };
        if (typeof body.hidden !== "boolean") return bad("потрібне поле hidden");
        hideStory(decodeURIComponent(req.params.id), body.hidden);
        return json({ ok: true });
      },
    },

    /**
     * Знайти канали ніші словами.
     *
     * Ціна тут — головне. Основний шлях читає ту саму сторінку видачі, яку
     * відкрила б людина: він не коштує квоти взагалі, а картки знайдених
     * каналів добираються одним `channels.list` — п'ятдесят за одиницю.
     * Запасний шлях, `search.list`, коштує СТО одиниць за запит, тож іде він
     * лише з окремої згоди: `paid: true`.
     */
    "/api/trends/discover": {
      POST: async (req) => {
        const body = (await req.json()) as { query?: string; paid?: unknown };
        try {
          return json(await discover(body.query ?? "", { paid: body.paid === true }));
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    /**
     * Канали ніші: додати або переглянути.
     *
     * Додавання коштує одну одиницю квоти — це єдиний `channels.list`, яким
     * посилання перетворюється на плейлист завантажень.
     */
    "/api/trends/channels": {
      GET: () => json(board({ limit: 0 }).channels),

      POST: async (req) => {
        const body = (await req.json()) as { query?: string };
        try {
          return json(await follow(body.query ?? ""));
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    "/api/trends/channels/:id": {
      /** Вимкнений канал лишається в списку зі своєю історією, але в обхід не йде. */
      PATCH: async (req) => {
        const body = (await req.json()) as { enabled?: unknown };
        if (typeof body.enabled !== "boolean") return bad("потрібне поле enabled");
        toggle(req.params.id, body.enabled);
        return json({ ok: true });
      },

      DELETE: (req) => {
        unfollow(req.params.id);
        return json({ ok: true });
      },
    },

    /** Прибрати ідею з дошки — або повернути назад. */
    "/api/trends/videos/:id": {
      PATCH: async (req) => {
        const body = (await req.json()) as { hidden?: unknown };
        if (typeof body.hidden !== "boolean") return bad("потрібне поле hidden");
        hide(req.params.id, body.hidden);
        return json({ ok: true });
      },
    },

    /**
     * Як це формулюють люди — підказки з рядка пошуку YouTube.
     *
     * Квоти не коштує нічого: це не Data API. Через сервер, а не з браузера,
     * бо той ендпоінт не віддає заголовків для чужого походження.
     */
    "/api/trends/suggest": async (req) => {
      const params = new URL(req.url).searchParams;
      const query = params.get("q") ?? "";
      if (!query.trim()) return json([]);
      return json(await suggest(query, params.get("lang") ?? config.youtube.language ?? "uk"));
    },

    /**
     * Необов'язковий крок: назвати теми словами.
     *
     * Вимкнений у конфігу — відмовляємо одразу, не витрачаючи виклик. Уся
     * решта дошки від цього не залежить узагалі.
     */
    "/api/trends/ideas": {
      POST: async (req) => {
        if (!ideasEnabled()) return bad("крок із моделлю вимкнено в config.json", 409);

        const body = (await req.json()) as { count?: number; days?: number };
        const current = board({ days: body.days, limit: 60 });

        if (current.videos.length === 0) {
          return bad("на дошці порожньо — спершу обхід");
        }

        const status = await youtubeStatus();

        try {
          const ideas = await suggestIdeas({
            niche: niche(status.channel?.title ?? "YouTube"),
            videos: current.videos,
            phrases: current.phrases,
            count: body.count,
          });
          return json(ideas);
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }
      },
    },

    /**
     * Картка відео перед публікацією.
     *
     * Окремо від `/approve` з тієї ж причини, що й мініатюра: той знімає паузу
     * кроку, а тут ідеться про зміст. `publish` — єдина дія, після якої щось
     * незворотно поїде на канал, і вона лише виставляє одноразовий дозвіл;
     * вантажить сам крок, у черзі, з прогресом і можливістю зупинити.
     */
    "/api/jobs/:id/publish": {
      POST: async (req) => {
        const jobId = req.params.id;
        const job = getJob(jobId);
        if (!job) return bad("немає такої задачі", 404);

        const step = getStep(jobId, "publish");
        if (!step) return bad("крок не заведено в цій задачі", 404);

        const body = (await req.json()) as {
          title?: string;
          description?: string;
          tags?: string[] | string;
          privacy?: string;
          publishAt?: string | null;
          categoryId?: string;
          madeForKids?: boolean;
          action?: "save" | "describe" | "retitle" | "publish" | "again" | "reschedule";
        };
        const action = body.action ?? "save";

        if (action !== "save" && isRunning(jobId)) {
          return bad("задача працює — дочекайтесь або зупиніть її", 409);
        }

        const state = getState(jobId);
        const sane = sanitizeCard(body, cardOf(job, state));
        if (!sane.ok) return bad(sane.error);

        const patch: JobState = cardPatch(sane.value);

        /*
         * Опис і назви розділені навмисно.
         *
         * Опис із розділами модель пише краще за людину, і його підставляють
         * одразу. Назву — ні: її видно в стрічці поруч із мініатюрою, вона
         * коштує переглядів, і підмінювати її мовчки не можна. Тому назви лише
         * пропонуються, а вибирає людина.
         */
        if (action === "describe" || action === "retitle") {
          /*
           * Опис пишеться по секціях начитки, а вони — це `timeline.csv`, який
           * пише озвучка. Без нього модель отримала б самий бриф: ні розділів,
           * ні змісту відео, ні тегів по суті. Тобто виклик відбувся б, гроші
           * пішли б, а картка вийшла б гіршою за ту, що складається без моделі.
           */
          /*
           * Джерела могли не доїхати до стану.
           *
           * Задачі, які пройшли крок сценарію раніше, ніж хвіст `SOURCES_JSON`
           * навчились читати, мають його або у файлі, або у збереженому
           * ручному тексті. Дістаємо звідти й кладемо в стан — щоб наступного
           * разу шукати вже не довелось.
           */
          if (!state.scriptSources?.length) {
            const found = await sourcesOf(job, state);
            if (found.length) {
              patch.scriptSources = found;
              state.scriptSources = found;
            }
          }

          if (!state.timelineCsv && !state.acts?.length) {
            return bad(
              "таймкодів ще немає — опис із розділами пишеться після кроку «Озвучка»",
              409,
            );
          }

          try {
            const ideas = await suggestCard(
              {
                jobId,
                key: "publish",
                signal: AbortSignal.timeout(600_000),
                cost: (usd) => addCost(jobId, "publish", usd),
              },
              { job, state, card: sane.value },
            );
            patch.publishTitleIdeas = ideas.titles;
            if (action === "describe") {
              if (ideas.description) patch.publishDescription = ideas.description;
              if (ideas.tags.length) patch.publishTags = ideas.tags;
            }
          } catch (error) {
            return bad(error instanceof Error ? error.message : String(error));
          }
        }

        if (action === "publish") {
          if (state.publishVideoId) return bad("це відео вже на каналі", 409);
          if (step.status === "running") return bad("крок саме працює", 409);
          if (!state.renderPath) return bad("немає готового відео — крок 6 не завершився");

          const status = await youtubeStatus();
          if (!status.connected) return bad("канал не підключено", 409);

          patch.publishConfirmed = true;
        }

        /*
         * Перенесення виходу — єдина дія, що змінює вже викладене.
         *
         * Спершу Google, потім база: якщо канал відмовить, у себе не має
         * лишитись дати, якої на каналі немає. Зворотний порядок був би гірший
         * саме тут — календар показував би вихід, якого не буде.
         */
        if (action === "reschedule") {
          if (!state.publishVideoId) return bad("відео ще не на каналі — переносити нічого", 409);
          if (!sane.value.publishAt) return bad("вкажіть новий час виходу");

          try {
            const moved = await rescheduleVideo(state.publishVideoId, sane.value.publishAt);
            patch.publishAt = moved.publishAt;
            patch.publishStatus = moved.privacyStatus;
          } catch (error) {
            return bad(error instanceof Error ? error.message : String(error));
          }
        }

        if (action === "again") {
          // Слід публікації стирається повністю: інакше `isDone` вважав би крок
          // зробленим і панель більше ніколи не показала б перевірку.
          patch.publishVideoId = undefined;
          patch.publishUrl = undefined;
          patch.publishedAt = undefined;
          patch.publishStatus = undefined;
          patch.publishThumbOk = undefined;
          patch.publishConfirmed = false;
        }

        patchState(jobId, patch);

        // Панель малює артефакти кроку, а не стан, тож їх треба оновити разом.
        const fresh = getState(jobId);
        const card = cardOf(job, fresh);
        const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;

        if (action === "again") {
          // Панель відрізняє «вже на каналі» від «ще ні» саме за цими полями.
          // Крок перезапише артефакти за секунду, але до того панель показувала
          // б посилання на відео, яке ми щойно погодились залити наново.
          for (const key of [
            "videoId",
            "url",
            "studioUrl",
            "publishedAt",
            "privacyStatus",
            "scheduledAt",
            "uploadStatus",
            "thumbOk",
          ]) {
            delete artifacts[key];
          }
        }

        // Панель показує дату виходу з артефактів кроку, а не зі стану, тож
        // після переносу її треба поправити й там.
        if (action === "reschedule") artifacts.scheduledAt = fresh.publishAt ?? null;

        setStepArtifacts(jobId, "publish", {
          ...artifacts,
          card,
          titleIdeas: fresh.publishTitleIdeas ?? [],
          problems: cardProblems(card),
        });

        if (action === "publish") {
          // `interacted` тут навмисно не чіпаємо: у режимі «підтвердити» крок
          // має спинитись ще раз ПІСЛЯ вивантаження — показати, що саме лягло
          // на канал, і з яким доступом.
          setStepStatus(jobId, "publish", "pending");
          enqueue(jobId);
        } else if (action === "again") {
          resetFrom(jobId, "publish");
          enqueue(jobId);
        }

        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /*
     * Незакінчені форми нового відео.
     *
     * Вміст чернетки сервер не розбирає: що в тій формі — знає форма, і
     * додавання поля до неї не має тягти за собою правку тут. Виняток —
     * підпис у списку: рядок дат, у якому не видно, котра чернетка про що,
     * не вартий того, щоб його зберігати.
     */
    "/api/drafts": {
      GET: () => json(listDrafts()),

      POST: async (req) => {
        const body = (await req.json()) as { id?: string | null; body?: unknown };

        if (!body.body || typeof body.body !== "object" || Array.isArray(body.body)) {
          return bad("чернетка має бути об'єктом");
        }

        const { title, hint } = draftLabels(body.body as Record<string, unknown>);
        // Порожню чернетку зберігати нема сенсу: у списку вона була б рядком
        // без жодної ознаки, за якою її можна впізнати й вирішити долю.
        if (!title && !hint) return bad("у формі порожньо — нема чого зберігати");

        return json(saveDraft({ id: body.id ?? null, title, hint, body: body.body }));
      },
    },

    "/api/drafts/:id": {
      GET: (req) => {
        const draft = getDraft(req.params.id);
        if (!draft) return bad("чернетки немає", 404);

        const { body_json, ...row } = draft;
        return json({ ...row, body: JSON.parse(body_json) as unknown });
      },

      DELETE: (req) =>
        deleteDraft(req.params.id) ? json({ ok: true }) : bad("чернетки немає", 404),
    },

    "/api/jobs": {
      /*
       * Перед відповіддю догоняємо канал: відкладені відео стають публічними
       * без нашої участі, і список — єдине місце, де цю зміну взагалі видно.
       * Питаємо тільки про прострочені, тож у звичайному стані це нічого не
       * коштує й нічого не чекає.
       */
      GET: async () => {
        await syncPublishedQuietly();
        return json(listJobs().map(jobSummary));
      },

      POST: async (req) => {
        const body = (await req.json()) as {
          title?: string;
          description?: string;
          targetSec?: number;
          voice?: string;
          musicMode?: MusicMode;
          musicTrack?: string | null;
          musicTracks?: string[];
          musicDurationSec?: number | null;
          refs?: string[];
          scriptMode?: ScriptMode;
          scriptText?: string;
          thumbMode?: ThumbMode;
          modes?: Record<string, StepMode>;
          profiles?: unknown;
        };

        if (!body.title?.trim()) return bad("потрібна назва");
        const targetSec = Number(body.targetSec);
        if (!Number.isFinite(targetSec) || targetSec < 30) {
          return bad("тривалість має бути не менше 30 секунд");
        }

        const profiles = sanitizeProfiles(body.profiles);
        if (!profiles.ok) return bad(profiles.error);

        // Ручний режим — це обіцянка дати текст: без нього крок став би на
        // першій же секунді, вже після того, як задача пішла в чергу.
        const scriptMode: ScriptMode = body.scriptMode === "manual" ? "manual" : "write";
        const scriptText = (body.scriptText ?? "").trim();
        if (scriptMode === "manual" && !scriptText) {
          return bad("у ручному режимі потрібен текст сценарію");
        }

        // Одруківка в посиланні має спинити створення, а не тихо зникнути:
        // інакше про неї дізнаються з тексту, написаного по решті джерел.
        const refs = parseRefs(body.refs);
        if (!refs.ok) return bad(refs.error);

        const modes = { ...config.defaultStepModes };
        for (const key of STEP_KEYS) {
          const mode = body.modes?.[key];
          if (mode === "auto" || mode === "confirm") modes[key] = mode;
        }

        // Ручний текст уже погоджений тим, хто його вставив: крок нічого не
        // пише, а лише кладе цей самий текст на диск і міряє довжину. Пауза
        // «подивіться, що вийшло» тут показувала б людині її ж абзаци — і
        // тримала б чергу до того, як вона підійде до екрана.
        if (scriptMode === "manual") modes.script = "auto";

        // Пул звіряється з каталогом: у базу має лягти лише те, що справді
        // лежить на диску, — далі цей шлях піде просто в ffmpeg. Форма його не
        // передає: типово задача успадковує те, що відібрано на сторінці музики.
        const pool = body.musicTracks
          ? await knownTracks(body.musicTracks)
          : await knownTracks(musicPool());

        const job = createJob({
          id: crypto.randomUUID(),
          title: body.title.trim(),
          description: (body.description ?? "").trim(),
          targetSec: Math.round(targetSec),
          voice: body.voice || config.tts.voice,
          musicMode: body.musicMode ?? "pick",
          musicTrack: body.musicTrack ?? null,
          musicPool: pool,
          musicDurationSec: body.musicDurationSec ?? null,
          // Опис і джерела при ручному тексті не питаються у формі, тож і
          // приїхати їм нізвідки.
          refs: scriptMode === "manual" ? [] : refs.value,
          scriptMode,
          scriptText,
          // Мініатюру вручну обіцяти нема чим: файл приносять уже на кроці,
          // тож тут вистачає самого прапорця.
          thumbMode: body.thumbMode === "manual" ? "manual" : "krea",
          modes,
          profiles: profiles.value,
        });

        enqueue(job.id);
        return json(jobPayload(job.id), 201);
      },
    },

    "/api/jobs/:id": {
      GET: async (req) => {
        // Та сама причина, що й у списку: картка показує приватність, і вона
        // могла змінитись на каналі, поки ми на неї не дивились.
        await syncPublishedQuietly();
        const payload = jobPayload(req.params.id);
        return payload ? json(payload) : bad("немає такої задачі", 404);
      },

      /**
       * `?purge=1` прибирає й файли. Поки задача в роботі, це заборонено: крок
       * рендеру пише в ті самі теки, і видалення з-під нього дало б наполовину
       * стертий результат замість чистого.
       */
      DELETE: async (req) => {
        const id = req.params.id;
        const job = getJob(id);
        if (!job) return bad("немає такої задачі", 404);

        const purge = new URL(req.url).searchParams.get("purge") === "1";
        if (purge && isRunning(id)) {
          return bad("задача працює — спершу зупиніть її", 409);
        }

        cancel(id);
        const result = purge ? await purgeJob(job) : null;
        deleteJob(id);

        return json({ ok: true, purge: result });
      },
    },

    /** Що саме зникне з диска — щоб питання «Ви впевнені?» було предметним. */
    "/api/jobs/:id/purge": async (req) => {
      const job = getJob(req.params.id);
      if (!job) return bad("немає такої задачі", 404);
      return json({ ...(await planPurge(job)), running: isRunning(job.id) });
    },

    /**
     * Що модель робить прямо зараз. Потрібен окремо від SSE: вкладка може
     * відкритись посеред годинного виклику, і тоді потоку ще нічого не було.
     */
    "/api/jobs/:id/live": (req) => {
      if (!getJob(req.params.id)) return bad("немає такої задачі", 404);
      return json(getLive(req.params.id));
    },

    "/api/jobs/:id/profiles": {
      GET: (req) => {
        if (!getJob(req.params.id)) return bad("немає такої задачі", 404);
        return json({
          profiles: listProfiles(req.params.id),
          titles: PROFILE_TITLES,
          efforts: EFFORT_LEVELS,
          models: MODELS,
          pricedAt: PRICED_AT,
        });
      },

      PATCH: async (req) => {
        const jobId = req.params.id;
        if (!getJob(jobId)) return bad("немає такої задачі", 404);

        const body = (await req.json()) as {
          model?: string;
          effort?: string | null;
          reset?: boolean;
        };

        // Вибір робиться один раз на все відео, тож одне значення лягає на всі
        // види викликів. Окремо по видах нікому не потрібно — інтерфейс такого
        // і не пропонує.
        if (body.effort !== undefined && body.effort !== null) {
          if (!EFFORT_LEVELS.includes(body.effort as never)) {
            return bad(`рівень міркування має бути одним із: ${EFFORT_LEVELS.join(", ")}`);
          }
        }

        for (const key of PROFILE_KEYS) {
          if (body.reset) {
            clearProfile(jobId, key);
            continue;
          }
          const patch: { model?: string; effort?: string | null } = {};
          if (typeof body.model === "string" && body.model.trim()) patch.model = body.model.trim();
          if (body.effort !== undefined) patch.effort = body.effort;
          if (Object.keys(patch).length) setProfile(jobId, key, patch);
        }

        publishStateChange(jobId);
        return json({ profiles: listProfiles(jobId) });
      },
    },

    "/api/jobs/:id/calls": (req) => {
      if (!getJob(req.params.id)) return bad("немає такої задачі", 404);
      return json(listCalls(req.params.id));
    },

    "/api/jobs/:id/events": (req) => {
      const jobId = req.params.id;
      if (!getJob(jobId)) return bad("немає такої задачі", 404);

      /*
       * Звідки продовжити стрічку.
       *
       * `Last-Event-ID` браузер шле сам, коли EventSource перепідключається
       * після обриву, — але тільки якщо ми нумерували події. Доти кожен обрив
       * означав або дубль усієї історії в журналі, або дірку в ньому.
       */
      const resume = Number(req.headers.get("last-event-id") ?? 0);
      const after = resume || Number(new URL(req.url).searchParams.get("after") ?? 0);
      let unsubscribe = () => {};

      const stream = new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder();
          const send = (event: unknown) => {
            // Пінг і живі знімки виклику номера не мають: продовжувати з них
            // нема чого, а збити ними лічильник відновлення легко.
            const id = (event as { id?: number }).id;
            const line = id !== undefined && id > 0 ? `id: ${id}\n` : "";
            try {
              controller.enqueue(encoder.encode(`${line}data: ${JSON.stringify(event)}\n\n`));
            } catch {
              unsubscribe();
            }
          };

          /*
           * Спершу історія з бази, потім жива стрічка: вкладка може відкритись
           * посеред двогодинного кроку, і склеювати одне з одним має сервер.
           *
           * Історія йде ОДНИМ кадром, а не двома тисячами окремих. Кожен кадр у
           * браузері — це подія `message`, тобто своя задача в циклі, свій
           * перемальовий журналу і свій примусовий перерахунок висоти заради
           * прокрутки донизу. На готовому відео таких кадрів рівно стільки,
           * скільки подій у базі, і сторінка вставала колом на кілька секунд —
           * не через розмір даних (їх сотня кілобайт), а через їхню кількість.
           *
           * Номер кадру — номер ОСТАННЬОЇ події в пачці: саме з нього
           * продовжиться стрічка після обриву, хоч через `Last-Event-ID`, хоч
           * через наш `after`.
           */
          const backlog = listEvents(jobId, after);
          const last = backlog[backlog.length - 1];
          if (last) {
            send({ id: last.id, level: "backlog", message: JSON.stringify(backlog) });
          }

          unsubscribe = subscribe(jobId, send);

          const ping = setInterval(() => send({ level: "ping", id: -1 }), 25_000);
          req.signal.addEventListener("abort", () => {
            clearInterval(ping);
            unsubscribe();
            try {
              controller.close();
            } catch {
              /* вже закритий */
            }
          });
        },
        cancel() {
          unsubscribe();
        },
      });

      return new Response(stream, {
        headers: {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive",
        },
      });
    },

    "/api/jobs/:id/approve": {
      POST: async (req) => {
        const jobId = req.params.id;
        const body = (await req.json()) as {
          step: StepKey;
          musicTrack?: string;
          musicMode?: MusicMode;
          musicDurationSec?: number;
        };

        const step = getStep(jobId, body.step);
        if (!step) return bad("немає такого кроку", 404);
        if (step.status !== "waiting" && step.status !== "awaiting_input") {
          return bad(`крок у стані «${step.status}», підтверджувати нічого`);
        }

        if (body.musicMode) patchJob(jobId, { music_mode: body.musicMode });
        if (body.musicTrack) patchJob(jobId, { music_track: body.musicTrack });
        if (body.musicDurationSec !== undefined) {
          patchJob(jobId, { music_duration_sec: body.musicDurationSec });
        }

        /*
         * Дві різні згоди приходять одним маршрутом, і плутати їх не можна.
         *
         * «Запускай» — це дозвіл на роботу дорогого кроку, який ще нічого не
         * робив. «Бачив, іди далі» — згода з тим, що вийшло. Якби перша
         * виставляла `interacted`, крок після рендеру більше не спинявся б, і
         * подивитись на відео не дали б.
         */
        const startGate =
          step.status === "awaiting_input" &&
          GATED_STEPS.includes(body.step) &&
          step.mode === "confirm" &&
          step.started_ok === 0;

        if (startGate) {
          setStepStarted(jobId, body.step);
          setStepStatus(jobId, body.step, "pending");
        } else if (step.status === "awaiting_input") {
          // Крок ще не працював — повертаємо його в чергу з відповіддю людини.
          setStepInteracted(jobId, body.step);
          setStepStatus(jobId, body.step, "pending");
        } else {
          setStepInteracted(jobId, body.step);
          setStepStatus(jobId, body.step, "done");
        }

        enqueue(jobId);
        return json(jobPayload(jobId));
      },
    },

    "/api/jobs/:id/retry": {
      POST: async (req) => {
        const jobId = req.params.id;
        const body = (await req.json()) as { step?: StepKey };
        const from = body.step ?? "script";
        if (!STEP_KEYS.includes(from)) return bad("невідомий крок");
        // Без цієї перевірки неіснуючий id доходив до черги, а та писала подію
        // на порожній job_id — і сервер падав на зовнішньому ключі.
        if (!getJob(jobId)) return bad("немає такої задачі", 404);

        // «Переписати» — це і є прохання покликати модель наново, тож прийняте
        // як є тут знімається: інакше перезапуск мовчки зробив би те саме, від
        // чого прийняття й рятувало, — пройшов би крок без жодного виклику.
        if (STEP_KEYS.indexOf(from) <= STEP_KEYS.indexOf("scenes")) {
          patchState(jobId, { scenesAccepted: undefined });
        }

        resetFrom(jobId, from);
        enqueue(jobId);
        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Прийняти композицію як є.
     *
     * Ручний вимикач догенерації, і потрібен він через те, як виглядає кінець
     * ліміту зовні. Виклик, обірваний на півдорозі, і виклик, який усе дописав
     * і аж тоді впрів у ліміт, повертають однакову помилку — крок бачить
     * «недороблено» й після відновлення ліміту йде доробляти те, що вже
     * зроблено. Здебільшого це ловиться само (крок дивиться, чи всі файли на
     * місці), але коли не зловилось, рішення має бути за людиною: вона бачила
     * кадри й знає, влаштовує її це чи ні.
     *
     * Прийняття не оголошує крок готовим. Воно лише забороняє виклики: крок
     * так само перевіряє збірку й знімає кадри, і композиція, яка не
     * збирається, готовою не стане.
     */
    "/api/jobs/:id/scenes/accept": {
      POST: async (req) => {
        const jobId = req.params.id;
        const job = getJob(jobId);
        if (!job) return bad("немає такої задачі", 404);

        const step = getStep(jobId, "scenes");
        if (!step) return bad("крок не заведено в цій задачі", 404);
        if (step.status === "running") return bad("крок саме працює — спершу зупиніть його", 409);
        if (step.status === "done") return bad("крок уже пройдено", 409);
        if (inFlight(jobId)) return bad("задача вже в черзі — крок почнеться сам", 409);

        // Та сама перевірка, що й у правці: поки композиції немає, приймати
        // нема чого, а крок із таким прийняттям одразу б і впав.
        const main = job.slug ? path.join(videoApp.src, job.slug, "Main.tsx") : null;
        if (!main || !(await Bun.file(main).exists())) {
          return bad("композиції ще немає — приймати нема чого", 409);
        }

        /*
         * Замовлена правка тут і згорає.
         *
         * Правка — це прохання покликати модель, прийняття — протилежне, і
         * лишити обидва означало б лишити в стані невидиму міну: крок,
         * запущений колись потім із іншої причини, узявся б вносити правку,
         * про яку вже всі забули. Текст її при цьому видно в журналі кроку.
         */
        const pending = getState(jobId).scenesFix;
        if (pending) publish(jobId, "scenes", `знімаю замовлену правку: ${pending}`, "warn");

        patchState(jobId, {
          scenesAccepted: true,
          scenesFix: undefined,
          scenesFixShot: undefined,
          scenesFixProfile: undefined,
        });
        // Мітка ліміту більше ні до чого: продовжувати після його відновлення
        // ми не збираємось — рішення вже прийняте, і воно «без моделі».
        clearLimit(jobId);

        setStepStatus(jobId, "scenes", "pending");
        publish(jobId, "scenes", `${STEP_TITLES.scenes}: приймаю як є — доводжу крок без моделі`);
        enqueue(jobId);
        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Правка композиції словами.
     *
     * Окремо від `/retry` навмисно, і це головне в цьому маршруті. «Переписати»
     * викидає годину роботи й дає інше відео; тут ідеться про одне місце — «в
     * акті 3 підпис налазить на графік», — і решта композиції лишається тією
     * самою, яку вже подивились.
     *
     * Приймає і JSON, і multipart: у другому разі до слів додали знімок екрана.
     * Показати пальцем коротше, ніж описати словами, — і саме тому це той самий
     * маршрут, а не окреме завантаження: правка і знімок до неї безглузді
     * поодинці, а два запити означали б стан, у якому картинка вже на диску, а
     * правки ще немає.
     */
    "/api/jobs/:id/scenes": {
      POST: async (req) => {
        const jobId = req.params.id;
        const job = getJob(jobId);
        if (!job) return bad("немає такої задачі", 404);
        if (!getStep(jobId, "scenes")) return bad("крок не заведено в цій задачі", 404);
        if (isRunning(jobId)) return bad("задача працює — дочекайтесь або зупиніть її", 409);

        const multipart = (req.headers.get("content-type") ?? "").includes("multipart/form-data");
        const form = multipart ? await req.formData().catch(() => null) : null;
        if (multipart && !form) return bad("не вдалось розібрати форму");

        const body = form ? null : ((await req.json()) as Record<string, unknown>);
        const field = (name: string): unknown => (form ? form.get(name) : body?.[name]);

        const raw = field("notes");
        const notes = typeof raw === "string" ? raw.trim() : "";
        if (!notes) return bad("напишіть, що саме виправити");
        if (notes.length > 4000) return bad("правка довша за 4000 символів — розбийте на кілька");

        /*
         * Модель для цієї правки.
         *
         * Порожньо — правка йде на моделі кроку, і це типовий випадок. Колись
         * тут не було вибору взагалі: конвеєр сам зсував правку на дешевшу
         * модель, бо виклик дрібний. Але дрібний він лише за кількістю ходів —
         * руки він запускає в ту саму композицію, і слабша модель ламає її так
         * само легко, як пише. Тепер вирішує той, хто дивився кадри.
         */
        const model = field("model");
        const effort = field("effort");
        let profile: { model: string; effort: string | null } | undefined;

        if (typeof model === "string" && model.trim()) {
          const level = typeof effort === "string" ? effort.trim() : "";
          if (level && !EFFORT_LEVELS.includes(level as never)) {
            return bad(`глибина має бути однією з: ${EFFORT_LEVELS.join(", ")}`);
          }
          profile = { model: model.trim(), effort: level || null };
        }

        const picture = form?.get("shot");
        const file = picture instanceof File && picture.size > 0 ? picture : null;
        if (file) {
          const ext = path.extname(file.name).toLowerCase();
          if (!IMAGE_EXTS.includes(ext)) return bad(`знімок має бути ${IMAGE_EXTS.join(", ")}`);
          if (file.size > 25_000_000) return bad("знімок більший за 25 МБ");
        }

        // Та сама перевірка, за якою крок вирішує, будувати чи правити: поки
        // композиції немає, правити нічого, і виклик пішов би в порожнечу.
        const main = job.slug ? path.join(videoApp.src, job.slug, "Main.tsx") : null;
        if (!main || !(await Bun.file(main).exists())) {
          return bad("композиції ще немає — спершу пройдіть крок «Сцени Remotion»", 409);
        }

        /*
         * Знімок лягає поруч із рештою вихідного господарства відео, а не в
         * `src/`: у теці композиції живе тільки те, що збирає Remotion, і чужий
         * png там пережив би саму правку. Ім'я з часом — щоб історія правок
         * лишалась переглядуваною, а не затирала сама себе.
         */
        let shot: string | undefined;
        if (file && job.slug) {
          const dir = path.join(videoApp.out, "fixes", job.slug);
          const target = path.join(dir, `fix-${Date.now()}${path.extname(file.name).toLowerCase()}`);
          try {
            await mkdir(dir, { recursive: true });
            await Bun.write(target, file);
            shot = target;
          } catch (error) {
            return bad(error instanceof Error ? error.message : String(error));
          }
        }

        // Просити правку — це просити виклик, тож прийняте як є знімається:
        // інакше крок прийняв би правку й тут же відмовився її вносити.
        patchState(jobId, {
          scenesFix: notes,
          scenesFixShot: shot,
          scenesFixProfile: profile,
          scenesAccepted: undefined,
        });

        /*
         * Після правки крок спиняється на кадрах — навіть якщо стояв на «авто».
         *
         * Просити правку означає збиратись подивитись на результат. Без цього
         * конвеєр пішов би просто на рендер, і те, що вийшло, людина побачила б
         * уперше через годину, вже всередині готового відео.
         */
        setStepMode(jobId, "scenes", "confirm");
        resetFrom(jobId, "scenes");
        enqueue(jobId);
        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Правка мініатюри.
     *
     * Окремо від `/approve` навмисно: той знімає паузу кроку, а тут ідеться про
     * зміст. Дешеві дії робляться на місці, дорогі — через чергу, бо відеокарта
     * одна й серіалізує її саме черга.
     *
     * Дій рівно три, і ділить їх ціна. `save` — промпт, довжина серії й вибір
     * кадру: усе це або запис у стан, або копія готового файлу. `generate` —
     * п'ять хвилин відеокарти, тож іде через чергу. `clear` викидає серію зі
     * стану, лишаючи файли на диску: вони коштували тих самих п'яти хвилин, і
     * стирати їх назавжди через випадкове натискання зайве.
     */
    "/api/jobs/:id/thumb": {
      POST: async (req) => {
        const jobId = req.params.id;
        const job = getJob(jobId);
        if (!job) return bad("немає такої задачі", 404);
        if (!getStep(jobId, "thumb")) return bad("крок не заведено в цій задачі", 404);

        const body = (await req.json()) as {
          /** Промпт для Krea — англійською, разом із написом на кадрі. */
          prompt?: string;
          /** Скільки кадрів домалювати наступним прогоном. */
          count?: number;
          pick?: number;
          /** Хто робить мініатюру: модель чи людина своїм файлом. */
          mode?: ThumbMode;
          action?: "save" | "generate" | "clear";
        };
        const action = body.action ?? "save";
        const mode: ThumbMode =
          body.mode === "manual" || body.mode === "krea" ? body.mode : job.thumb_mode;

        // Генерації в ручному режимі не існує — і мовчки міняти режим під нею
        // не можна: людина просила саме те, що просила.
        if (mode === "manual" && action === "generate") {
          return bad("мініатюра в ручному режимі — моделі в ньому немає");
        }

        // Скидати крок під задачею, яка саме працює, означало б переписати
        // рядки з-під прогону — а `enqueue` для неї все одно порожній.
        if (action !== "save" && isRunning(jobId)) {
          return bad("задача працює — дочекайтесь або зупиніть її", 409);
        }

        const state = getState(jobId);
        const patch: JobState = {};

        if (body.prompt !== undefined) {
          const prompt = body.prompt.trim();
          if (prompt.length > 2000) return bad("промпт довший за 2000 символів");
          patch.thumbPrompt = prompt;
        }

        if (body.count !== undefined) {
          if (!Number.isInteger(body.count) || body.count < 1 || body.count > 24) {
            return bad("кадрів у серії має бути від 1 до 24");
          }
          patch.thumbCount = body.count;
        }

        if (body.pick !== undefined) {
          const total = state.thumbCandidates?.length ?? 0;
          if (!Number.isInteger(body.pick) || body.pick < 0 || body.pick >= total) {
            return bad("немає такого кандидата");
          }
          patch.thumbPick = body.pick;
        }

        if (action === "clear") {
          patch.thumbCandidates = [];
          patch.thumbPick = 0;
        }

        const next = patchState(jobId, patch);

        /*
         * Зміна режиму — це відповідь на «картинка вже намальована, генерувати
         * нема чого» або, навпаки, «намалюй». Тому вона не просто пише
         * прапорець, а й знімає крок із мілини: той, що стоїть у
         * `awaiting_input` чи впав, має спробувати ще раз — уже по-новому.
         * Дозвіл на запуск при цьому скидається: він стосувався попереднього
         * режиму й іншої ціни.
         */
        const switched = mode !== job.thumb_mode;
        if (switched) {
          patchJob(jobId, { thumb_mode: mode });
          publish(
            jobId,
            "thumb",
            mode === "manual"
              ? "мініатюра переходить у ручний режим — моделі на цьому кроці більше немає"
              : "мініатюру знову малює модель",
          );
        }

        if (action === "generate") {
          const prompt = (next.thumbPrompt ?? "").trim();
          if (!prompt) return bad("порожній промпт — моделі нема що малювати");
          // Своя картинка й генерація — це два різні відповіді на одне питання;
          // почавши генерувати, ми більше не вважаємо мініатюру принесеною.
          patchState(jobId, { thumbCustom: false });
          resetFrom(jobId, "thumb");
          enqueue(jobId);
        } else if (switched) {
          const stuck = getStep(jobId, "thumb");
          if (stuck && (stuck.status === "awaiting_input" || stuck.status === "failed")) {
            setStepStarted(jobId, "thumb", false);
            setStepStatus(jobId, "thumb", "pending");
            enqueue(jobId);
          }
        } else if (patch.thumbPick !== undefined && next.thumbCandidates?.[patch.thumbPick]) {
          // Кадри вже на диску: підміна обраного — це копія файлу.
          const chosen = next.thumbCandidates[patch.thumbPick]!;
          // Кадри без імені теки не з'явились би, тож тут воно завжди готове —
          // але заводимо тим самим викликом, що й усюди: одна дорога до імені.
          try {
            const { png, jpg } = await promotePick(thumbPaths(ensureSlug(job)).outDir, chosen);
            patchState(jobId, { thumbPath: png, thumbJpg: jpg, thumbCustom: false });
          } catch (error) {
            return bad(error instanceof Error ? error.message : String(error));
          }
        }

        // Панель малює артефакти кроку, а не стан, тож їх треба оновити разом.
        const step = getStep(jobId, "thumb");
        if (step) {
          const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
          const fresh = getState(jobId);
          setStepArtifacts(jobId, "thumb", {
            ...artifacts,
            prompt: fresh.thumbPrompt ?? "",
            candidates: fresh.thumbCandidates ?? [],
            pick: fresh.thumbPick ?? 0,
            path: fresh.thumbPath ?? null,
            jpg: fresh.thumbJpg ?? null,
            custom: fresh.thumbCustom ?? false,
            dir: job.slug ? thumbPaths(job.slug).outDir : null,
          });
        }

        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Своя мініатюра: файл із комп'ютера замість намальованої.
     *
     * Приходить multipart — це єдине місце в API, куди їде не JSON. Далі все як
     * завжди: той самий `thumb.png` у тій самій теці, тож решта пайплайну про
     * різницю не знає. Крок після цього нічого не генерує, поки не натиснуть
     * «згенерувати» явно.
     *
     * Черги цей маршрут не чекає — і це головне в ньому. Картинка ні від чого в
     * конвеєрі не залежить: вона може лежати на столі ще до того, як почалась
     * озвучка. Тож приносять її коли завгодно, хоч посеред рендеру, а крок,
     * дійшовши, побачить готовий файл на диску й пройде наскрізь. Заборона
     * лишається одна: коли працює САМ крок мініатюри — він пише в ті самі файли.
     */
    "/api/jobs/:id/thumb/upload": {
      POST: async (req) => {
        const jobId = req.params.id;
        const job = getJob(jobId);
        if (!job) return bad("немає такої задачі", 404);

        /*
         * Ім'я теки заводимо самі, якщо його ще немає.
         *
         * Тека мініатюр названа по slug, а його раніше давав лише крок
         * сценарію — і через це картинку не можна було принести до першого
         * прогону. А приносять її саме так: обкладинка буває намальована ще до
         * того, як написано текст. Ім'я рахується з назви задачі й після
         * створення не змінюється, тож завести його можна будь-коли — крок
         * сценарію, дійшовши, візьме готове.
         */
        const slug = ensureSlug(job);

        const step = getStep(jobId, "thumb");
        if (step?.status === "running") {
          return bad("крок мініатюри саме працює — дочекайтесь або зупиніть його", 409);
        }

        const form = await req.formData().catch(() => null);
        const file = form?.get("file");
        if (!(file instanceof File)) return bad("потрібен файл у полі file");

        const ext = path.extname(file.name).toLowerCase();
        if (!IMAGE_EXTS.includes(ext)) {
          return bad(`картинка має бути ${IMAGE_EXTS.join(", ")}`);
        }
        if (file.size > 25_000_000) return bad("файл більший за 25 МБ");

        const paths = thumbPaths(slug);
        // Оригінал лягає поруч: із нього перескладають, якщо зіпсували кадр.
        const source = path.join(paths.outDir, `upload${ext}`);

        try {
          await mkdir(paths.outDir, { recursive: true });
          await Bun.write(source, file);
          const { png, jpg } = await installCustomThumb(paths.outDir, source);
          patchState(jobId, { thumbPath: png, thumbJpg: jpg, thumbCustom: true });
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }

        if (step) {
          const artifacts = JSON.parse(step.artifacts_json) as Record<string, unknown>;
          const fresh = getState(jobId);
          setStepArtifacts(jobId, "thumb", {
            ...artifacts,
            custom: true,
            source,
            path: fresh.thumbPath ?? null,
            jpg: fresh.thumbJpg ?? null,
          });

          /*
           * Принесена картинка і є відповіддю людини на цьому кроці, тож удруге
           * питати нема про що: `interacted` знімає паузу «підтвердіть», якою
           * крок у режимі «підтвердити» спинився б після роботи.
           */
          setStepInteracted(jobId, "thumb");

          /*
           * А от стан рухаємо лише в того кроку, який уже стоїть і чекає.
           *
           * Крок, до якого прогін ще не дійшов, лишається `pending`: перевести
           * його зараз у `waiting` означало б спинити задачу на озвучці — автомат
           * спиняє ВЕСЬ прогін, побачивши паузу на будь-якому кроці попереду.
           * Дійде — `isDone` побачить файл на диску й пропустить крок.
           */
          if (step.status === "awaiting_input" || step.status === "failed") {
            setStepStatus(jobId, "thumb", "waiting");
          }
        }

        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Замітки до задачі.
     *
     * Окремо від журналу: журнал пише конвеєр і він про минуле, а замітка — про
     * те, що треба не забути. Прогін іде годинами, і за цей час «у другому акті
     * голос глитає закінчення» встигає забутись.
     *
     * Картинка тут не прикраса, а найкоротший спосіб сказати те саме: показати
     * кадр швидше, ніж описати його словами. Файли лягають під
     * `out/notes/<задача>` — там їх знайде і `/api/file`, і прибирання.
     *
     * Приймає і JSON (сам текст), і multipart (текст із картинками) — тим
     * самим маршрутом і з тієї ж причини, що й правка сцен: замітка й знімки до
     * неї безглузді поодинці, а два запити лишали б картинку без замітки.
     */
    "/api/jobs/:id/notes": {
      POST: async (req) => {
        const jobId = req.params.id;
        if (!getJob(jobId)) return bad("немає такої задачі", 404);

        const multipart = (req.headers.get("content-type") ?? "").includes("multipart/form-data");
        const form = multipart ? await req.formData().catch(() => null) : null;
        if (multipart && !form) return bad("не вдалось розібрати форму");

        const raw = form ? form.get("text") : ((await req.json()) as { text?: unknown }).text;
        const text = typeof raw === "string" ? raw.trim() : "";
        if (text.length > 4000) return bad("замітка довша за 4000 символів");

        const picked = (form?.getAll("shot") ?? []).filter(
          (f): f is File => f instanceof File && f.size > 0,
        );
        if (picked.length > NOTE_SHOTS_MAX) {
          return bad(`за раз можна додати ${NOTE_SHOTS_MAX} картинок`);
        }
        // Порожня замітка без картинок — це натиснута кнопка й нічого більше.
        if (!text && picked.length === 0) return bad("напишіть замітку або додайте картинку");

        for (const file of picked) {
          const ext = path.extname(file.name).toLowerCase();
          if (!IMAGE_EXTS.includes(ext)) return bad(`картинка має бути ${IMAGE_EXTS.join(", ")}`);
          if (file.size > 25_000_000) return bad(`${file.name}: більша за 25 МБ`);
        }

        /*
         * Тека названа за ідентифікатором задачі, а не за slug.
         *
         * Slug з'являється аж на кроці сценарію, а замітку лишають і до нього —
         * зокрема саме тоді, коли задача ще стоїть у черзі й про неї є що
         * сказати наперед.
         */
        const dir = path.join(videoApp.out, "notes", jobId);
        const shots: string[] = [];

        try {
          if (picked.length) await mkdir(dir, { recursive: true });
          for (const [i, file] of picked.entries()) {
            const ext = path.extname(file.name).toLowerCase();
            const target = path.join(dir, `note-${Date.now()}-${i + 1}${ext}`);
            await Bun.write(target, file);
            shots.push(target);
          }
        } catch (error) {
          return bad(error instanceof Error ? error.message : String(error));
        }

        addNote(jobId, text, shots);
        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Прибрати замітку разом із її картинками.
     *
     * Файли стираються, а не лишаються на диску, як у решти прибирань: знімок
     * до замітки більше ніде не використовується, і без неї він просто займає
     * місце, якого ніхто вже не знайде.
     */
    "/api/jobs/:id/notes/:noteId": {
      DELETE: async (req) => {
        const jobId = req.params.id;
        if (!getJob(jobId)) return bad("немає такої задачі", 404);

        const removed: JobNote | null = deleteNote(jobId, req.params.noteId);
        if (!removed) return bad("немає такої замітки", 404);

        for (const shot of removed.shots) {
          // Файл міг зникнути й раніше — це не привід не прибрати рядок.
          await unlink(shot).catch(() => {});
        }

        publishStateChange(jobId);
        return json(jobPayload(jobId));
      },
    },

    "/api/jobs/:id/cancel": {
      POST: (req) => {
        cancel(req.params.id);
        return json(jobPayload(req.params.id));
      },
    },

    /**
     * Продовжити зупинену задачу — з того самого місця.
     *
     * Пара до `/cancel`, і без неї та кнопка була пасткою. Зупинена задача
     * лишається зі станом `cancelled`, а її крок повертається в `pending` — без
     * помітки, бо спиняли не його, а весь прогін. Через це кнопка «продовжити»
     * в рядку кроку (вона для `failed`) не з'являлась, і єдиним виходом
     * лишався «перезапустити», тобто викинути зроблене: годину озвучки,
     * написану композицію, відрендерене відео.
     *
     * Тут не скидається нічого. Задача просто стає в чергу, а далі `isDone`
     * кожного кроку сам розбирається за файлами, що доробити, а що пропустити,
     * — той самий механізм, яким прогін переживає перезапуск сервера.
     */
    "/api/jobs/:id/resume": {
      POST: (req) => {
        const jobId = req.params.id;
        const job = getJob(jobId);
        if (!job) return bad("немає такої задачі", 404);
        if (job.status === "done") return bad("задача вже пройдена", 409);
        // Слот один: те, що вже в роботі або в черзі, дійде саме.
        if (inFlight(jobId)) return bad("задача вже в черзі — почнеться сама", 409);

        /*
         * Мітку ліміту знімаємо: далі задачу веде людина.
         *
         * Інакше вартовий підняв би її ще раз через годину — уже після того, як
         * її продовжили руками, — і два прогони боролись би за один слот.
         */
        clearLimit(jobId);

        publish(jobId, null, "продовжую з того місця, де спинились");
        enqueue(jobId);
        return json(jobPayload(jobId));
      },
    },

    /**
     * Обірвати крок, який працює просто зараз.
     *
     * Окремо від `/cancel` навмисно. «Зупинити задачу» — це про всю задачу, і
     * крок після неї повертається в чергу без сліду. Тут же спиняють ОДНУ
     * роботу — озвучку, що зависла, рендер із поламаною сценою, — і крок має
     * лишитись із поміткою й кнопками «продовжити» та «перезапустити», а не
     * мовчки вдати, що нічого не було.
     *
     * Задача при цьому однаково виходить із черги: слот на сервері один, тож
     * обірваний крок — це обірваний прогін, і продовжується він натисканням.
     */
    "/api/jobs/:id/steps/:key/stop": {
      POST: (req) => {
        const jobId = req.params.id;
        const key = req.params.key as StepKey;
        if (!STEP_KEYS.includes(key)) return bad("невідомий крок");

        const step = getStep(jobId, key);
        if (!step) return bad("немає такого кроку", 404);
        if (step.status !== "running") return bad(`крок у стані «${step.status}», зупиняти нічого`);

        /*
         * Черга сказала, що вбивати нічого. Отже, рядок у `running` лишився від
         * процесу, якого вже немає — сервер перезапустили посеред кроку. Помітку
         * все одно ставимо тут: інакше кнопка на такому кроці нічого не робила б.
         *
         * Коли ж процес живий, статус виставить `runJob`, коли обрив долетить до
         * кроку: писати його звідси наввипередки означало б показати «зупинено»
         * ще до того, як воно справді зупинилось.
         */
        if (!stopStep(jobId, key)) {
          publish(jobId, key, `${STEP_TITLES[key]}: ${STOPPED_BY_HAND}`, "warn");
          setStepStatus(jobId, key, "failed", STOPPED_BY_HAND);
          cancel(jobId);
        }

        return json(jobPayload(jobId));
      },
    },

    /**
     * Повернутись до кроку, на якому спинились, — з того самого місця.
     *
     * Стоїть поруч із `/retry`, і це два різні наміри. Перезапуск ВИКИДАЄ
     * зроблене: скидає крок і все, що за ним, ставить `redo` — і жене наново з
     * чистого аркуша. Тут же задача просто вертається в чергу, а що вже лежить
     * на диску, лишається лежати. Для озвучки, обірваної на сороковому шматку з
     * п'ятдесяти, різниця — півгодини роботи відеокарти.
     *
     * Тому маршрут нічого не скидає, а лише знімає з кроку помітку про обрив.
     * `redo` не чіпається навмисно: далі `isDone` кожного кроку сам розбереться
     * за файлами, що доробити, а що пропустити, — це той самий механізм, яким
     * задача переживає перезапуск сервера.
     *
     * Помилка кроку сюди теж підходить, хоч кнопку й ставили заради ручного
     * обриву: обірвалась мережа на сороковому шматку — причина інша, а рішення
     * те саме, і викидати зроблене немає за що.
     */
    "/api/jobs/:id/steps/:key/resume": {
      POST: (req) => {
        const jobId = req.params.id;
        const key = req.params.key as StepKey;
        if (!STEP_KEYS.includes(key)) return bad("невідомий крок");
        if (!getJob(jobId)) return bad("немає такої задачі", 404);

        const step = getStep(jobId, key);
        if (!step) return bad("немає такого кроку", 404);
        if (step.status !== "failed") {
          return bad(`крок у стані «${step.status}», продовжувати нічого`);
        }
        // Слот один: задача, що вже в роботі або в черзі, дійде сюди сама.
        if (inFlight(jobId)) return bad("задача вже в черзі — крок почнеться сам", 409);

        setStepStatus(jobId, key, "pending");
        publish(jobId, key, `${STEP_TITLES[key]}: продовжую з цього місця`);
        enqueue(jobId);
        return json(jobPayload(jobId));
      },
    },

    "/api/jobs/:id/steps/:key": {
      PATCH: async (req) => {
        const key = req.params.key as StepKey;
        if (!STEP_KEYS.includes(key)) return bad("невідомий крок");
        const body = (await req.json()) as { mode?: StepMode };
        if (body.mode !== "auto" && body.mode !== "confirm") return bad("режим auto або confirm");

        setStepMode(req.params.id, key, body.mode);
        publishStateChange(req.params.id);
        return json(jobPayload(req.params.id));
      },
    },

    "/api/studio": {
      GET: async () => json(await studioStatus()),
      POST: async (req) => {
        const body = (await req.json().catch(() => ({}))) as { slug?: string };
        try {
          return json({ running: true, url: await startStudio(body.slug) });
        } catch (err) {
          return bad((err as Error).message, 409);
        }
      },
      DELETE: () => {
        stopStudio();
        return json({ running: false, url: studioUrl() });
      },
    },

    // Стрічки лежать у ~/.claude, а не в керованих проєктах, тож `isReadable`
    // тут не годиться. Єдиний ключ — «цей ідентифікатор є в нашій базі»; без
    // цієї перевірки ендпоінт читав би будь-який файл чужої сесії.
    "/api/sessions/:sid": async (req) => {
      const sid = req.params.sid;
      if (!isKnownSession(sid)) return bad("невідома сесія", 403);

      const params = new URL(req.url).searchParams;
      const before = params.get("before");
      const page = await readSession(sid, {
        before: before === null ? undefined : Number(before),
        limit: Number(params.get("limit") ?? 400),
      });

      return page ? json(page) : bad("стрічку не знайдено на диску", 404);
    },

    "/api/sessions/:sid/raw": async (req) => {
      const sid = req.params.sid;
      if (!isKnownSession(sid)) return bad("невідома сесія", 403);

      const file = await locateSession(sid);
      if (!file) return bad("стрічку не знайдено на диску", 404);
      return new Response(Bun.file(file), {
        headers: { "content-type": "application/x-ndjson" },
      });
    },

    /**
     * Файл із диска: кадр, звук, готове відео.
     *
     * `w` просить зменшену копію — нею живуть плитки кадрів, яким оригінал у
     * два мегабайти не потрібен (див. `previews.ts`).
     *
     * `v` у посиланні означає «це саме та версія файлу»: інтерфейс підставляє
     * туди час завершення кроку, тож адреса змінюється рівно тоді, коли крок
     * перезняли. Через це такий файл можна віддати назавжди — і шістнадцять
     * кадрів перестають їхати по мережі щоразу, коли відкривають задачу.
     * Решта віддається з міткою: браузер питає, чи не змінилось, і на
     * незмінному отримує порожню відповідь замість чотирьохсот мегабайтів.
     */
    "/api/file": async (req) => {
      const params = new URL(req.url).searchParams;
      const target = params.get("path");
      if (!target) return bad("потрібен параметр path");
      if (!isReadable(target)) return bad("шлях поза межами керованих проєктів", 403);

      const width = previewWidth(params.get("w"));
      const source = width ? ((await preview(target, width)) ?? target) : target;

      const file = Bun.file(source);
      if (!(await file.exists())) return bad("немає такого файлу", 404);

      const info = await file.stat();
      const tag = `"${Math.round(info.mtimeMs).toString(36)}-${info.size.toString(36)}"`;
      const cache = params.has("v")
        ? "public, max-age=31536000, immutable"
        : "public, max-age=0, must-revalidate";

      /*
       * Питання «чи не змінилось» не ставлять посеред перемотки: там браузер
       * просить шматок файлу, і порожня відповідь на це означала б програвач,
       * який мовчить. Тому при `range` віддаємо файл — Bun сам поріже.
       */
      if (!req.headers.get("range") && req.headers.get("if-none-match") === tag) {
        return new Response(null, { status: 304, headers: { etag: tag, "cache-control": cache } });
      }

      return new Response(file, { headers: { etag: tag, "cache-control": cache } });
    },
  },

  error(err) {
    console.error(err);
    return json({ error: err.message }, 500);
  },
});

const problems = assertProjects();
if (problems.length) {
  console.error("⚠️  проблеми з оточенням:");
  for (const p of problems) console.error("   " + p);
}

resumeInterrupted();
watchLimits();
closeInterruptedSweeps();
watchTrends();
seedSources();
closeInterruptedNewsSweeps();
watchNews();

console.log(`yt-content-builder → http://localhost:${server.port}`);
