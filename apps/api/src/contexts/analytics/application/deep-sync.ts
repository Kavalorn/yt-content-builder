import { ANALYTICS_PERIODS, type YouTubeChannel } from "@ycb/contracts";
import { logger } from "../../../platform/logging";
import { affordableFor, videoFacts, youtubeStatus } from "../../publishing/public-api";
import { addDays, rangeOf, youtubeDay } from "../domain/days";
import { describe } from "../domain/failure";
import { reportDay, parseReachCsv } from "../domain/reach";
import type { SliceRow } from "../domain/slices";
import type { DayStats } from "../domain/totals";
import { analyticsReport, maybe, num, type Row } from "../infrastructure/google/analytics-api";
import { GoogleFailure } from "../infrastructure/google/request";
import {
  createJob,
  downloadReport,
  listJobs,
  listReports,
  REACH_REPORT,
} from "../infrastructure/google/reporting-api";
import {
  channelStatsBounds,
  lastVideoStatsDay,
  patchSync,
  replaceReachDay,
  retentionsOf,
  saveChannelStats,
  saveSlice,
  saveVideoStats,
  slicesOf,
  syncOf,
  type Slice,
} from "../infrastructure/channel/deep-store";
import { listVideos, type VideoRow } from "../infrastructure/channel/store";

/**
 * Аналітика вглиб: забрати з Google усе, що він знає про канал, і покласти до
 * себе.
 *
 * Сторінка потім рахує лише над покладеним і в мережу не ходить. Забирається
 * все одразу, а не на вимогу: Google оновлює ці числа раз на добу, і питати
 * те саме щоразу, як відкрили сторінку, означало б чекати секунди заради
 * відповіді, яка не змінилась.
 *
 * ЩО Й КОЛИ. Перше завантаження бере історію від дня виходу найстаршого відео
 * — десятки запитів, до хвилини. Далі — лише свіже: останній тиждень днів
 * (Google уточнює їх ще кілька днів) і розклади, коли в Google з'явився новий
 * день. Порядок — від того, що людина побачить першим: канал за днями, потім
 * відео, потім розклади; сторінка показує прогрес і вже забране.
 *
 * ПОКАЗИ — окремо й окремою долею: їх віддає Reporting API, і його відмова не
 * має зривати решту.
 */

const DAY_MS = 86_400_000;

/**
 * Як часто забирати самому.
 *
 * Google рахує аналітику раз на добу, тож двічі на добу — з запасом, щоб
 * свіжий день з'являвся в межах пів доби від того, як його порахували.
 */
const EVERY_MS = 12 * 3_600_000;

/** Скільки останніх днів перепитувати: Google уточнює свіжі числа ще кілька днів. */
const REVISE_DAYS = 7;

/** Скільки запитів іде паралельно. Більше — і Google починає просити ходити рідше. */
const PARALLEL = 3;

const METRICS = [
  "views",
  "estimatedMinutesWatched",
  "averageViewDuration",
  "averageViewPercentage",
  "subscribersGained",
  "subscribersLost",
  "likes",
  "comments",
  "shares",
].join(",");

/** Відсотки Google → частка. */
const share = (value: Row[string] | undefined): number | null => {
  const n = maybe(value);
  return n === null ? null : n / 100;
};

const statsOf = (row: Row): DayStats => ({
  day: String(row.day),
  views: num(row.views),
  minutes: num(row.estimatedMinutesWatched),
  avgViewSec: maybe(row.averageViewDuration),
  avgViewPct: share(row.averageViewPercentage),
  subsGained: num(row.subscribersGained),
  subsLost: num(row.subscribersLost),
  likes: num(row.likes),
  comments: num(row.comments),
  shares: num(row.shares),
});

// ── розклади: що питати і як читати ─────────────────────────────────────────

type Kind = {
  key: string;
  query: Record<string, string>;
  /** Фільтр виду — окремо, бо до нього додається ще й фільтр відео. */
  filter?: string;
  read: (row: Row) => unknown;
};

const views = (row: Row) => ({ views: num(row.views), minutes: num(row.estimatedMinutesWatched) });

/** Деталі одного джерела: пошукові запити, сайти, сусідні відео — по 25 найбільших. */
const detail = (key: string, source: string): Kind => ({
  key,
  query: {
    dimensions: "insightTrafficSourceDetail",
    metrics: "views,estimatedMinutesWatched",
    sort: "-views",
    maxResults: "25",
  },
  filter: `insightTrafficSourceType==${source}`,
  read: (row): SliceRow => ({ key: String(row.insightTrafficSourceDetail), ...views(row) }),
});

const KINDS: Record<string, Kind> = {
  sources: {
    key: "sources",
    query: { dimensions: "insightTrafficSourceType", metrics: "views,estimatedMinutesWatched" },
    read: (row): SliceRow => ({ key: String(row.insightTrafficSourceType), ...views(row) }),
  },
  search: detail("search", "YT_SEARCH"),
  external: detail("external", "EXT_URL"),
  suggested: detail("suggested", "RELATED_VIDEO"),
  countries: {
    key: "countries",
    query: {
      dimensions: "country",
      metrics: "views,estimatedMinutesWatched,averageViewPercentage",
      sort: "-views",
      maxResults: "50",
    },
    read: (row): SliceRow => ({
      key: String(row.country),
      ...views(row),
      avgViewPct: share(row.averageViewPercentage),
    }),
  },
  demographics: {
    key: "demographics",
    query: { dimensions: "ageGroup,gender", metrics: "viewerPercentage" },
    read: (row) => ({
      age: String(row.ageGroup),
      gender: String(row.gender),
      share: num(row.viewerPercentage) / 100,
    }),
  },
  devices: {
    key: "devices",
    query: { dimensions: "deviceType", metrics: "views,estimatedMinutesWatched" },
    read: (row): SliceRow => ({ key: String(row.deviceType), ...views(row) }),
  },
  subscribed: {
    key: "subscribed",
    query: { dimensions: "subscribedStatus", metrics: "views,estimatedMinutesWatched,averageViewPercentage" },
    read: (row): SliceRow => ({
      key: String(row.subscribedStatus),
      ...views(row),
      avgViewPct: share(row.averageViewPercentage),
    }),
  },
};

/** Розклади каналу — на кожен проміжок. */
const CHANNEL_KINDS = Object.values(KINDS);

/** Розклади відео — за весь його час: звідки на нього приходять. */
const VIDEO_KINDS = [KINDS.sources!, KINDS.search!, KINDS.external!];

/**
 * Розклад застарів: інший проміжок (у Google з'явився новий день) або давно
 * не перепитували — Google уточнює й старі числа.
 */
const stale = (slice: Slice<unknown> | undefined, from: string, to: string, now: number): boolean =>
  !slice || slice.startDay !== from || slice.endDay !== to || now - slice.fetchedAt > 3 * DAY_MS;

// ── стан ────────────────────────────────────────────────────────────────────

type Run = { startedAt: number; progress: string | null };

/** Які канали зараз завантажуються — і що саме. */
const runs = new Map<string, Run>();

export const deepRun = (channelId: string): Run | null => runs.get(channelId) ?? null;

const say = (channelId: string, progress: string) => {
  const run = runs.get(channelId);
  if (run) run.progress = progress;
};

/** Чи пора забирати самому: ніколи не пробували або минуло пів доби. */
export function deepDue(channelId: string, now = Date.now()): boolean {
  const attempt = syncOf(channelId)?.attemptAt;
  return !attempt || now - attempt >= EVERY_MS;
}

/**
 * Почати завантаження й не чекати. `false` — не почалось: уже йде, канал не
 * на ходу або згода без аналітики (про останнє скаже сторінка).
 */
export function startDeepSync(channel: YouTubeChannel | null): boolean {
  if (!channel || channel.state !== "ok" || !channel.canAnalyze || runs.has(channel.id)) return false;
  void deepSync(channel.id);
  return true;
}

// ── завантаження ────────────────────────────────────────────────────────────

/**
 * Забрати все, що пора, для одного каналу.
 *
 * Не кидає: і з кнопки, і з розкладу воно йде у фоні, і причину відмови
 * людина має побачити на сторінці, а не в журналі. Тому причина записується
 * в стан каналу.
 */
export async function deepSync(channelId: string): Promise<void> {
  if (runs.has(channelId)) return;

  const channel = (await youtubeStatus()).channels.find((c) => c.id === channelId);
  if (!channel || channel.state !== "ok") return;
  if (!channel.canAnalyze) {
    patchSync(channelId, { needs: "consent", problem: null, enableUrl: null });
    return;
  }

  runs.set(channelId, { startedAt: Date.now(), progress: "канал за днями" });
  patchSync(channelId, { attemptAt: Date.now() });

  try {
    try {
      await pullAnalytics(channelId);
      patchSync(channelId, { syncedAt: Date.now(), problem: null, needs: null, enableUrl: null });
    } catch (error) {
      remember(channelId, error, "analytics");
    }

    try {
      say(channelId, "покази й CTR");
      await pullReach(channelId);
      patchSync(channelId, { reachProblem: null, reachNeeds: null, reachEnableUrl: null });
    } catch (error) {
      remember(channelId, error, "reach");
    }
  } finally {
    runs.delete(channelId);
  }
}

/** Записати відмову так, щоб сторінка сказала, що робити. */
function remember(channelId: string, error: unknown, which: "analytics" | "reach") {
  const service = which === "analytics" ? "YouTube Analytics API" : "YouTube Reporting API";

  let problem: string;
  let needs: string | null = null;
  let enableUrl: string | null = null;

  if (error instanceof GoogleFailure) {
    problem = describe(error.kind, service, error.message);
    if (error.kind === "api" || error.kind === "consent") needs = error.kind;
    if (error.kind === "api") enableUrl = error.enableUrl;
    // Несподіване — у журнал: відомі причини людина й так бачить на сторінці.
    if (error.kind === "other") logger.warn(`${service}, канал ${channelId}: ${error.message}`, "Analytics");
  } else {
    problem = error instanceof Error ? error.message : String(error);
    logger.warn(`${service}, канал ${channelId}: ${problem}`, "Analytics");
  }

  patchSync(
    channelId,
    which === "analytics"
      ? { problem, needs, enableUrl }
      : { reachProblem: problem, reachNeeds: needs, reachEnableUrl: enableUrl },
  );
}

/**
 * Паралельно, але не більше `size` разом.
 *
 * Перша відмова зупиняє роздачу нових: якщо Google сказав «API вимкнено», ще
 * сорок запитів почують те саме.
 */
async function pool<T>(items: T[], size: number, work: (item: T, index: number) => Promise<void>) {
  let next = 0;
  let failed = false;
  const lane = async () => {
    while (!failed && next < items.length) {
      const index = next++;
      try {
        await work(items[index]!, index);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, lane));
}

/** Відео, яке вже вийшло: у запланованого чисел ще немає й бути не може. */
const released = (video: VideoRow, now: number) =>
  video.publishedAt <= now && !(video.scheduledAt && video.scheduledAt > now);

async function pullAnalytics(channelId: string) {
  const now = Date.now();
  const today = youtubeDay(now);
  const videos = listVideos(channelId).filter((v) => released(v, now));
  const earliest = videos.length
    ? youtubeDay(Math.min(...videos.map((v) => v.publishedAt)))
    : addDays(today, -365);

  // ── канал за днями ────────────────────────────────────────────────────────
  const known = channelStatsBounds(channelId);
  const full = !syncOf(channelId)?.syncedAt || !known.last;
  const days = await analyticsReport(channelId, {
    startDate: full ? earliest : addDays(known.last!, -REVISE_DAYS),
    endDate: today,
    metrics: METRICS,
    dimensions: "day",
    sort: "day",
  });
  saveChannelStats(channelId, days.map(statsOf));

  const { first: since, last: through } = channelStatsBounds(channelId);
  patchSync(channelId, { through });
  // Google ще не порахував жодного дня — розкладати нема що.
  if (!since || !through) return;

  // ── кожне відео за днями ──────────────────────────────────────────────────
  await pool(videos, PARALLEL, async (video, i) => {
    say(channelId, `відео за днями: ${i + 1} з ${videos.length}`);
    const published = youtubeDay(video.publishedAt);
    const last = full ? null : lastVideoStatsDay(video.id);
    const start = last && addDays(last, -REVISE_DAYS) > published ? addDays(last, -REVISE_DAYS) : published;
    if (start > today) return;

    const rows = await analyticsReport(channelId, {
      startDate: start,
      endDate: today,
      metrics: METRICS,
      dimensions: "day",
      filters: `video==${video.id}`,
      sort: "day",
    });
    saveVideoStats(channelId, video.id, rows.map(statsOf));
  });

  // ── розклади каналу: на кожен проміжок ────────────────────────────────────
  const existing = slicesOf(channelId);
  const channelJobs = ANALYTICS_PERIODS.flatMap((period) => {
    const range = rangeOf(period, through, since);
    return CHANNEL_KINDS.filter((kind) =>
      stale(existing.get(`${kind.key}:${period}`), range.from, range.to, now),
    ).map((kind) => ({ kind, period, range }));
  });

  const titles = new Map(listVideos(channelId).map((v) => [v.id, v.title]));
  await pool(channelJobs, PARALLEL, async ({ kind, period, range }, i) => {
    say(channelId, `джерела й аудиторія: ${i + 1} з ${channelJobs.length}`);
    const rows = await fetchKind(channelId, kind, range.from, range.to, null);
    const named = kind.key === "suggested" ? await nameVideos(channelId, rows as SliceRow[], titles) : rows;
    saveSlice(channelId, "", kind.key, period, {
      startDay: range.from,
      endDay: range.to,
      fetchedAt: Date.now(),
      rows: named,
    });
  });

  // ── утримання кожного відео ───────────────────────────────────────────────
  const retentions = retentionsOf(channelId);
  const curves = videos.filter((v) => v.durationSec > 0 && retentionDue(retentions.get(v.id), v, now));
  await pool(curves, PARALLEL, async (video, i) => {
    say(channelId, `утримання: ${i + 1} з ${curves.length}`);
    const published = youtubeDay(video.publishedAt);
    const rows = await analyticsReport(channelId, {
      startDate: published,
      endDate: today,
      metrics: "audienceWatchRatio,relativeRetentionPerformance",
      dimensions: "elapsedVideoTimeRatio",
      filters: `video==${video.id}`,
    });
    saveSlice(channelId, video.id, "retention", "all", {
      startDay: published,
      endDay: through,
      fetchedAt: Date.now(),
      rows: rows
        .map((row) => ({
          at: num(row.elapsedVideoTimeRatio),
          watch: num(row.audienceWatchRatio),
          relative: maybe(row.relativeRetentionPerformance),
        }))
        .sort((a, b) => a.at - b.at),
    });
  });

  // ── звідки приходять на кожне відео — за весь його час ────────────────────
  const videoJobs = videos.flatMap((video) => {
    const published = youtubeDay(video.publishedAt);
    if (published > through) return [];
    const own = slicesOf(channelId, video.id);
    return VIDEO_KINDS.filter((kind) => stale(own.get(`${kind.key}:all`), published, through, now)).map(
      (kind) => ({ video, kind, published }),
    );
  });
  await pool(videoJobs, PARALLEL, async ({ video, kind, published }, i) => {
    say(channelId, `джерела відео: ${i + 1} з ${videoJobs.length}`);
    const rows = await fetchKind(channelId, kind, published, through, video.id);
    saveSlice(channelId, video.id, kind.key, "all", {
      startDay: published,
      endDay: through,
      fetchedAt: Date.now(),
      rows,
    });
  });
}

/**
 * Утримання застаріло.
 *
 * Молоде відео — двічі на добу: його крива ще рухається. Старе — раз на три
 * дні: сотня переглядів за тиждень її вже не зсуне.
 */
function retentionDue(slice: Slice<unknown> | undefined, video: VideoRow, now: number): boolean {
  if (!slice) return true;
  const young = now - video.publishedAt < 14 * DAY_MS;
  return now - slice.fetchedAt > (young ? DAY_MS / 2 : 3 * DAY_MS);
}

async function fetchKind(
  channelId: string,
  kind: Kind,
  from: string,
  to: string,
  video: string | null,
): Promise<unknown[]> {
  const filters = [video ? `video==${video}` : null, kind.filter ?? null].filter(Boolean).join(";");
  const rows = await analyticsReport(channelId, {
    startDate: from,
    endDate: to,
    ...kind.query,
    ...(filters ? { filters } : {}),
  });
  return rows.map(kind.read);
}

/**
 * Назви відео, поруч із якими нас рекомендують.
 *
 * Google віддає лише id. Свої назви відомі й так; чужі питаються в Data API —
 * одна одиниця квоти на п'ятдесят відео, і лише тоді, коли квоти вистачає, не
 * чіпаючи відкладеного під публікацію. Не вистачило — лишиться id і посилання.
 */
async function nameVideos(
  channelId: string,
  rows: SliceRow[],
  titles: Map<string, string>,
): Promise<SliceRow[]> {
  const unknown = rows.map((r) => r.key).filter((id) => !titles.has(id));
  if (unknown.length > 0 && affordableFor(channelId, Math.ceil(unknown.length / 50))) {
    try {
      const facts = await videoFacts(unknown, undefined, { channel: channelId, note: "аналітика: назви відео" });
      for (const fact of facts) titles.set(fact.id, fact.title);
    } catch {
      // Назви — прикраса до рядка, а не його суть: без них лишається посилання.
    }
  }
  return rows.map((row) => ({ ...row, title: titles.get(row.key) ?? null }));
}

/**
 * Покази й CTR: завести щоденний звіт, якщо його ще немає, і забрати нові.
 *
 * Звіт — одна доба, і доба замінюється цілком: Google буває перераховує старі
 * дні, і тоді звіт за той самий день приходить удруге, уже правильніший.
 */
async function pullReach(channelId: string) {
  const sync = syncOf(channelId);
  let job = sync?.reachJob ?? null;

  if (!job) {
    const known = (await listJobs(channelId)).find((j) => j.reportTypeId === REACH_REPORT);
    const made = known ?? (await createJob(channelId, REACH_REPORT, "yt-content-builder: покази й CTR"));
    job = made.id;
    patchSync(channelId, { reachJob: made.id, reachJobAt: Date.parse(made.createTime ?? "") || Date.now() });
  }

  let reports;
  try {
    reports = await listReports(channelId, job, sync?.reachAfter);
  } catch (error) {
    // Задачу прибрали з боку Google — наступного разу заведемо нову.
    if (error instanceof GoogleFailure && error.kind === "missing") {
      patchSync(channelId, { reachJob: null, reachJobAt: null, reachAfter: null });
    }
    throw error;
  }

  const after = sync?.reachAfter ? Date.parse(sync.reachAfter) : 0;
  const fresh = reports
    .filter((r) => Date.parse(r.createTime) > after)
    .sort((a, b) => Date.parse(a.createTime) - Date.parse(b.createTime));

  let from = sync?.reachFrom ?? null;
  let to = sync?.reachTo ?? null;
  for (const [i, report] of fresh.entries()) {
    say(channelId, `покази й CTR: звіт ${i + 1} з ${fresh.length}`);
    // Доба — за самим звітом, а не за датою в рядках: звіт покриває рівно одну добу.
    const day = reportDay(report.startTime);
    const rows = parseReachCsv(await downloadReport(channelId, report.downloadUrl));
    replaceReachDay(
      channelId,
      day,
      rows.map(({ videoId, impressions, ctr }) => ({ videoId, impressions, ctr })),
    );

    from = !from || day < from ? day : from;
    to = !to || day > to ? day : to;
    patchSync(channelId, { reachAfter: report.createTime, reachFrom: from, reachTo: to });
  }
}
