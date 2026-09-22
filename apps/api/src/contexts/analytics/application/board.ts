import type { AnalyticsBoard, AnalyticsVideo } from "@ycb/contracts";
import { videoStudioUrl, videoUrl, youtubeStatus } from "../../publishing/public-api";
import { dayBefore, growth, localDay, median, outlier, perDay, rate } from "../domain/stats";
import {
  channelHistory,
  lastChannelDay,
  listVideos,
  videosOnDay,
  type VideoRow,
} from "../infrastructure/channel/store";
import { nextSweepAt, sweepState } from "./sweep";

/**
 * Усе, що показує сторінка аналітики, — одним запитом.
 *
 * Мережі тут немає: це підрахунок над тим, що вже приніс обхід. Через це
 * сторінку можна відкривати скільки завгодно разів, не витрачаючи ні квоти, ні
 * часу, а кнопка «оновити» лишається свідомою дією.
 *
 * Числа рахуються тут, а не в браузері, з тієї ж причини, що й у розвідці:
 * правило «що вважати вдалим відео» має бути одне, і жити воно має поруч із
 * даними, а не в компоненті.
 */

const DAY_MS = 86_400_000;

/**
 * Скільки днів історії віддавати графіку.
 *
 * Не вся, що є: крива на чотириста точок у смузі завширшки з екран перестає
 * бути кривою. Глибше дивляться інакше — і для цього знадобиться вибір
 * проміжку, якого поки ніхто не просив.
 */
const WINDOW_DAYS = 90;

/**
 * З якого віку відео йде в медіану каналу.
 *
 * Те саме міркування, що й у трендах: медіана — це «скільки набирає типове
 * відео цього каналу», і рахувати її разом зі вчорашнім означає занизити базу
 * рівно на те, що воно ще не встигло набрати.
 */
const MATURE_DAYS = 21;

function videoOf(row: VideoRow, now: number, pace: number | null, before: number | null) {
  const speed = perDay(row.views, row.publishedAt, now);

  return {
    id: row.id,
    title: row.title,
    thumb: row.thumb,
    publishedAt: row.publishedAt,
    durationSec: row.durationSec,
    views: row.views,
    likes: row.likes,
    comments: row.comments,
    perDay: speed,
    dayViews: growth(row.views, before),
    likeRate: rate(row.likes, row.views),
    commentRate: rate(row.comments, row.views),
    outlier: outlier(speed, pace),
    jobId: row.jobId,
    url: videoUrl(row.id),
    studioUrl: videoStudioUrl(row.id),
  } satisfies AnalyticsVideo;
}

export async function board(): Promise<AnalyticsBoard> {
  const now = Date.now();
  const status = await youtubeStatus();
  const rows = listVideos();
  const last = lastChannelDay();
  const sweep = sweepState();

  /*
   * Учорашній знімок — база для «за добу». Саме вчорашній, а не попередній
   * обхід: обходи трапляються нерівно, і різниця між двома сусідніми могла б
   * означати і дві години, і два дні. Доба — єдиний проміжок, який на екрані
   * можна назвати словом.
   */
  const yesterday = last ? videosOnDay(dayBefore(last.day)) : new Map();
  const history = channelHistory(localDay(now - WINDOW_DAYS * DAY_MS));

  /*
   * Темп типового відео каналу — те, з чим порівнюється кожне. Беруться лише
   * дозрілі: свіже відео ще набирає, і, потрапивши в медіану, воно занижувало б
   * планку саме тоді, коли на неї найцікавіше дивитись.
   */
  const mature = rows.filter((r) => now - r.publishedAt >= MATURE_DAYS * DAY_MS);
  const pace = median(mature.map((r) => perDay(r.views, r.publishedAt, now)));

  const videos = rows.map((row) =>
    videoOf(row, now, pace, yesterday.get(row.id)?.views ?? null),
  );

  const dayBeforeLast = last ? history.find((h) => h.day === dayBefore(last.day)) : undefined;

  return {
    ready: status.connected,
    note: note(status.connected, rows.length, last !== null),
    channel: status.channel,
    sweep: { running: sweep.running, startedAt: sweep.startedAt, at: last?.ts ?? null },
    nextAt: nextSweepAt(),
    totals: {
      subs: last?.subs ?? null,
      subsDay: growth(last?.subs ?? null, dayBeforeLast?.subs),
      views: last?.views ?? 0,
      viewsDay: growth(last?.views ?? null, dayBeforeLast?.views),
      videos: last?.videoCount ?? rows.length,
    },
    /** Медіанний темп каналу — планка, з якою порівнюється кожне відео. */
    pace,
    since: history[0]?.day ?? null,
    history: history.map((h) => ({ day: h.day, subs: h.subs, views: h.views })),
    videos,
    /** Скільки днів історії вже є. Графік на одній точці — не графік. */
    days: history.length,
  };
}

/** Чому на екрані порожньо — сказане словами, а не порожнім місцем. */
function note(connected: boolean, videos: number, swept: boolean): string | null {
  if (!connected) return "канал не підключено — зробіть це в налаштуваннях";
  if (!swept) return "чисел ще немає: натисніть «оновити», і канал прочитається";
  if (videos === 0) return "на каналі немає жодного відео";
  return null;
}
