import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import {
  newsFollows,
  newsHidden,
  newsSources,
  newsStories,
  newsSweeps,
} from "../persistence/schema";

/** Пам'ять стрічки джерел. */

export type SourceKind = "hn" | "lobsters" | "rss" | "github";

export type SourceRow = typeof newsSources.$inferSelect;

export type StoryRow = typeof newsStories.$inferSelect;

export type NewsSweepRow = typeof newsSweeps.$inferSelect;

/** Джерело зі списку нашого каналу. `notifySince` — коли ввімкнули дзвіночок; `null` — вимкнений. */
export type FollowedSource = SourceRow & { enabled: number; followedAt: number; notifySince: number | null };

/** Матеріал зі стрічки нашого каналу — з його позначкою «прибрано». */
export type OwnedStoryRow = StoryRow & { hidden: number };

export type Story = {
  id: string;
  sourceId: string;
  title: string;
  url: string;
  discussion: string | null;
  author: string | null;
  publishedAt: number;
  score: number | null;
  comments: number | null;
};

/**
 * Скільки має пройти між замірами, щоб рахувати швидкість.
 *
 * Менше, ніж у відео: новина живе години, а не тижні, і чекати сорок п'ять
 * хвилин означало б проґавити саме той період, коли вона розганяється.
 */
const VELOCITY_GAP_MS = 20 * 60_000;

@Injectable()
export class NewsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  followedSources(owner: string): FollowedSource[] {
    return this.db
      .select({
        source: newsSources,
        enabled: newsFollows.enabled,
        followedAt: newsFollows.addedAt,
        notifySince: newsFollows.notifySince,
      })
      .from(newsFollows)
      .innerJoin(newsSources, eq(newsSources.id, newsFollows.sourceId))
      .where(eq(newsFollows.owner, owner))
      .orderBy(newsFollows.addedAt)
      .all()
      .map((r) => ({ ...r.source, enabled: r.enabled, followedAt: r.followedAt, notifySince: r.notifySince }));
  }

  source(id: string): SourceRow | null {
    return this.db.select().from(newsSources).where(eq(newsSources.id, id)).get() ?? null;
  }

  /** Увесь каталог — джерела всіх наших каналів разом. */
  sources(): SourceRow[] {
    return this.db.select().from(newsSources).all();
  }

  /** Джерело в каталозі. Повторне додавання оновлює лише назву й адресу. */
  addSource(input: {
    id: string;
    kind: SourceKind;
    title: string;
    url?: string;
    at?: number;
  }) {
    this.db.insert(newsSources)
      .values({
        id: input.id,
        kind: input.kind,
        title: input.title,
        url: input.url ?? "",
        addedAt: input.at ?? Date.now(),
      })
      .onConflictDoUpdate({
        target: newsSources.id,
        set: { title: sql`excluded.title`, url: sql`excluded.url` },
      })
      .run();
  }

  /** Узяти джерело в список каналу. Уже взяте лишається як було, разом із вимкненням. */
  followSource(owner: string, id: string, enabled = true, at: number = Date.now()) {
    this.db.insert(newsFollows)
      .values({ owner, sourceId: id, enabled: enabled ? 1 : 0, addedAt: at })
      .onConflictDoNothing()
      .run();
  }

  /**
   * Прибрати джерело зі списку каналу.
   *
   * Коли його не читає вже жоден наш канал, воно йде й із каталогу — разом зі
   * своїми матеріалами: тримати стрічку, яку ніхто не бачить, нема для кого.
   */
  unfollowSource(owner: string, id: string) {
    this.db.transaction((tx) => {
      tx.delete(newsFollows)
        .where(and(eq(newsFollows.owner, owner), eq(newsFollows.sourceId, id)))
        .run();
      const left = tx
        .select({ n: sql<number>`count(*)` })
        .from(newsFollows)
        .where(eq(newsFollows.sourceId, id))
        .get()?.n ?? 0;
      if (left === 0) tx.delete(newsSources).where(eq(newsSources.id, id)).run();
    });
  }

  setSourceEnabled(owner: string, id: string, enabled: boolean) {
    return this.db
      .update(newsFollows)
      .set({ enabled: enabled ? 1 : 0 })
      .where(and(eq(newsFollows.owner, owner), eq(newsFollows.sourceId, id)))
      .run();
  }

  /** Дзвіночок «повідомляти про нове». Уже ввімкнений лишає свою мить: повторне «так» нічого не скидає. */
  setSourceNotify(owner: string, id: string, on: boolean, at: number = Date.now()) {
    return this.db
      .update(newsFollows)
      .set({ notifySince: on ? sql`coalesce(${newsFollows.notifySince}, ${at})` : null })
      .where(and(eq(newsFollows.owner, owner), eq(newsFollows.sourceId, id)))
      .run();
  }

  markSource(
    id: string,
    patch: { median: number | null; sample: number; error: string | null; at: number },
  ) {
    this.db.update(newsSources)
      .set({ median: patch.median, sample: patch.sample, error: patch.error, checkedAt: patch.at })
      .where(eq(newsSources.id, id))
      .run();
  }

  /** Лише типове — без позначки прочитання: джерело при цьому ніхто не читав. */
  setSourceBase(id: string, base: { median: number | null; sample: number }) {
    return this.db
      .update(newsSources)
      .set({ median: base.median, sample: base.sample })
      .where(eq(newsSources.id, id))
      .run();
  }

  /** Скільки з них ми бачимо вперше. */
  upsertStories(stories: Story[], at: number = Date.now()): number {
    if (stories.length === 0) return 0;

    const known = new Set(this.db.select({ id: newsStories.id }).from(newsStories).all().map((r) => r.id));
    const shiftBefore = at - VELOCITY_GAP_MS;

    this.db.transaction((tx) => {
      for (const s of stories) {
        tx.insert(newsStories)
          .values({
            id: s.id,
            sourceId: s.sourceId,
            title: s.title,
            url: s.url,
            discussion: s.discussion,
            author: s.author,
            publishedAt: s.publishedAt,
            firstSeen: at,
            seenAt: at,
            score: s.score,
            comments: s.comments,
            prevScore: null,
            prevSeen: null,
          })
          .onConflictDoUpdate({
            target: newsStories.id,
            set: {
              title: sql`excluded.title`,
              url: sql`excluded.url`,
              discussion: sql`excluded.discussion`,
              score: sql`excluded.score`,
              comments: sql`excluded.comments`,
              seenAt: sql`excluded.seen_at`,
              // Попередній замір зсувається лише тоді, коли він достатньо старий:
              // два обходи поспіль дали б «швидкість» із похибки округлення.
              prevScore: sql`CASE WHEN ${newsStories.seenAt} <= ${shiftBefore} THEN ${newsStories.score} ELSE ${newsStories.prevScore} END`,
              prevSeen: sql`CASE WHEN ${newsStories.seenAt} <= ${shiftBefore} THEN ${newsStories.seenAt} ELSE ${newsStories.prevSeen} END`,
            },
          })
          .run();
      }
    });

    return stories.reduce((n, s) => n + (known.has(s.id) ? 0 : 1), 0);
  }

  /**
   * Свіжі бали й коментарі для новин, що вже лежать у стрічці, — від збирача
   * Hacker News, який ходить частіше за обхід. Нових новин не додає: у стрічку
   * потрапляє лише те, що принесло саме джерело.
   *
   * `prev` — замір, з яким рахувати темп. Без нього лишається попередній: пара
   * «бали й коли» в ньому однаково справжня, тож темп лишається чесним.
   */
  refreshScores(
    updates: readonly { id: string; score: number; comments: number; prev: { score: number; at: number } | null }[],
    at: number,
  ): number {
    let changed = 0;
    this.db.transaction((tx) => {
      for (const u of updates) {
        changed += tx
          .update(newsStories)
          .set({
            score: u.score,
            comments: u.comments,
            seenAt: at,
            ...(u.prev ? { prevScore: u.prev.score, prevSeen: u.prev.at } : {}),
          })
          .where(eq(newsStories.id, u.id))
          .run().changes;
      }
    });
    return changed;
  }

  story(id: string): StoryRow | null {
    return this.db.select().from(newsStories).where(eq(newsStories.id, id)).get() ?? null;
  }

  sourceStories(sourceId: string): StoryRow[] {
    return this.db
      .select()
      .from(newsStories)
      .where(eq(newsStories.sourceId, sourceId))
      .orderBy(desc(newsStories.publishedAt))
      .all();
  }

  /** Свіже в стрічці каналу: матеріали його джерел, з його позначкою «прибрано». */
  freshStories(owner: string, since: number): OwnedStoryRow[] {
    return this.db
      .select({
        story: newsStories,
        hidden: sql<number>`CASE WHEN ${newsHidden.storyId} IS NULL THEN 0 ELSE 1 END`,
      })
      .from(newsStories)
      .innerJoin(
        newsFollows,
        and(eq(newsFollows.sourceId, newsStories.sourceId), eq(newsFollows.owner, owner)),
      )
      .leftJoin(newsHidden, and(eq(newsHidden.storyId, newsStories.id), eq(newsHidden.owner, owner)))
      .where(gte(newsStories.publishedAt, since))
      .orderBy(desc(newsStories.publishedAt))
      .all()
      .map((r) => ({ ...r.story, hidden: r.hidden }));
  }

  setStoryHidden(owner: string, id: string, hidden: boolean) {
    if (hidden) {
      this.db.insert(newsHidden).values({ owner, storyId: id }).onConflictDoNothing().run();
    } else {
      this.db.delete(newsHidden)
        .where(and(eq(newsHidden.owner, owner), eq(newsHidden.storyId, id)))
        .run();
    }
  }

  /** Новини старіють швидко: місяця досить, далі це вже не привід, а архів. */
  pruneStories(before: number) {
    return this.db
      .delete(newsStories)
      .where(
        and(
          lt(newsStories.publishedAt, before),
          sql`NOT EXISTS (SELECT 1 FROM ${newsHidden} WHERE ${newsHidden.storyId} = ${newsStories.id})`,
        ),
      )
      .run();
  }

  startSweep(owner: string, reason: "hand" | "auto", at: number = Date.now()): number {
    return (
      this.db
        .insert(newsSweeps)
        .values({ startedAt: at, reason, owner })
        .returning({ id: newsSweeps.id })
        .get()?.id ?? 0
    );
  }

  finishSweep(
    id: number,
    patch: { sources: number; stories: number; fresh: number; error: string | null },
  ) {
    this.db.update(newsSweeps)
      .set({
        finishedAt: Date.now(),
        sources: patch.sources,
        stories: patch.stories,
        fresh: patch.fresh,
        error: patch.error,
      })
      .where(eq(newsSweeps.id, id))
      .run();
  }

  lastSweep(owner: string): NewsSweepRow | null {
    return this.db
      .select()
      .from(newsSweeps)
      .where(eq(newsSweeps.owner, owner))
      .orderBy(desc(newsSweeps.id))
      .limit(1)
      .get() ?? null;
  }

  /**
   * Межа «нового»: коли закінчився передостанній обхід каналу. Що з'явилось
   * пізніше — принесене останнім, навіть якщо джерело він узяв із щойно
   * прочитаного для сусіднього каналу. `null` — обходів менше двох: на першому
   * нове все, і підсвічувати нема чого.
   */
  newSince(owner: string): number | null {
    const rows = this.db
      .select({ finishedAt: newsSweeps.finishedAt })
      .from(newsSweeps)
      .where(eq(newsSweeps.owner, owner))
      .orderBy(desc(newsSweeps.id))
      .limit(2)
      .all();
    return rows[1]?.finishedAt ?? null;
  }

  closeInterruptedSweeps() {
    this.db.update(newsSweeps)
      .set({ finishedAt: sql`${newsSweeps.startedAt}`, error: "обхід обірвався разом із сервером" })
      .where(sql`${newsSweeps.finishedAt} IS NULL`)
      .run();
  }

  /** Узяти список джерел іншого нашого каналу. Те, що вже є, лишається як було. */
  copySources(from: string, to: string, at: number = Date.now()): number {
    return this.db.run(sql`
    INSERT OR IGNORE INTO ${newsFollows} (owner, source_id, enabled, added_at)
    SELECT ${to}, source_id, enabled, ${at} FROM ${newsFollows} WHERE owner = ${from}
  `).changes;
  }

  /** Список, складений до появи каналів, — першому підключеному. */
  adoptOrphans(owner: string) {
    this.db.transaction((tx) => {
      tx.run(sql`UPDATE OR IGNORE ${newsFollows} SET owner = ${owner} WHERE owner = ''`);
      tx.run(sql`UPDATE OR IGNORE ${newsHidden} SET owner = ${owner} WHERE owner = ''`);
      tx.run(sql`UPDATE ${newsSweeps} SET owner = ${owner} WHERE owner = '' OR owner IS NULL`);
    });
  }
}
