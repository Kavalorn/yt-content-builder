import { and, asc, eq, gte, lte, max, min, sql } from "drizzle-orm";
import { db } from "../../../../platform/database/connection";
import {
  analyticsChannelDays,
  analyticsReachDays,
  analyticsSlices,
  analyticsSync,
  analyticsVideoDays,
} from "../persistence/schema";
import type { DayStats, ReachStats } from "../../domain/totals";

/**
 * Пам'ять аналітики вглиб: те, що віддав YouTube Analytics і Reporting API.
 *
 * Лише читання й запис. Що з цього рахувати й як — у `domain/`: правила
 * міняються, дивлячись на екран, а міняти їх у файлі з запитами означало б
 * ризикувати даними на кожній спробі.
 *
 * Запис дня — перезапис: Google уточнює числа кількох останніх днів, і
 * свіжіша відповідь завжди правдивіша за попередню.
 */

const channelColumns = {
  day: analyticsChannelDays.day,
  views: analyticsChannelDays.views,
  minutes: analyticsChannelDays.minutes,
  avgViewSec: analyticsChannelDays.avgViewSec,
  avgViewPct: analyticsChannelDays.avgViewPct,
  subsGained: analyticsChannelDays.subsGained,
  subsLost: analyticsChannelDays.subsLost,
  likes: analyticsChannelDays.likes,
  comments: analyticsChannelDays.comments,
  shares: analyticsChannelDays.shares,
};

const videoColumns = {
  day: analyticsVideoDays.day,
  views: analyticsVideoDays.views,
  minutes: analyticsVideoDays.minutes,
  avgViewSec: analyticsVideoDays.avgViewSec,
  avgViewPct: analyticsVideoDays.avgViewPct,
  subsGained: analyticsVideoDays.subsGained,
  subsLost: analyticsVideoDays.subsLost,
  likes: analyticsVideoDays.likes,
  comments: analyticsVideoDays.comments,
  shares: analyticsVideoDays.shares,
};

const overwrite = {
  views: sql`excluded.views`,
  minutes: sql`excluded.minutes`,
  avgViewSec: sql`excluded.avg_view_sec`,
  avgViewPct: sql`excluded.avg_view_pct`,
  subsGained: sql`excluded.subs_gained`,
  subsLost: sql`excluded.subs_lost`,
  likes: sql`excluded.likes`,
  comments: sql`excluded.comments`,
  shares: sql`excluded.shares`,
};

// ── канал за днями ──────────────────────────────────────────────────────────

export function saveChannelStats(channelId: string, rows: DayStats[]) {
  db.transaction((tx) => {
    for (const row of rows) {
      tx.insert(analyticsChannelDays)
        .values({ channelId, ...row })
        .onConflictDoUpdate({ target: [analyticsChannelDays.channelId, analyticsChannelDays.day], set: overwrite })
        .run();
    }
  });
}

export const channelStats = (channelId: string, from: string, to: string): DayStats[] =>
  db
    .select(channelColumns)
    .from(analyticsChannelDays)
    .where(
      and(
        eq(analyticsChannelDays.channelId, channelId),
        gte(analyticsChannelDays.day, from),
        lte(analyticsChannelDays.day, to),
      ),
    )
    .orderBy(asc(analyticsChannelDays.day))
    .all();

/** Перший і останній день історії каналу. */
export function channelStatsBounds(channelId: string): { first: string | null; last: string | null } {
  const row = db
    .select({ first: min(analyticsChannelDays.day), last: max(analyticsChannelDays.day) })
    .from(analyticsChannelDays)
    .where(eq(analyticsChannelDays.channelId, channelId))
    .get();
  return { first: row?.first ?? null, last: row?.last ?? null };
}

// ── відео за днями ──────────────────────────────────────────────────────────

export function saveVideoStats(channelId: string, videoId: string, rows: DayStats[]) {
  db.transaction((tx) => {
    for (const row of rows) {
      tx.insert(analyticsVideoDays)
        .values({ channelId, videoId, ...row })
        .onConflictDoUpdate({ target: [analyticsVideoDays.videoId, analyticsVideoDays.day], set: overwrite })
        .run();
    }
  });
}

export type VideoDayStats = DayStats & { videoId: string };

/** Усі дні всіх відео каналу. Десятки тисяч рядків навіть за роки — одним запитом. */
export const channelVideoStats = (channelId: string): VideoDayStats[] =>
  db
    .select({ videoId: analyticsVideoDays.videoId, ...videoColumns })
    .from(analyticsVideoDays)
    .where(eq(analyticsVideoDays.channelId, channelId))
    .all();

export const videoStats = (videoId: string): DayStats[] =>
  db
    .select(videoColumns)
    .from(analyticsVideoDays)
    .where(eq(analyticsVideoDays.videoId, videoId))
    .orderBy(asc(analyticsVideoDays.day))
    .all();

export const lastVideoStatsDay = (videoId: string): string | null =>
  db
    .select({ last: max(analyticsVideoDays.day) })
    .from(analyticsVideoDays)
    .where(eq(analyticsVideoDays.videoId, videoId))
    .get()?.last ?? null;

// ── покази ──────────────────────────────────────────────────────────────────

/**
 * Записати добу звіту про покази.
 *
 * Доба замінюється цілком, а не доповнюється: перерахований звіт за той самий
 * день може не мати рядка відео, яке вже прибрали, — і старий рядок лишився б
 * висіти з показами, яких не було.
 */
export function replaceReachDay(
  channelId: string,
  day: string,
  rows: { videoId: string; impressions: number; ctr: number }[],
) {
  db.transaction((tx) => {
    tx.delete(analyticsReachDays)
      .where(and(eq(analyticsReachDays.channelId, channelId), eq(analyticsReachDays.day, day)))
      .run();
    for (const row of rows) {
      tx.insert(analyticsReachDays)
        .values({ channelId, day, ...row })
        .onConflictDoUpdate({
          target: [analyticsReachDays.videoId, analyticsReachDays.day],
          set: { channelId, impressions: sql`excluded.impressions`, ctr: sql`excluded.ctr` },
        })
        .run();
    }
  });
}

const clicks = sql<number>`sum(${analyticsReachDays.impressions} * ${analyticsReachDays.ctr})`;
const impressions = sql<number>`sum(${analyticsReachDays.impressions})`;

/** Покази каналу по днях. */
export const channelReach = (channelId: string, from: string, to: string): ReachStats[] =>
  db
    .select({ day: analyticsReachDays.day, impressions, clicks })
    .from(analyticsReachDays)
    .where(
      and(
        eq(analyticsReachDays.channelId, channelId),
        gte(analyticsReachDays.day, from),
        lte(analyticsReachDays.day, to),
      ),
    )
    .groupBy(analyticsReachDays.day)
    .all()
    .map((r) => ({ day: r.day, impressions: Number(r.impressions) || 0, clicks: Number(r.clicks) || 0 }));

export type VideoReach = ReachStats & { videoId: string };

/** Покази всіх відео каналу по днях. */
export const channelVideoReach = (channelId: string): VideoReach[] =>
  db
    .select({
      videoId: analyticsReachDays.videoId,
      day: analyticsReachDays.day,
      impressions: analyticsReachDays.impressions,
      clicks: sql<number>`${analyticsReachDays.impressions} * ${analyticsReachDays.ctr}`,
    })
    .from(analyticsReachDays)
    .where(eq(analyticsReachDays.channelId, channelId))
    .all();

// ── розклади ────────────────────────────────────────────────────────────────

export type Slice<T> = { startDay: string; endDay: string; fetchedAt: number; rows: T[] };

export function saveSlice(
  channelId: string,
  videoId: string,
  kind: string,
  period: string,
  slice: Slice<unknown>,
) {
  const values = {
    channelId,
    videoId,
    kind,
    period,
    startDay: slice.startDay,
    endDay: slice.endDay,
    fetchedAt: slice.fetchedAt,
    rowsJson: JSON.stringify(slice.rows),
  };
  db.insert(analyticsSlices)
    .values(values)
    .onConflictDoUpdate({
      target: [analyticsSlices.channelId, analyticsSlices.videoId, analyticsSlices.kind, analyticsSlices.period],
      set: {
        startDay: values.startDay,
        endDay: values.endDay,
        fetchedAt: values.fetchedAt,
        rowsJson: values.rowsJson,
      },
    })
    .run();
}

/**
 * Усі розклади каналу чи відео — ключем `вид:проміжок`.
 *
 * Зіпсований запис читається як відсутній: розклад заберуть знову, а сторінка
 * не впаде через один рядок.
 */
export function slicesOf(channelId: string, videoId = ""): Map<string, Slice<unknown>> {
  const rows = db
    .select()
    .from(analyticsSlices)
    .where(and(eq(analyticsSlices.channelId, channelId), eq(analyticsSlices.videoId, videoId)))
    .all();

  const out = new Map<string, Slice<unknown>>();
  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.rowsJson) as unknown;
      if (!Array.isArray(parsed)) continue;
      out.set(`${row.kind}:${row.period}`, {
        startDay: row.startDay,
        endDay: row.endDay,
        fetchedAt: row.fetchedAt,
        rows: parsed,
      });
    } catch {
      // див. вище
    }
  }
  return out;
}

/** Утримання всіх відео каналу — для колонки «через 30 с». */
export function retentionsOf(channelId: string): Map<string, Slice<unknown>> {
  const rows = db
    .select()
    .from(analyticsSlices)
    .where(and(eq(analyticsSlices.channelId, channelId), eq(analyticsSlices.kind, "retention")))
    .all();

  const out = new Map<string, Slice<unknown>>();
  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.rowsJson) as unknown;
      if (Array.isArray(parsed)) {
        out.set(row.videoId, { startDay: row.startDay, endDay: row.endDay, fetchedAt: row.fetchedAt, rows: parsed });
      }
    } catch {
      // див. `slicesOf`
    }
  }
  return out;
}

// ── стан завантаження ───────────────────────────────────────────────────────

export type SyncRow = typeof analyticsSync.$inferSelect;

export const syncOf = (channelId: string): SyncRow | null =>
  db.select().from(analyticsSync).where(eq(analyticsSync.channelId, channelId)).get() ?? null;

export function patchSync(channelId: string, patch: Partial<Omit<SyncRow, "channelId">>) {
  if (Object.keys(patch).length === 0) return;
  db.insert(analyticsSync)
    .values({ channelId, ...patch })
    .onConflictDoUpdate({ target: analyticsSync.channelId, set: patch })
    .run();
}
