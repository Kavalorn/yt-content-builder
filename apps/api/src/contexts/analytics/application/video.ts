import type { AnalyticsRetention, AnalyticsVideoDetail } from "@ycb/contracts";
import { youtubeStatus } from "../../publishing/public-api";
import { daysBetween, youtubeDay } from "../domain/days";
import { LAUNCH_DAYS, launchOf, peersOf, type VideoDaily } from "../domain/launch";
import { aboveTypical, dropsOf, watchAt, type RetentionPoint } from "../domain/retention";
import { trafficOf, type SliceRow } from "../domain/slices";
import { dayBefore } from "../domain/stats";
import { MONTHLY_AFTER_DAYS, monthly, seriesOf } from "../domain/totals";
import { channelStatsBounds, slicesOf, syncOf } from "../infrastructure/channel/deep-store";
import {
  chaptersOf,
  getVideo,
  lastChannelDay,
  listVideos,
  videosOnDay,
} from "../infrastructure/channel/store";
import { deepOf } from "./deep-state";
import { channelDeep, paceOf, released, videosOf } from "./videos";

/**
 * Сторінка одного відео: старт проти типового, утримання з розділами, звідки
 * приходять, числа по днях від виходу.
 *
 * Як і дошка каналу, мережі не чіпає: усе це вже забрало завантаження
 * аналітики. `null` — такого відео серед наших немає.
 */

export async function videoDetail(videoId: string): Promise<AnalyticsVideoDetail | null> {
  const row = getVideo(videoId);
  if (!row?.channelId) return null;

  const now = Date.now();
  const id = row.channelId;
  const channel = (await youtubeStatus()).channels.find((c) => c.id === id) ?? null;
  const deep = deepOf(channel, now);
  const { last: through } = channelStatsBounds(id);

  const rows = listVideos(id);
  const last = lastChannelDay(id);
  const sync = syncOf(id);
  const reachCover = { from: sync?.reachFrom ?? null, to: sync?.reachTo ?? null };
  const store = channelDeep(id);

  const all = videosOf(rows, {
    now,
    through,
    range: null,
    reachCover,
    deep: store,
    yesterday: last ? videosOnDay(dayBefore(last.day)) : new Map(),
    pace: paceOf(rows, now),
  });
  const video = all.find((v) => v.id === videoId)!;

  const published = youtubeDay(row.publishedAt);
  const stats = store.stats.get(videoId) ?? [];
  const has = through !== null && stats.length > 0 && published <= through;

  const daily = (r: typeof row): VideoDaily => ({
    id: r.id,
    publishDay: youtubeDay(r.publishedAt),
    views: new Map((store.stats.get(r.id) ?? []).map((s) => [s.day, s.views])),
  });
  const target = daily(row);
  // Ті самі десять попередніх, що й у таблиці: «старт ×1,8» там і тут — одне число.
  const peers = peersOf(target, rows.filter((r) => released(r, now)).map(daily));

  const traffic = slicesOf(id, videoId);
  const rowsOf = (kind: string) => traffic.get(`${kind}:all`)?.rows as SliceRow[] | undefined;

  const days = has ? seriesOf(published, through, stats, store.reach.get(videoId) ?? [], reachCover) : [];
  const bucket = has && daysBetween(published, through) + 1 > MONTHLY_AFTER_DAYS ? "month" : "day";

  return {
    video,
    channel,
    deep,
    series: bucket === "month" ? monthly(days) : days,
    bucket,
    launch: has ? launchOf(target, peers, through, LAUNCH_DAYS) : null,
    retention: retentionOf(store.retention.get(videoId), row.durationSec, chaptersOf(row)),
    traffic: trafficOf({
      sources: rowsOf("sources"),
      search: rowsOf("search"),
      external: rowsOf("external"),
    }),
  };
}

/** Крива утримання разом із тим, що з неї варто сказати словами. */
function retentionOf(
  slice: { fetchedAt: number; rows: unknown[] } | undefined,
  durationSec: number,
  chapters: { at: number; title: string }[],
): AnalyticsRetention | null {
  const points = (slice?.rows ?? []) as RetentionPoint[];
  if (!slice || points.length === 0) return null;

  return {
    points,
    chapters,
    hold30: watchAt(points, 30, durationSec),
    drops: dropsOf(points, durationSec, chapters),
    aboveTypical: aboveTypical(points),
    fetchedAt: slice.fetchedAt,
  };
}
