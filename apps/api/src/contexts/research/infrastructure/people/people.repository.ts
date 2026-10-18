import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import type { PeopleMedia, PeopleQuote } from "@ycb/contracts";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { peopleAccounts, peopleFollows, peoplePosts, peopleSweeps, peopleTranslations } from "../persistence/schema";

/** Пам'ять людей і їхніх постів. */

export type AccountRow = typeof peopleAccounts.$inferSelect;

export type PostRow = typeof peoplePosts.$inferSelect;

export type PeopleSweepRow = typeof peopleSweeps.$inferSelect;

export type TranslationRow = typeof peopleTranslations.$inferSelect;

/** Людина зі списку нашого каналу. `notifySince` — коли ввімкнули дзвіночок; `null` — вимкнений. */
export type FollowedAccount = AccountRow & { enabled: number; followedAt: number; notifySince: number | null };

/** Пост зі стрічки — разом з автором. */
export type FeedPostRow = PostRow & { handle: string; name: string; avatar: string | null; platform: string };

export type Post = {
  id: string;
  accountId: string;
  url: string;
  text: string;
  publishedAt: number;
  pinned: boolean;
  quote: PeopleQuote | null;
  media: PeopleMedia[];
  likes: number | null;
  reposts: number | null;
  replies: number | null;
  quotes: number | null;
  bookmarks: number | null;
  views: number | null;
};

/** Скільки має пройти між замірами, щоб попередній зсувався: як у новин. */
const SHIFT_GAP_MS = 20 * 60_000;

@Injectable()
export class PeopleRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  followedAccounts(owner: string): FollowedAccount[] {
    return this.db
      .select({
        account: peopleAccounts,
        enabled: peopleFollows.enabled,
        followedAt: peopleFollows.addedAt,
        notifySince: peopleFollows.notifySince,
      })
      .from(peopleFollows)
      .innerJoin(peopleAccounts, eq(peopleAccounts.id, peopleFollows.accountId))
      .where(eq(peopleFollows.owner, owner))
      // Додані однією кнопкою мають ту саму мілісекунду — далі за порядком додавання.
      .orderBy(peopleFollows.addedAt, sql`${peopleFollows}.rowid`)
      .all()
      .map((r) => ({ ...r.account, enabled: r.enabled, followedAt: r.followedAt, notifySince: r.notifySince }));
  }

  account(id: string): AccountRow | null {
    return this.db.select().from(peopleAccounts).where(eq(peopleAccounts.id, id)).get() ?? null;
  }

  /** Акаунт у каталозі. Повторне додавання оновлює те, що людина могла змінити в профілі. */
  saveAccount(input: {
    id: string;
    platform: string;
    handle: string;
    name: string;
    avatar: string | null;
    followers: number | null;
    bio: string | null;
    at: number;
  }) {
    this.db.insert(peopleAccounts)
      .values({
        id: input.id,
        platform: input.platform,
        handle: input.handle,
        name: input.name,
        avatar: input.avatar,
        followers: input.followers,
        bio: input.bio,
        addedAt: input.at,
        checkedAt: input.at,
        error: null,
      })
      .onConflictDoUpdate({
        target: peopleAccounts.id,
        // Своя зноска (`note`) — не з майданчика, читання її не чіпає.
        set: {
          handle: sql`excluded.handle`,
          name: sql`excluded.name`,
          avatar: sql`excluded.avatar`,
          followers: sql`excluded.followers`,
          bio: sql`excluded.bio`,
          checkedAt: sql`excluded.checked_at`,
          error: null,
        },
      })
      .run();
  }

  /** Своя зноска «хто це». `null` — прибрати. */
  setNote(id: string, note: string | null) {
    this.db.update(peopleAccounts).set({ note }).where(eq(peopleAccounts.id, id)).run();
  }

  /** Чи стежить канал за цією людиною: правити зноску можна лише своїм людям. */
  follows(owner: string, id: string): boolean {
    return (
      this.db
        .select({ id: peopleFollows.accountId })
        .from(peopleFollows)
        .where(and(eq(peopleFollows.owner, owner), eq(peopleFollows.accountId, id)))
        .get() !== undefined
    );
  }

  markAccount(id: string, patch: { error: string | null; at: number }) {
    this.db.update(peopleAccounts)
      .set({ error: patch.error, checkedAt: patch.at })
      .where(eq(peopleAccounts.id, id))
      .run();
  }

  /** Узяти людину в список каналу. Уже взята лишається як була, разом із вимкненням. */
  follow(owner: string, id: string, at: number = Date.now()) {
    this.db.insert(peopleFollows).values({ owner, accountId: id, enabled: 1, addedAt: at }).onConflictDoNothing().run();
  }

  /**
   * Прибрати людину зі списку каналу. Коли за нею вже не стежить жоден наш
   * канал, вона йде й із каталогу — разом зі своїми постами.
   */
  unfollow(owner: string, id: string) {
    this.db.transaction((tx) => {
      tx.delete(peopleFollows).where(and(eq(peopleFollows.owner, owner), eq(peopleFollows.accountId, id))).run();
      const left =
        tx.select({ n: sql<number>`count(*)` }).from(peopleFollows).where(eq(peopleFollows.accountId, id)).get()?.n ?? 0;
      if (left === 0) tx.delete(peopleAccounts).where(eq(peopleAccounts.id, id)).run();
    });
  }

  setEnabled(owner: string, id: string, enabled: boolean) {
    return this.db
      .update(peopleFollows)
      .set({ enabled: enabled ? 1 : 0 })
      .where(and(eq(peopleFollows.owner, owner), eq(peopleFollows.accountId, id)))
      .run();
  }

  /** Дзвіночок «повідомляти про нове». Уже ввімкнений лишає свою мить: повторне «так» нічого не скидає. */
  setNotify(owner: string, id: string, on: boolean, at: number = Date.now()) {
    return this.db
      .update(peopleFollows)
      .set({ notifySince: on ? sql`coalesce(${peopleFollows.notifySince}, ${at})` : null })
      .where(and(eq(peopleFollows.owner, owner), eq(peopleFollows.accountId, id)))
      .run();
  }

  /**
   * Пости людини. Закріплений, який відкріпили, перестає бути закріпленим:
   * профіль показує рівно один, і він — серед прочитаного.
   *
   * Повертає, скільки з них ми бачимо вперше.
   */
  savePosts(accountId: string, posts: Post[], at: number = Date.now()): number {
    if (posts.length === 0) return 0;
    const ids = posts.map((p) => p.id);
    const known = new Set(
      this.db.select({ id: peoplePosts.id }).from(peoplePosts).where(inArray(peoplePosts.id, ids)).all().map((r) => r.id),
    );
    const shiftBefore = at - SHIFT_GAP_MS;

    this.db.transaction((tx) => {
      if (posts.some((p) => p.pinned)) {
        tx.update(peoplePosts).set({ pinned: 0 }).where(eq(peoplePosts.accountId, accountId)).run();
      }
      for (const p of posts) {
        tx.insert(peoplePosts)
          .values({
            id: p.id,
            accountId,
            url: p.url,
            text: p.text,
            publishedAt: p.publishedAt,
            firstSeen: at,
            seenAt: at,
            pinned: p.pinned ? 1 : 0,
            quoteJson: p.quote ? JSON.stringify(p.quote) : null,
            mediaJson: p.media.length ? JSON.stringify(p.media) : null,
            likes: p.likes,
            reposts: p.reposts,
            replies: p.replies,
            quotes: p.quotes,
            bookmarks: p.bookmarks,
            views: p.views,
          })
          .onConflictDoUpdate({
            target: peoplePosts.id,
            set: {
              // Пост можна відредагувати — текст і медіа беремо свіжі.
              text: sql`excluded.text`,
              pinned: sql`excluded.pinned`,
              quoteJson: sql`excluded.quote_json`,
              mediaJson: sql`excluded.media_json`,
              likes: sql`excluded.likes`,
              reposts: sql`excluded.reposts`,
              replies: sql`excluded.replies`,
              quotes: sql`excluded.quotes`,
              bookmarks: sql`excluded.bookmarks`,
              views: sql`excluded.views`,
              seenAt: sql`excluded.seen_at`,
              prevLikes: sql`CASE WHEN ${peoplePosts.seenAt} <= ${shiftBefore} THEN ${peoplePosts.likes} ELSE ${peoplePosts.prevLikes} END`,
              prevViews: sql`CASE WHEN ${peoplePosts.seenAt} <= ${shiftBefore} THEN ${peoplePosts.views} ELSE ${peoplePosts.prevViews} END`,
              prevSeen: sql`CASE WHEN ${peoplePosts.seenAt} <= ${shiftBefore} THEN ${peoplePosts.seenAt} ELSE ${peoplePosts.prevSeen} END`,
            },
          })
          .run();
      }
    });

    return ids.filter((id) => !known.has(id)).length;
  }

  /** Стрічка каналу: пости його людей від `since`, свіжі першими. */
  feed(owner: string, since: number): FeedPostRow[] {
    return this.db
      .select({
        post: peoplePosts,
        handle: peopleAccounts.handle,
        name: peopleAccounts.name,
        avatar: peopleAccounts.avatar,
        platform: peopleAccounts.platform,
      })
      .from(peoplePosts)
      .innerJoin(peopleAccounts, eq(peopleAccounts.id, peoplePosts.accountId))
      .innerJoin(peopleFollows, and(eq(peopleFollows.accountId, peoplePosts.accountId), eq(peopleFollows.owner, owner)))
      .where(gte(peoplePosts.publishedAt, since))
      .orderBy(desc(peoplePosts.publishedAt))
      .all()
      .map((r) => ({ ...r.post, handle: r.handle, name: r.name, avatar: r.avatar, platform: r.platform }));
  }

  /** Один пост разом з автором — для перекладу. */
  post(id: string): FeedPostRow | null {
    const row = this.db
      .select({
        post: peoplePosts,
        handle: peopleAccounts.handle,
        name: peopleAccounts.name,
        avatar: peopleAccounts.avatar,
        platform: peopleAccounts.platform,
      })
      .from(peoplePosts)
      .innerJoin(peopleAccounts, eq(peopleAccounts.id, peoplePosts.accountId))
      .where(eq(peoplePosts.id, id))
      .get();
    return row ? { ...row.post, handle: row.handle, name: row.name, avatar: row.avatar, platform: row.platform } : null;
  }

  translations(postIds: string[]): TranslationRow[] {
    if (postIds.length === 0) return [];
    return this.db.select().from(peopleTranslations).where(inArray(peopleTranslations.postId, postIds)).all();
  }

  saveTranslation(row: TranslationRow) {
    this.db.insert(peopleTranslations)
      .values(row)
      .onConflictDoUpdate({
        target: peopleTranslations.postId,
        set: {
          source: sql`excluded.source`,
          text: sql`excluded.text`,
          quote: sql`excluded.quote`,
          provider: sql`excluded.provider`,
          model: sql`excluded.model`,
          modelTitle: sql`excluded.model_title`,
          costUsd: sql`excluded.cost_usd`,
          createdAt: sql`excluded.created_at`,
        },
      })
      .run();
  }

  /** Найсвіжіший відомий пост кожної людини каталогу. */
  lastPosts(): Map<string, number> {
    const rows = this.db
      .select({ accountId: peoplePosts.accountId, at: sql<number>`max(${peoplePosts.publishedAt})` })
      .from(peoplePosts)
      .groupBy(peoplePosts.accountId)
      .all();
    return new Map(rows.map((r) => [r.accountId, r.at]));
  }

  /**
   * Старе — геть. Лишаються закріплений (поки висить у профілі) і останні
   * `keepLatest` постів кожної людини, хоч які давні: Sutskever пише раз на
   * кілька місяців, і без них у нього ніколи не набралось би на типовий пост.
   */
  prunePosts(before: number, keepLatest: number) {
    return this.db.run(sql`
      DELETE FROM ${peoplePosts}
      WHERE published_at < ${before} AND pinned = 0
        AND id NOT IN (
          SELECT id FROM (
            SELECT id, ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY published_at DESC) AS place
            FROM ${peoplePosts}
          ) WHERE place <= ${keepLatest}
        )
    `);
  }

  startSweep(owner: string, reason: "hand" | "auto", at: number = Date.now()): number {
    return this.db.insert(peopleSweeps).values({ startedAt: at, reason, owner }).returning({ id: peopleSweeps.id }).get()?.id ?? 0;
  }

  finishSweep(id: number, patch: { accounts: number; posts: number; fresh: number; error: string | null }) {
    this.db.update(peopleSweeps)
      .set({ finishedAt: Date.now(), ...patch })
      .where(eq(peopleSweeps.id, id))
      .run();
  }

  lastSweep(owner: string): PeopleSweepRow | null {
    return (
      this.db.select().from(peopleSweeps).where(eq(peopleSweeps.owner, owner)).orderBy(desc(peopleSweeps.id)).limit(1).get() ??
      null
    );
  }

  /**
   * Межа «нового»: коли закінчився передостанній обхід каналу. Що з'явилось
   * пізніше — принесене останнім обходом (або людиною, доданою після нього).
   * `null` — обходів менше двох.
   */
  newSince(owner: string): number | null {
    const rows = this.db
      .select({ finishedAt: peopleSweeps.finishedAt })
      .from(peopleSweeps)
      .where(eq(peopleSweeps.owner, owner))
      .orderBy(desc(peopleSweeps.id))
      .limit(2)
      .all();
    return rows[1]?.finishedAt ?? null;
  }

  closeInterruptedSweeps() {
    this.db.update(peopleSweeps)
      .set({ finishedAt: sql`${peopleSweeps.startedAt}`, error: "обхід обірвався разом із сервером" })
      .where(sql`${peopleSweeps.finishedAt} IS NULL`)
      .run();
  }

  /** Узяти список людей іншого нашого каналу. Те, що вже є, лишається як було. */
  copy(from: string, to: string, at: number = Date.now()): number {
    return this.db.run(sql`
    INSERT OR IGNORE INTO ${peopleFollows} (owner, account_id, enabled, added_at)
    SELECT ${to}, account_id, enabled, ${at} FROM ${peopleFollows} WHERE owner = ${from}
  `).changes;
  }

  /** Список, складений до появи каналів, — першому підключеному. */
  adoptOrphans(owner: string) {
    this.db.transaction((tx) => {
      tx.run(sql`UPDATE OR IGNORE ${peopleFollows} SET owner = ${owner} WHERE owner = ''`);
      tx.run(sql`UPDATE ${peopleSweeps} SET owner = ${owner} WHERE owner = '' OR owner IS NULL`);
    });
  }
}
