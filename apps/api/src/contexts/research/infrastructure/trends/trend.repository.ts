import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import {
  trendChannels,
  trendFollows,
  trendHidden,
  trendSweeps,
  trendVideos,
} from "../persistence/schema";
import type { ChannelBrief, VideoFacts } from "../../../publishing/public-api";

/** Пам'ять спостереження за нішею. */

export type ChannelRow = typeof trendChannels.$inferSelect;

export type VideoRow = typeof trendVideos.$inferSelect;

export type SweepRow = typeof trendSweeps.$inferSelect;

/** Канал зі списку нашого каналу: картка з каталогу плюс те, як за ним стежать. */
export type FollowedRow = ChannelRow & { enabled: number; followedAt: number };

/** Відео зі стрічки нашого каналу: рядок каталогу плюс «прибрано з дошки». */
export type OwnedVideoRow = VideoRow & { hidden: number };

/** Скільки часу має пройти між обходами, щоб рахувати швидкість. */
const VELOCITY_GAP_MS = 45 * 60_000;

@Injectable()
export class TrendRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** `COLLATE NOCASE` — щоб «ai» і «AI» стояли поруч, а не двома купками. */
  followed(owner: string): FollowedRow[] {
    return this.db
      .select({ channel: trendChannels, enabled: trendFollows.enabled, followedAt: trendFollows.addedAt })
      .from(trendFollows)
      .innerJoin(trendChannels, eq(trendChannels.id, trendFollows.channelId))
      .where(eq(trendFollows.owner, owner))
      .orderBy(sql`${trendChannels.title} COLLATE NOCASE`)
      .all()
      .map((r) => ({ ...r.channel, enabled: r.enabled, followedAt: r.followedAt }));
  }

  channel(id: string): ChannelRow | null {
    return this.db.select().from(trendChannels).where(eq(trendChannels.id, id)).get() ?? null;
  }

  isFollowed(owner: string, id: string): boolean {
    return this.db
      .select({ id: trendFollows.channelId })
      .from(trendFollows)
      .where(and(eq(trendFollows.owner, owner), eq(trendFollows.channelId, id)))
      .get() !== undefined;
  }

  /** Скільки наших каналів стежать за кожним із чужих. */
  followedBy(id: string): number {
    return this.db
      .select({ n: sql<number>`count(*)` })
      .from(trendFollows)
      .where(eq(trendFollows.channelId, id))
      .get()?.n ?? 0;
  }

  /** Записати картку чужого каналу в каталог. */
  addChannel(brief: ChannelBrief, at: number = Date.now()) {
    this.db.insert(trendChannels)
      .values({
        id: brief.id,
        title: brief.title,
        handle: brief.handle,
        uploads: brief.uploads,
        thumb: brief.thumb,
        subs: brief.subs,
        addedAt: at,
      })
      .onConflictDoUpdate({
        target: trendChannels.id,
        set: {
          title: sql`excluded.title`,
          handle: sql`excluded.handle`,
          uploads: sql`excluded.uploads`,
          thumb: sql`excluded.thumb`,
          subs: sql`excluded.subs`,
        },
      })
      .run();
  }

  /** Узяти канал у список. Уже взятий — лишається як був, разом із вимкненням. */
  follow(owner: string, id: string, at: number = Date.now()) {
    this.db.insert(trendFollows)
      .values({ owner, channelId: id, enabled: 1, addedAt: at })
      .onConflictDoNothing()
      .run();
  }

  /** Прибрати зі списку нашого каналу. */
  unfollow(owner: string, id: string) {
    this.db.transaction((tx) => {
      tx.delete(trendFollows)
        .where(and(eq(trendFollows.owner, owner), eq(trendFollows.channelId, id)))
        .run();
      const left = tx
        .select({ n: sql<number>`count(*)` })
        .from(trendFollows)
        .where(eq(trendFollows.channelId, id))
        .get()?.n ?? 0;
      if (left === 0) tx.delete(trendChannels).where(eq(trendChannels.id, id)).run();
    });
  }

  setFollowEnabled(owner: string, id: string, enabled: boolean) {
    return this.db
      .update(trendFollows)
      .set({ enabled: enabled ? 1 : 0 })
      .where(and(eq(trendFollows.owner, owner), eq(trendFollows.channelId, id)))
      .run();
  }

  /** Підсумок обходу одного каналу: нова медіана або причина, чому не вийшло. */
  markChannel(
    id: string,
    patch: { median: number | null; sample: number; error: string | null; at: number },
  ) {
    this.db.update(trendChannels)
      .set({ median: patch.median, sample: patch.sample, error: patch.error, checkedAt: patch.at })
      .where(eq(trendChannels.id, id))
      .run();
  }

  /** Скільки нових відео побачили. Решта — оновлення вже відомих. */
  upsertVideos(facts: VideoFacts[], at: number = Date.now()): number {
    if (facts.length === 0) return 0;

    const known = new Set(this.db.select({ id: trendVideos.id }).from(trendVideos).all().map((r) => r.id));
    const shiftBefore = at - VELOCITY_GAP_MS;

    this.db.transaction((tx) => {
      for (const v of facts) {
        tx.insert(trendVideos)
          .values({
            id: v.id,
            channelId: v.channelId,
            title: v.title,
            publishedAt: v.publishedAt,
            durationSec: v.durationSec,
            views: v.views,
            likes: v.likes,
            comments: v.comments,
            thumb: v.thumb,
            firstSeen: at,
            seenAt: at,
            prevViews: null,
            prevSeen: null,
          })
          .onConflictDoUpdate({
            target: trendVideos.id,
            set: {
              title: sql`excluded.title`,
              durationSec: sql`excluded.duration_sec`,
              views: sql`excluded.views`,
              likes: sql`excluded.likes`,
              comments: sql`excluded.comments`,
              thumb: sql`excluded.thumb`,
              seenAt: sql`excluded.seen_at`,
              // Попередній замір зсувається лише тоді, коли він уже достатньо
              // старий: інакше «швидкість» рахувалася б із різниці двох сусідніх
              // обходів і стрибала б у тисячі разів від округлення.
              prevViews: sql`CASE WHEN ${trendVideos.seenAt} <= ${shiftBefore} THEN ${trendVideos.views} ELSE ${trendVideos.prevViews} END`,
              prevSeen: sql`CASE WHEN ${trendVideos.seenAt} <= ${shiftBefore} THEN ${trendVideos.seenAt} ELSE ${trendVideos.prevSeen} END`,
            },
          })
          .run();
      }
    });

    return facts.reduce((n, v) => n + (known.has(v.id) ? 0 : 1), 0);
  }

  /** Одне відео з каталогу — разом із каналом. `null` — такого ми не бачили. */
  videoWithChannel(id: string): { video: VideoRow; channel: ChannelRow } | null {
    const row = this.db
      .select({ video: trendVideos, channel: trendChannels })
      .from(trendVideos)
      .innerJoin(trendChannels, eq(trendChannels.id, trendVideos.channelId))
      .where(eq(trendVideos.id, id))
      .get();
    return row ?? null;
  }

  /** Усі відео каналу — з них рахується його медіана. */
  channelVideos(channelId: string): VideoRow[] {
    return this.db
      .select()
      .from(trendVideos)
      .where(eq(trendVideos.channelId, channelId))
      .orderBy(desc(trendVideos.publishedAt))
      .all();
  }

  /**
   * Свіже в стрічці нашого каналу — відео тих, за ким він стежить.
   *
   * Разом із позначкою «прибрано»: вона в кожного каналу своя, і те, що
   * прибрали з дошки одного, не зникає з дошки іншого.
   */
  freshVideos(owner: string, since: number): OwnedVideoRow[] {
    return this.db
      .select({
        video: trendVideos,
        hidden: sql<number>`CASE WHEN ${trendHidden.videoId} IS NULL THEN 0 ELSE 1 END`,
      })
      .from(trendVideos)
      .innerJoin(
        trendFollows,
        and(eq(trendFollows.channelId, trendVideos.channelId), eq(trendFollows.owner, owner)),
      )
      .leftJoin(
        trendHidden,
        and(eq(trendHidden.videoId, trendVideos.id), eq(trendHidden.owner, owner)),
      )
      .where(gte(trendVideos.publishedAt, since))
      .orderBy(desc(trendVideos.publishedAt))
      .all()
      .map((r) => ({ ...r.video, hidden: r.hidden }));
  }

  setHidden(owner: string, id: string, hidden: boolean) {
    if (hidden) {
      this.db.insert(trendHidden).values({ owner, videoId: id }).onConflictDoNothing().run();
    } else {
      this.db.delete(trendHidden)
        .where(and(eq(trendHidden.owner, owner), eq(trendHidden.videoId, id)))
        .run();
    }
  }

  /** Викинути те, що вже не тримає жодної відповіді. */
  pruneVideos(before: number) {
    return this.db
      .delete(trendVideos)
      .where(
        and(
          lt(trendVideos.publishedAt, before),
          sql`NOT EXISTS (SELECT 1 FROM ${trendHidden} WHERE ${trendHidden.videoId} = ${trendVideos.id})`,
        ),
      )
      .run();
  }

  startSweep(owner: string, reason: "hand" | "auto", at: number = Date.now()): number {
    const row = this.db
      .insert(trendSweeps)
      .values({ startedAt: at, reason, owner })
      .returning({ id: trendSweeps.id })
      .get();
    return row?.id ?? 0;
  }

  finishSweep(
    id: number,
    patch: { channels: number; videos: number; fresh: number; units: number; error: string | null },
  ) {
    this.db.update(trendSweeps)
      .set({
        finishedAt: Date.now(),
        channels: patch.channels,
        videos: patch.videos,
        fresh: patch.fresh,
        units: patch.units,
        error: patch.error,
      })
      .where(eq(trendSweeps.id, id))
      .run();
  }

  lastSweep(owner: string): SweepRow | null {
    return this.db
      .select()
      .from(trendSweeps)
      .where(eq(trendSweeps.owner, owner))
      .orderBy(desc(trendSweeps.id))
      .limit(1)
      .get() ?? null;
  }

  /** Обірвані обходи закриваємо на старті. */
  closeInterruptedSweeps() {
    this.db.update(trendSweeps)
      .set({ finishedAt: sql`${trendSweeps.startedAt}`, error: "обхід обірвався разом із сервером" })
      .where(sql`${trendSweeps.finishedAt} IS NULL`)
      .run();
  }

  /** Узяти список іншого нашого каналу. */
  copyFollows(from: string, to: string, at: number = Date.now()): number {
    return this.db.run(sql`
    INSERT OR IGNORE INTO ${trendFollows} (owner, channel_id, enabled, added_at)
    SELECT ${to}, channel_id, enabled, ${at} FROM ${trendFollows} WHERE owner = ${from}
  `).changes;
  }

  /**
   * Список, складений до появи каналів, — першому підключеному.
   *
   * Власник порожній означає рівно це: канал тоді був один і ще не підключений,
   * тож список складали для нього.
   */
  adoptOrphans(owner: string) {
    this.db.transaction((tx) => {
      tx.run(sql`UPDATE OR IGNORE ${trendFollows} SET owner = ${owner} WHERE owner = ''`);
      tx.run(sql`UPDATE OR IGNORE ${trendHidden} SET owner = ${owner} WHERE owner = ''`);
      tx.run(sql`UPDATE ${trendSweeps} SET owner = ${owner} WHERE owner = '' OR owner IS NULL`);
    });
  }
}
