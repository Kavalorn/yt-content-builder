import { and, desc, eq, gte, lt, notInArray, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { channelDays, channelVideos, videoDays } from "../persistence/schema";
import type { VideoFacts } from "../../../publishing/public-api";

/** Пам'ять аналітики: що на каналі зараз і що було раніше. */

export type VideoRow = typeof channelVideos.$inferSelect;

export type ChannelDayRow = typeof channelDays.$inferSelect;

export type VideoDayRow = typeof videoDays.$inferSelect;

@Injectable()
export class ChannelVideoRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  // ── відео каналу ────────────────────────────────────────────────────────────

  /** Усі відео каналу, новіші спершу — у тому ж порядку, у якому їх читають. */
  list(channelId: string): VideoRow[] {
    return this.db
      .select()
      .from(channelVideos)
      .where(eq(channelVideos.channelId, channelId))
      .orderBy(desc(channelVideos.publishedAt))
      .all();
  }

  /** Записати те, що YouTube щойно розповів про відео. */
  save(
    channelId: string,
    facts: VideoFacts[],
    jobs: Map<string, string>,
    chapters: Map<string, { at: number; title: string }[]>,
    at: number,
  ) {
    for (const f of facts) {
      const own = chapters.get(f.id);
      this.db.insert(channelVideos)
        .values({
          id: f.id,
          channelId,
          title: f.title,
          publishedAt: f.publishedAt,
          durationSec: f.durationSec,
          thumb: f.thumb,
          views: f.views,
          likes: f.likes,
          comments: f.comments,
          jobId: jobs.get(f.id) ?? null,
          firstSeen: at,
          seenAt: at,
          privacy: f.privacy,
          scheduledAt: f.scheduledAt,
          chaptersJson: own?.length ? JSON.stringify(own) : null,
        })
        .onConflictDoUpdate({
          target: channelVideos.id,
          set: {
            channelId: sql`excluded.channel_id`,
            title: sql`excluded.title`,
            publishedAt: sql`excluded.published_at`,
            durationSec: sql`excluded.duration_sec`,
            thumb: sql`excluded.thumb`,
            views: sql`excluded.views`,
            likes: sql`excluded.likes`,
            comments: sql`excluded.comments`,
            jobId: sql`coalesce(excluded.job_id, ${channelVideos.jobId})`,
            seenAt: sql`excluded.seen_at`,
            privacy: sql`excluded.privacy`,
            scheduledAt: sql`excluded.scheduled_at`,
            chaptersJson: sql`excluded.chapters_json`,
          },
        })
        .run();
    }
  }

  /** Одне відео — для його сторінки. */
  find(videoId: string): VideoRow | null {
    return this.db.select().from(channelVideos).where(eq(channelVideos.id, videoId)).get() ?? null;
  }

  /** Розділи відео, як їх записав обхід. Зіпсований запис — розділів немає. */
  chaptersOf(row: VideoRow): { at: number; title: string }[] {
    if (!row.chaptersJson) return [];
    try {
      const parsed = JSON.parse(row.chaptersJson) as unknown;
      return Array.isArray(parsed) ? (parsed as { at: number; title: string }[]) : [];
    } catch {
      return [];
    }
  }

  /** Прибрати те, чого на каналі більше немає. */
  dropMissing(channelId: string, alive: string[]) {
    // Порожній список означає «обхід нічого не приніс», а не «канал спорожнів»:
    // стерти за цим усе було б втратою історії через одну невдалу відповідь.
    if (alive.length === 0) return;
    this.db.delete(channelVideos)
      .where(and(eq(channelVideos.channelId, channelId), notInArray(channelVideos.id, alive)))
      .run();
  }

  // ── історія ─────────────────────────────────────────────────────────────────

  /** Підсумки каналу за добу. */
  saveChannelDay(row: typeof channelDays.$inferInsert) {
    this.db.insert(channelDays)
      .values(row)
      .onConflictDoUpdate({
        target: [channelDays.channelId, channelDays.day],
        set: {
          ts: sql`excluded.ts`,
          subs: sql`excluded.subs`,
          views: sql`excluded.views`,
          videoCount: sql`excluded.video_count`,
        },
      })
      .run();
  }

  /** Те саме для відео: один рядок на відео на добу. */
  saveVideoDays(day: string, ts: number, facts: VideoFacts[]) {
    for (const f of facts) {
      this.db.insert(videoDays)
        .values({ videoId: f.id, day, ts, views: f.views, likes: f.likes, comments: f.comments })
        .onConflictDoUpdate({
          target: [videoDays.videoId, videoDays.day],
          set: {
            ts: sql`excluded.ts`,
            views: sql`excluded.views`,
            likes: sql`excluded.likes`,
            comments: sql`excluded.comments`,
          },
        })
        .run();
    }
  }

  /** Крива каналу: від найдавнішого дня до сьогодні, як її читає графік. */
  channelHistory(channelId: string, since: string): ChannelDayRow[] {
    return this.db
      .select()
      .from(channelDays)
      .where(and(eq(channelDays.channelId, channelId), gte(channelDays.day, since)))
      .orderBy(channelDays.day)
      .all();
  }

  /** Останній знімок каналу — з нього видно, наскільки свіжі числа на екрані. */
  lastChannelDay(channelId: string): ChannelDayRow | null {
    return this.db
      .select()
      .from(channelDays)
      .where(eq(channelDays.channelId, channelId))
      .orderBy(desc(channelDays.day))
      .limit(1)
      .get() ?? null;
  }

  /**
   * Числа відео за конкретну добу — за id. Порожня мапа, якщо тієї доби ще не було.
   *
   * Без каналу: мапа питається за id відео, а id глобальні — чужі рядки в ній
   * просто ніхто не шукатиме.
   */
  videosOnDay(day: string): Map<string, VideoDayRow> {
    const rows = this.db.select().from(videoDays).where(eq(videoDays.day, day)).all();
    return new Map(rows.map((r) => [r.videoId, r]));
  }

  /** Прибрати історію, старішу за межу. */
  pruneDays(before: string) {
    this.db.delete(videoDays).where(lt(videoDays.day, before)).run();
    this.db.delete(channelDays).where(lt(channelDays.day, before)).run();
  }

}
