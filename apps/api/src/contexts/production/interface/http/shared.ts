import path from "node:path";
import type { Request } from "express";
import type { Upload } from "../../../../platform/upload";
import { musicProject, thumbRefsDir, ttsProject } from "../../../../platform/config";
import { knownAppRoots } from "../../application/video-apps";
import {
  getJob,
  getState,
  listJobs,
  listNotes,
  listSteps,
  type Job,
  type JobState,
} from "../../infrastructure/persistence/jobs.repository";
import { currentJob, queued, slotOf } from "../../application/queue";
import { CardRules, PublishingBridge } from "../../../publishing/public-api";
import { refsOf } from "../../domain/refs";
import { fileTime } from "../../../../platform/files";
import { estimateJob } from "../../application/estimate";

/**
 * Помічники, якими жив `server.ts`.
 *
 * Перенесені дослівно: це форма відповідей, яку читає інтерфейс, і будь-яка
 * «покращена» дрібниця тут — це зламаний екран. Коли контексти переїдуть у
 * `contexts/*`, кожен із цих помічників стане запитом свого контексту.
 */


/** Скільки картинок має сенс в одній замітці. Більше — це вже галерея. */
/** Текст помилки, хай там що прилетіло: контролери показують саме його. */
export const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const NOTE_SHOTS_MAX = 6;



/*
 * Теки, з яких `/api/file` погоджується щось віддати.
 *
 * Відео-аппи всіх каналів, два керовані проєкти моделей — і тека еталонів
 * мініатюр. Вона лежить у самому оркестраторі, а не в чужому проєкті, тож без
 * окремого рядка сторінка не показала б жодної з картинок, які сама ж туди й
 * поклала.
 *
 * Аппи рахуються щоразу: нову заводять у роботі, і її кадри мають
 * показуватись без перезапуску сервера.
 */
const readableRoots = (): string[] =>
  [...knownAppRoots(), ttsProject.root, musicProject.root, thumbRefsDir].map((p) =>
    path.resolve(p).toLowerCase(),
  );

export function isReadable(file: string): boolean {
  const resolved = path.resolve(file).toLowerCase();
  return readableRoots().some((root) => resolved === root || resolved.startsWith(root + path.sep));
}

/**
 * Картка публікації до того, як крок до неї дійшов.
 *
 * Панель публікації відкрита наперед — назву, опис, теги й годину виходу
 * заповнюють задовго до готового відео. Але артефакти пише сам крок, і до
 * першого його запуску їх немає взагалі: панелі не було б що показати.
 *
 * Тому картка тут не зберігається, а складається — з того самого `PublishingBridge.cards.of`, за
 * яким її збере й крок.
 *
 * `chaptersReady` — чи є вже таймкоди. Опис із розділами пишеться по секціях
 * начитки, а вони з'являються разом із `timeline.csv` після озвучки.
 *
 * Канал теж береться свіжим, а не з артефактів: крок записав той, що був на
 * момент його проходу, а відео з тих пір могли перевести на інший, або згода
 * каналу могла протухнути. З тієї ж причини картка складається наново, доки
 * відео не поїхало: каналу могли змінити пошту для опису, і показувати
 * треба ту, з якою відео поїде. Поїхало — картка лишається такою, якою пішла.
 *
 * A/B-тест теж свіжий: набір живе в сховищі публікації, і позначку «запущено»
 * чи підсумок туди пишуть без кроку. До вивантаження замість набору — кадри,
 * відібрані в тест на кроці мініатюри: їх видно поруч із назвами B і C.
 */
export function publishPreview(
  job: Job,
  state: JobState,
  artifacts: Record<string, unknown>,
): Record<string, unknown> {
  const chaptersReady = Boolean(state.timelineCsv || state.acts?.length);
  const channel = PublishingBridge.channels.channelOf(job.channel_id);
  const live = { channel, connected: channel?.state === "ok" };

  if (artifacts.card && state.publishVideoId) {
    return { ...artifacts, ...live, chaptersReady, abTest: PublishingBridge.abTests.of(state.publishVideoId) };
  }

  const card = PublishingBridge.cards.of(job, state);
  // Мініатюра — зі стану, а не з артефактів: після проходу кроку її могли
  // поміняти на кроці мініатюри, а в картці має стояти та, що поїде.
  const jpg = state.thumbJpg ?? state.thumbPath ?? null;
  const at = jpg ? fileTime(jpg) : 0;

  return {
    ...artifacts,
    ...live,
    card,
    thumb: { path: state.thumbPath ?? null, jpg, ready: at > 0, at },
    titleIdeas: state.publishTitleIdeas ?? [],
    testThumbs: state.thumbTest ?? [],
    problems: CardRules.problems(card),
    chaptersReady,
  };
}

/**
 * Крок мініатюри — з міткою версії головного файлу.
 *
 * Шлях `thumb.png` сталий, а файл за ним переписують: обмін із варіантом
 * тесту, своя картинка, інший кадр серії. Час зміни файлу й є його версією —
 * без неї браузер показував би вчорашню картинку під тим самим посиланням.
 */
function thumbPreview(state: JobState, artifacts: Record<string, unknown>): Record<string, unknown> {
  return { ...artifacts, at: state.thumbPath ? fileTime(state.thumbPath) : 0 };
}

export function jobPayload(id: string) {
  const job = getJob(id);
  if (!job) return null;

  const steps = listSteps(id);
  const state = getState(id);
  // Пройдене не входить у «лишилось» — саме ця різниця й цікавить того, хто
  // дивиться на картку посеред прогону.
  const done = new Set(
    steps.filter((s) => s.status === "done" || s.status === "skipped").map((s) => s.key),
  );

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
        artifacts:
          s.key === "publish"
            ? publishPreview(job, state, artifacts)
            : s.key === "thumb"
              ? thumbPreview(state, artifacts)
              : artifacts,
      };
    }),
    estimate: estimateJob(job, state, done),
    /** Замітки до відео — те, що написала людина, а не конвеєр. */
    notes: listNotes(id),
    /** Смуга й місце в ній; `null` — задача не стоїть у жодній черзі. */
    queue: slotOf(id),
  };
}

/** Скільки тексту чернетки лишається в підписі. Далі це вже не підпис, а цитата. */
const DRAFT_HINT_LIMIT = 160;

/**
 * Чим підписати чернетку в списку.
 *
 * Читається захищено: у тілі рівно те, що надіслала форма, і покладатись на її
 * поля тут не можна.
 */
export function draftLabels(body: Record<string, unknown>) {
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
 * Прогноз рахується тільки для живих задач: у завершеної «лишилось» — нуль за
 * визначенням, а кожен виклик обходить усі минулі прогони.
 */
export function jobSummary(job: Job) {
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
    thumb: state.thumbJpg ?? state.thumbPath ?? state.thumbCandidates?.[state.thumbPick ?? 0] ?? null,
    /*
     * Ключ кешу для картинки: шлях до мініатюри сталий, а файл за ним
     * перемальовується.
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
    steps: steps.map((s) => ({ key: s.key, status: s.status, mode: s.mode, error: s.error })),
    /** Місце в черзі: «у черзі» в кожній зі смуг означає різне очікування. */
    queue: slotOf(job.id),
  };
}

/**
 * Що конвеєр робить із однією задачею просто зараз.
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
   * крок, що впав. Останнім — перший ще не зроблений крок: у задачі, яка тільки
   * стоїть у черзі, не працює ніщо.
   */
  const busy =
    steps.find((s) => s.status === "running") ??
    steps.find((s) => s.status === "waiting" || s.status === "awaiting_input") ??
    steps.find((s) => s.status === "failed") ??
    steps.find((s) => s.status === "pending") ??
    null;

  const stat = busy ? est.steps.find((s) => s.key === busy.key) : undefined;

  /*
   * Скільки крок працює на мить відповіді. `worked_ms` — це минулі заходи
   * (перезапуск сервера, повтор після зриву), а поточний захід — від мітки.
   */
  const ranMs =
    busy === null
      ? 0
      : busy.worked_ms + (busy.status === "running" && busy.started_at ? now - busy.started_at : 0);

  /*
   * «Лишилось» — без уже відпрацьованого. Нижче нуля не опускаємо: крок, який
   * переріс медіану, — це «ось-ось», а не «мало б скінчитись годину тому».
   */
  const leftSec = est.leftSec === null ? null : Math.max(0, Math.round(est.leftSec - ranMs / 1000));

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
 * один, паралельно не йде нічого, тож черга справді додається.
 *
 * Задачі, що спинились на людині, у суму не входять: вони не рухаються самі й
 * тримають не слот, а увагу.
 */
export function pulse() {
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
