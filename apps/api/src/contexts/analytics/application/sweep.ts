import { config } from "../../../platform/config";
import { logger } from "../../../platform/logging";
import {
  channelBrief,
  liveChannels,
  quotaOfChannel,
  recentUploads,
  videoFacts,
  youtubeStatus,
  YouTubeError,
  type VideoFacts,
} from "../../publishing/public-api";
import type { AnalyticsSweepResult } from "@ycb/contracts";
import { listJobs } from "../../production/public-api";
import { parseChapters } from "../domain/chapters";
import { localDay } from "../domain/stats";
import { deepDue, deepSync, startDeepSync } from "./deep-sync";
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
 *
 * КАНАЛІВ КІЛЬКА. Кожен обходиться окремо й своїм ключем: приховані й
 * заплановані відео в плейлисті завантажень бачить лише власник. Квота ж у
 * всіх одна — три одиниці на канал за обхід.
 */

const DAY_MS = 86_400_000;

/** Які канали зараз обходяться і відколи — це саме показує сторінка, поки обхід іде. */
const running = new Map<string, number>();
let timer: NodeJS.Timeout | null = null;

export type SweepState = { running: boolean; startedAt: number | null };

export const sweepState = (channelId: string | null): SweepState => {
  const at = channelId ? running.get(channelId) : undefined;
  return { running: at !== undefined, startedAt: at ?? null };
};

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
export async function sweep(channelId?: string | null, signal?: AbortSignal): Promise<SweepResult> {
  const status = await youtubeStatus();
  const channel = channelId ? status.channels.find((c) => c.id === channelId) : status.channel;
  if (!channel) throw new Error("канал не підключено — зробіть це в налаштуваннях");
  if (channel.state === "off") {
    throw new Error(`«${channel.title}» від'єднано — підключіть його знову в налаштуваннях`);
  }
  if (channel.state === "broken") {
    throw new Error(`«${channel.title}»: ${channel.problem ?? "згода не діє"}`);
  }
  if (running.has(channel.id)) throw new Error("оновлення вже йде");

  running.set(channel.id, Date.now());
  // Квота проєкту цього каналу: у каналу може бути власний проєкт Google Cloud.
  const before = quotaOfChannel(channel.id).spent;
  // Ключем самого каналу: чужим приховані відео в його плейлисті не видно.
  const via = { channel: channel.id, note: `аналітика: ${channel.title}` };

  try {
    const brief = await channelBrief(channel.id, signal, via);
    if (!brief) throw new Error("YouTube не впізнав підключений канал");

    const ids = await recentUploads(brief.uploads, signal, via);
    const facts: VideoFacts[] = ids.length ? await videoFacts(ids, signal, via) : [];

    const at = Date.now();
    const day = localDay(at);

    const chapters = new Map(facts.map((f) => [f.id, parseChapters(f.description, f.durationSec)]));
    saveVideos(channel.id, facts, ourVideos(), chapters, at);
    dropMissing(channel.id, facts.map((f) => f.id));
    saveVideoDays(day, at, facts);

    /*
     * Перегляди каналу беремо в самого каналу, а не сумуємо по відео: у сумі
     * не було б того, що лежить за межами першої сторінки завантажень, і
     * підсумок мовчки розходився б із тим, що показує YouTube.
     */
    saveChannelDay({
      channelId: channel.id,
      day,
      ts: at,
      subs: brief.subs,
      views: brief.views ?? facts.reduce((sum, f) => sum + f.views, 0),
      videoCount: brief.videoCount ?? facts.length,
    });

    const keep = config.analytics?.historyDays ?? 400;
    pruneDays(localDay(at - keep * DAY_MS));

    return { videos: facts.length, units: quotaOfChannel(channel.id).spent - before, at };
  } finally {
    running.delete(channel.id);
  }
}

/**
 * Кнопка «оновити»: зняти лічильники й почати забирати аналітику.
 *
 * Лічильники — за секунду, і відповідь чекає на них: їхню відмову («квота
 * скінчилась») людина має побачити одразу. Аналітика — довше, до хвилини
 * вперше, тож вона йде у фоні, а сторінка показує, що саме зараз забирається.
 * Іде вона й тоді, коли лічильники не знялись: квота Data API до неї
 * стосунку не має.
 */
export async function refresh(channelId?: string | null): Promise<AnalyticsSweepResult> {
  const status = await youtubeStatus();
  const channel = (channelId ? status.channels.find((c) => c.id === channelId) : status.channel) ?? null;

  try {
    const result = await sweep(channel?.id ?? channelId);
    return { ...result, deep: startDeepSync(channel) };
  } catch (error) {
    startDeepSync(channel);
    throw error;
  }
}

// ── сам собі розклад ────────────────────────────────────────────────────────

/** Як часто перевіряти, чи не час іти. Сам обхід від цього не залежить. */
const TICK_MS = 15 * 60_000;

const everyHours = (): number => config.analytics?.sweepHours ?? 0;

/** Коли піде наступне автоматичне оновлення каналу. `null` — автоматичного немає. */
export function nextSweepAt(channelId: string): number | null {
  const hours = everyHours();
  if (hours <= 0) return null;

  const last = lastChannelDay(channelId);
  if (!last) return Date.now();
  return last.ts + hours * 3_600_000;
}

/** Обхід уже йде по колу — наступна чверть години його не наздоганяє. */
let ticking = false;

/**
 * Обійти ті канали, яким настав час.
 *
 * По черзі, а не разом: три одиниці на канал — дрібниця, але десять каналів
 * одночасно — це десять паралельних запитів у Google з одного застосунку, і
 * саме так і виглядає те, що він потім обмежує.
 */
async function tick() {
  if (ticking) return;
  ticking = true;
  try {
    for (const id of liveChannels()) {
      const at = nextSweepAt(id);
      if (at === null || running.has(id)) continue;
      if (Date.now() >= at) await sweep(id).catch(quiet);
      // Аналітика — своїм розкладом: Google рахує її раз на добу. Не кидає.
      if (deepDue(id)) await deepSync(id);
    }
  } finally {
    ticking = false;
  }
}

/*
 * У журнал іде лише несподіване. «Канал не підключено» — це стан речей, а не
 * подія: писати про нього щочверть години означало б засипати журнал тим, що
 * людина й так бачить на екрані.
 */
function quiet(error: unknown) {
  if (error instanceof YouTubeError && error.reason === "quotaExceeded") return;
  if (error instanceof Error && error.message.includes("не підключено")) return;
  logger.warn(`аналітика каналу не оновилась: ${String(error)}`, "Analytics");
}

export function watchChannel() {
  if (timer) return;
  timer = setInterval(() => void tick(), TICK_MS);
  timer.unref?.();
}
