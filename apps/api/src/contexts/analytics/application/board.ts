import type { AnalyticsBoard, AnalyticsPeriod, YouTubeChannel } from "@ycb/contracts";
import { youtubeStatus } from "../../publishing/public-api";
import { overlap, rangeOf, youtubeDay } from "../domain/days";
import { audienceOf, trafficOf, type DemographicRow, type SliceRow } from "../domain/slices";
import { dayBefore, growth, localDay } from "../domain/stats";
import { MONTHLY_AFTER_DAYS, monthly, seriesOf, totalsOf } from "../domain/totals";
import {
  channelReach,
  channelStats,
  channelStatsBounds,
  slicesOf,
  syncOf,
} from "../infrastructure/channel/deep-store";
import {
  channelHistory,
  lastChannelDay,
  listVideos,
  videosOnDay,
} from "../infrastructure/channel/store";
import { deepOf } from "./deep-state";
import { nextSweepAt, sweepState } from "./sweep";
import { channelDeep, paceOf, released, videosOf } from "./videos";

/**
 * Усе, що показує сторінка аналітики, — одним запитом.
 *
 * Мережі тут немає: це підрахунок над тим, що вже принесли обхід лічильників і
 * завантаження аналітики. Сторінку можна відкривати скільки завгодно разів, не
 * витрачаючи ні квоти, ні часу.
 *
 * Числа рахуються тут, а не в браузері, з тієї ж причини, що й у розвідці:
 * правило «що вважати вдалим відео» має бути одне, і жити воно має поруч із
 * даними, а не в компоненті.
 */

const DAY_MS = 86_400_000;

/**
 * Скільки днів знімків лічильників віддавати кривій.
 *
 * Вона потрібна, поки аналітики немає: з аналітикою історія каналу приходить
 * від Google від першого дня, і ця крива — лише запасний шлях.
 */
const WINDOW_DAYS = 90;

/**
 * Дошка каналу — названого або, без імені, обраного.
 *
 * Від'єднаний канал теж показується: його історія нікуди не ділась, і
 * подивитись на неї можна без ключа. Не можна лише забрати нові числа.
 */
export async function board(
  channelId?: string | null,
  period: AnalyticsPeriod = "28",
): Promise<AnalyticsBoard> {
  const now = Date.now();
  const status = await youtubeStatus();
  const channel = channelId
    ? (status.channels.find((c) => c.id === channelId) ?? null)
    : status.channel;
  const id = channel?.id ?? "";

  // ── лічильники: що зараз ──────────────────────────────────────────────────
  const rows = channel ? listVideos(id) : [];
  const last = channel ? lastChannelDay(id) : null;
  const sweep = sweepState(channel?.id ?? null);

  /*
   * Учорашній знімок — база для «за добу». Саме вчорашній, а не попередній
   * обхід: обходи трапляються нерівно, і різниця між двома сусідніми могла б
   * означати і дві години, і два дні.
   */
  const yesterday = last ? videosOnDay(dayBefore(last.day)) : new Map();
  const history = channel ? channelHistory(id, localDay(now - WINDOW_DAYS * DAY_MS)) : [];
  const dayBeforeLast = last ? history.find((h) => h.day === dayBefore(last.day)) : undefined;

  const pace = paceOf(rows, now);

  // ── аналітика: що сталось ─────────────────────────────────────────────────
  const deep = deepOf(channel, now);
  const { first: since, last: through } = channel ? channelStatsBounds(id) : { first: null, last: null };
  const range = since && through ? rangeOf(period, through, since) : null;

  const sync = channel ? syncOf(id) : null;
  const reachCover = { from: sync?.reachFrom ?? null, to: sync?.reachTo ?? null };

  const totalsIn = (from: string, to: string) =>
    totalsOf(channelStats(id, from, to), {
      rows: channelReach(id, from, to),
      days: overlap({ from, to }, reachCover),
    });
  // Довгий проміжок — місяцями: див. `MONTHLY_AFTER_DAYS`.
  const bucket = range && range.days > MONTHLY_AFTER_DAYS ? "month" : "day";
  const seriesIn = (from: string, to: string) => {
    const days = seriesOf(from, to, channelStats(id, from, to), channelReach(id, from, to), reachCover);
    return bucket === "month" ? monthly(days) : days;
  };

  const slices = range ? slicesOf(id) : new Map();
  const slice = <T>(kind: string) =>
    range ? (slices.get(`${kind}:${range.period}`)?.rows as T[] | undefined) : undefined;

  const ready = channel !== null && channel.state === "ok";

  return {
    ready,
    note: note(channel, rows.length, last !== null, through !== null),
    channel,
    sweep: { running: sweep.running, startedAt: sweep.startedAt, at: last?.ts ?? null },
    nextAt: ready ? nextSweepAt(id) : null,
    live: {
      subs: last?.subs ?? null,
      subsDay: growth(last?.subs ?? null, dayBeforeLast?.subs),
      views: last?.views ?? 0,
      viewsDay: growth(last?.views ?? null, dayBeforeLast?.views),
      videos: last?.videoCount ?? rows.length,
    },
    history: history.map((h) => ({ day: h.day, subs: h.subs, views: h.views })),
    deep,
    range,
    totals: range ? totalsIn(range.from, range.to) : null,
    prevTotals: range?.prev ? totalsIn(range.prev.from, range.prev.to) : null,
    series: range ? seriesIn(range.from, range.to) : [],
    prevSeries: range?.prev ? seriesIn(range.prev.from, range.prev.to) : [],
    bucket,
    uploads: range
      ? rows
          .filter((r) => released(r, now))
          .map((r) => ({ id: r.id, title: r.title, day: youtubeDay(r.publishedAt) }))
          .filter((u) => u.day >= range.from && u.day <= range.to)
          .sort((a, b) => a.day.localeCompare(b.day))
      : [],
    videos: channel
      ? videosOf(rows, {
          now,
          through,
          range,
          reachCover,
          deep: channelDeep(id),
          yesterday,
          pace,
        })
      : [],
    traffic: trafficOf({
      sources: slice<SliceRow>("sources"),
      search: slice<SliceRow>("search"),
      external: slice<SliceRow>("external"),
      suggested: slice<SliceRow>("suggested"),
    }),
    audience: audienceOf({
      countries: slice<SliceRow>("countries"),
      demographics: slice<DemographicRow>("demographics"),
      devices: slice<SliceRow>("devices"),
      subscribed: slice<SliceRow>("subscribed"),
    }),
    pace,
  };
}

/**
 * Чому на екрані порожньо або чому лічильники не свіжіють — сказане словами, а
 * не порожнім місцем. Про аналітику окремо каже `deep.note`.
 */
function note(
  channel: YouTubeChannel | null,
  videos: number,
  swept: boolean,
  analyzed: boolean,
): string | null {
  if (!channel) return "канал не підключено — зробіть це в налаштуваннях";
  if (channel.state === "off") {
    return swept || analyzed
      ? "канал від'єднано — видно те, що встигли зібрати; нові числа з'являться після підключення"
      : "канал від'єднано — підключіть його в налаштуваннях";
  }
  if (channel.state === "broken") {
    return `${channel.problem ?? "згода каналу не діє"} — нові числа з'являться після перепідключення`;
  }
  if (!swept && !analyzed) return "чисел ще немає: натисніть «оновити», і канал прочитається";
  if (swept && videos === 0) return "на каналі немає жодного відео";
  return null;
}
