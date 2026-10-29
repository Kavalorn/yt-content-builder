import { and, asc, eq, gte, lte, max, min, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import {
  analyticsChannelDays,
  analyticsReachDays,
  analyticsRevenueDays,
  analyticsSlices,
  analyticsSync,
  analyticsVideoDays,
} from "../persistence/schema";

import type { DayStats, ReachStats, RevenueStats } from "../../domain/totals";

/** Пам'ять аналітики вглиб: те, що віддав YouTube Analytics і Reporting API. */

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

export type VideoDayStats = DayStats & { videoId: string };

const clicks = sql<number>`sum(${analyticsReachDays.impressions} * ${analyticsReachDays.ctr})`;

const impressions = sql<number>`sum(${analyticsReachDays.impressions})`;

export type VideoReach = ReachStats & { videoId: string };

const revenueColumns = {
  day: analyticsRevenueDays.day,
  revenue: analyticsRevenueDays.revenue,
  adRevenue: analyticsRevenueDays.adRevenue,
  premiumRevenue: analyticsRevenueDays.premiumRevenue,
  grossRevenue: analyticsRevenueDays.grossRevenue,
  monetizedPlaybacks: analyticsRevenueDays.monetizedPlaybacks,
  adImpressions: analyticsRevenueDays.adImpressions,
};

export type VideoRevenue = RevenueStats & { videoId: string };

/** Ні цента, ні показу реклами — рядок нічого не каже: покритий день без нього і так нуль. */
const empty = (row: RevenueStats): boolean =>
  !row.revenue && !row.adRevenue && !row.premiumRevenue && !row.grossRevenue && !row.monetizedPlaybacks && !row.adImpressions;

// ── розклади ────────────────────────────────────────────────────────────────

export type Slice<T> = { startDay: string; endDay: string; fetchedAt: number; rows: T[] };

// ── стан завантаження ───────────────────────────────────────────────────────

export type SyncRow = typeof analyticsSync.$inferSelect;

@Injectable()
export class ChannelAnalyticsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  // ── канал за днями ──────────────────────────────────────────────────────────

  saveChannelStats(channelId: string, rows: DayStats[]) {
    this.db.transaction((tx) => {
      for (const row of rows) {
        tx.insert(analyticsChannelDays)
          .values({ channelId, ...row })
          .onConflictDoUpdate({ target: [analyticsChannelDays.channelId, analyticsChannelDays.day], set: overwrite })
          .run();
      }
    });
  }

  channelStats(channelId: string, from: string, to: string): DayStats[] {
    return this.db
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
  }

  /** Перший і останній день історії каналу. */
  channelStatsBounds(channelId: string): { first: string | null; last: string | null } {
    const row = this.db
      .select({ first: min(analyticsChannelDays.day), last: max(analyticsChannelDays.day) })
      .from(analyticsChannelDays)
      .where(eq(analyticsChannelDays.channelId, channelId))
      .get();
    return { first: row?.first ?? null, last: row?.last ?? null };
  }

  // ── відео за днями ──────────────────────────────────────────────────────────

  saveVideoStats(channelId: string, videoId: string, rows: DayStats[]) {
    this.db.transaction((tx) => {
      for (const row of rows) {
        tx.insert(analyticsVideoDays)
          .values({ channelId, videoId, ...row })
          .onConflictDoUpdate({ target: [analyticsVideoDays.videoId, analyticsVideoDays.day], set: overwrite })
          .run();
      }
    });
  }

  /** Усі дні всіх відео каналу. Десятки тисяч рядків навіть за роки — одним запитом. */
  channelVideoStats(channelId: string): VideoDayStats[] {
    return this.db
      .select({ videoId: analyticsVideoDays.videoId, ...videoColumns })
      .from(analyticsVideoDays)
      .where(eq(analyticsVideoDays.channelId, channelId))
      .all();
  }

  lastVideoStatsDay(videoId: string): string | null {
    return this.db
      .select({ last: max(analyticsVideoDays.day) })
      .from(analyticsVideoDays)
      .where(eq(analyticsVideoDays.videoId, videoId))
      .get()?.last ?? null;
  }

  // ── покази ──────────────────────────────────────────────────────────────────

  /** Записати добу звіту про покази. */
  replaceReachDay(
    channelId: string,
    day: string,
    rows: { videoId: string; impressions: number; ctr: number }[],
  ) {
    this.db.transaction((tx) => {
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

  /** Покази каналу по днях. */
  channelReach(channelId: string, from: string, to: string): ReachStats[] {
    return this.db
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
  }

  /** Покази всіх відео каналу по днях. */
  channelVideoReach(channelId: string): VideoReach[] {
    return this.db
      .select({
        videoId: analyticsReachDays.videoId,
        day: analyticsReachDays.day,
        impressions: analyticsReachDays.impressions,
        clicks: sql<number>`${analyticsReachDays.impressions} * ${analyticsReachDays.ctr}`,
      })
      .from(analyticsReachDays)
      .where(eq(analyticsReachDays.channelId, channelId))
      .all();
  }

  // ── дохід ───────────────────────────────────────────────────────────────────

  /**
   * Дохід каналу (`videoId` порожній) чи відео за дні від `from` до `to`.
   * Проміжок замінюється цілком: Google уточнює гроші заднім числом, і день,
   * що став нулем, мусить зникнути, а не лишитись старим числом.
   */
  replaceRevenue(channelId: string, videoId: string, from: string, to: string, rows: RevenueStats[]) {
    const of = and(
      eq(analyticsRevenueDays.channelId, channelId),
      eq(analyticsRevenueDays.videoId, videoId),
      gte(analyticsRevenueDays.day, from),
      lte(analyticsRevenueDays.day, to),
    );
    this.db.transaction((tx) => {
      tx.delete(analyticsRevenueDays).where(of).run();
      for (const row of rows) {
        if (row.day < from || row.day > to || empty(row)) continue;
        tx.insert(analyticsRevenueDays).values({ channelId, videoId, ...row }).run();
      }
    });
  }

  /** Дохід каналу цілком по днях. */
  channelRevenue(channelId: string, from: string, to: string): RevenueStats[] {
    return this.db
      .select(revenueColumns)
      .from(analyticsRevenueDays)
      .where(
        and(
          eq(analyticsRevenueDays.channelId, channelId),
          eq(analyticsRevenueDays.videoId, ""),
          gte(analyticsRevenueDays.day, from),
          lte(analyticsRevenueDays.day, to),
        ),
      )
      .orderBy(asc(analyticsRevenueDays.day))
      .all();
  }

  /** Перший день, коли канал узагалі щось заробив. `null` — ще ні разу. */
  firstRevenueDay(channelId: string): string | null {
    return this.db
      .select({ first: min(analyticsRevenueDays.day) })
      .from(analyticsRevenueDays)
      .where(and(eq(analyticsRevenueDays.channelId, channelId), eq(analyticsRevenueDays.videoId, "")))
      .get()?.first ?? null;
  }

  /** Дохід усіх відео каналу по днях. */
  channelVideoRevenue(channelId: string): VideoRevenue[] {
    return this.db
      .select({ videoId: analyticsRevenueDays.videoId, ...revenueColumns })
      .from(analyticsRevenueDays)
      .where(and(eq(analyticsRevenueDays.channelId, channelId), sql`${analyticsRevenueDays.videoId} <> ''`))
      .all();
  }

  saveSlice(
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
    this.db.insert(analyticsSlices)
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
  slicesOf(channelId: string, videoId = ""): Map<string, Slice<unknown>> {
    const rows = this.db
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
  retentionsOf(channelId: string): Map<string, Slice<unknown>> {
    const rows = this.db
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

  syncOf(channelId: string): SyncRow | null {
    return this.db.select().from(analyticsSync).where(eq(analyticsSync.channelId, channelId)).get() ?? null;
  }

  patchSync(channelId: string, patch: Partial<Omit<SyncRow, "channelId">>) {
    if (Object.keys(patch).length === 0) return;
    this.db.insert(analyticsSync)
      .values({ channelId, ...patch })
      .onConflictDoUpdate({ target: analyticsSync.channelId, set: patch })
      .run();
  }
}
