import { config } from "../../../platform/config";
import { logger } from "../../../platform/logging";
import {
  channelBrief,
  quotaState,
  readTokens,
  recentUploads,
  videoFacts,
  YouTubeError,
  type VideoFacts,
} from "../../publishing/public-api";
import { listJobs } from "../../production/public-api";
import { localDay } from "../domain/stats";
import {
  dropMissing,
  lastChannelDay,
  pruneDays,
  saveChannelDay,
  saveVideoDays,
  saveVideos,
} from "../infrastructure/channel/store";

/**
 * Обхід власного каналу: зняти числа й записати їх у сьогоднішній день.
 *
 * Три запити, три одиниці квоти з десяти тисяч на добу: канал, список
 * завантажень, статистика пачкою. Дорогого `search.list` тут немає з тієї ж
 * причини, що й у розвідці, — він коштує сотню й переглядів усе одно не
 * віддає.
 *
 * СКІЛЬКИ ВІДЕО. Одна сторінка плейлиста завантажень — п'ятдесят найсвіжіших.
 * Каналу, який знімає щотижня, цього вистачить на рік; коли стане мало,
 * додасться друга сторінка ще за одну одиницю. Починати з посторінкового
 * обходу заради шістнадцяти відео було б вигадуванням роботи наперед.
 */

const DAY_MS = 86_400_000;

/** Що зараз відбувається — це саме показує сторінка, поки обхід іде. */
const state: { running: boolean; at: number | null; timer: NodeJS.Timeout | null } = {
  running: false,
  at: null,
  timer: null,
};

export type SweepState = { running: boolean; startedAt: number | null };

export const sweepState = (): SweepState => ({ running: state.running, startedAt: state.at });

export type SweepResult = {
  videos: number;
  units: number;
  /** Мить, якою знято числа. */
  at: number;
};

/**
 * Які відео зробив цей конвеєр.
 *
 * Читається зі стану задач, бо саме туди крок публікації записує id відео.
 * Потрібно це рівно для одного рядка на екрані — «це наше» — але рядок того
 * вартий: на одній таблиці видно, чи виходить у конвеєра краще, ніж виходило
 * руками.
 */
function ourVideos(): Map<string, string> {
  const ours = new Map<string, string>();

  for (const job of listJobs()) {
    try {
      const state = JSON.parse(job.state_json) as { publishVideoId?: string };
      if (state.publishVideoId) ours.set(state.publishVideoId, job.id);
    } catch {
      // Пошкоджений стан однієї задачі не має зривати обхід каналу: без цієї
      // прив'язки відео просто не буде позначене нашим.
    }
  }

  return ours;
}

/**
 * Зняти числа каналу просто зараз.
 *
 * Кидає, а не мовчить: цю функцію смикають кнопкою, і людина має побачити
 * причину — «канал не підключено», «квота скінчилась» — а не порожній екран.
 */
export async function sweep(signal?: AbortSignal): Promise<SweepResult> {
  if (state.running) throw new Error("оновлення вже йде");

  const channelId = readTokens()?.channelId;
  if (!channelId) throw new Error("канал не підключено — зробіть це в налаштуваннях");

  state.running = true;
  state.at = Date.now();
  const before = quotaState().spent;

  try {
    const brief = await channelBrief(channelId, signal);
    if (!brief) throw new Error("YouTube не впізнав підключений канал");

    const ids = await recentUploads(brief.uploads, signal);
    const facts: VideoFacts[] = ids.length ? await videoFacts(ids, signal) : [];

    const at = Date.now();
    const day = localDay(at);

    saveVideos(facts, ourVideos(), at);
    dropMissing(facts.map((f) => f.id));
    saveVideoDays(day, at, facts);

    /*
     * Перегляди каналу беремо в самого каналу, а не сумуємо по відео: у сумі
     * не було б того, що лежить за межами першої сторінки завантажень, і
     * підсумок мовчки розходився б із тим, що показує YouTube.
     */
    saveChannelDay({
      day,
      ts: at,
      subs: brief.subs,
      views: brief.views ?? facts.reduce((sum, f) => sum + f.views, 0),
      videoCount: brief.videoCount ?? facts.length,
    });

    const keep = config.analytics?.historyDays ?? 400;
    pruneDays(localDay(at - keep * DAY_MS));

    return { videos: facts.length, units: quotaState().spent - before, at };
  } finally {
    state.running = false;
    state.at = null;
  }
}

// ── сам собі розклад ────────────────────────────────────────────────────────

/** Як часто перевіряти, чи не час іти. Сам обхід від цього не залежить. */
const TICK_MS = 15 * 60_000;

const everyHours = (): number => config.analytics?.sweepHours ?? 0;

/** Коли піде наступне автоматичне оновлення. `null` — автоматичного немає. */
export function nextSweepAt(): number | null {
  const hours = everyHours();
  if (hours <= 0) return null;

  const last = lastChannelDay();
  if (!last) return Date.now();
  return last.ts + hours * 3_600_000;
}

function tick() {
  const at = nextSweepAt();
  if (at === null || Date.now() < at || state.running) return;

  void sweep().catch((error: unknown) => {
    /*
     * У журнал іде лише несподіване. «Канал не підключено» — це стан речей, а
     * не подія: писати про нього щочверть години означало б засипати журнал
     * тим, що людина й так бачить на екрані.
     */
    if (error instanceof YouTubeError && error.reason === "quotaExceeded") return;
    if (error instanceof Error && error.message.includes("не підключено")) return;
    logger.warn(`аналітика каналу не оновилась: ${String(error)}`, "Analytics");
  });
}

export function watchChannel() {
  if (state.timer) return;
  state.timer = setInterval(tick, TICK_MS);
  state.timer.unref?.();
}
