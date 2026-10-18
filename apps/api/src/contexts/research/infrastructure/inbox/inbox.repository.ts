import { and, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import {
  newsFollows,
  newsHidden,
  newsRead,
  newsStories,
  peopleFollows,
  peoplePosts,
  peopleRead,
} from "../persistence/schema";

/** Що прийшло з підписок і ще не прочитане: пост людини чи матеріал джерела. */
export type InboxCandidate = {
  kind: "post" | "story";
  id: string;
  publishedAt: number;
  firstSeen: number;
  /** Коли на цій людині чи джерелі ввімкнули дзвіночок. */
  notifySince: number;
};

/** Пам'ять підписок: що з принесеного підписками канал уже прочитав. */
@Injectable()
export class InboxRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /**
   * Непрочитане, побачене вперше після дзвіночка. Чи це справді новина, а не
   * повернене обходом старе, вирішує `InboxArrival` — тут лише відбір із бази.
   * Прибране зі стрічки новин рукою сюди не йде: від нього вже відмовились.
   */
  candidates(owner: string): InboxCandidate[] {
    const posts = this.db
      .select({
        id: peoplePosts.id,
        publishedAt: peoplePosts.publishedAt,
        firstSeen: peoplePosts.firstSeen,
        notifySince: peopleFollows.notifySince,
      })
      .from(peoplePosts)
      .innerJoin(peopleFollows, and(eq(peopleFollows.accountId, peoplePosts.accountId), eq(peopleFollows.owner, owner)))
      .leftJoin(peopleRead, and(eq(peopleRead.postId, peoplePosts.id), eq(peopleRead.owner, owner)))
      .where(
        and(
          isNotNull(peopleFollows.notifySince),
          gt(peoplePosts.firstSeen, peopleFollows.notifySince),
          isNull(peopleRead.postId),
        ),
      )
      .all();

    const stories = this.db
      .select({
        id: newsStories.id,
        publishedAt: newsStories.publishedAt,
        firstSeen: newsStories.firstSeen,
        notifySince: newsFollows.notifySince,
      })
      .from(newsStories)
      .innerJoin(newsFollows, and(eq(newsFollows.sourceId, newsStories.sourceId), eq(newsFollows.owner, owner)))
      .leftJoin(newsRead, and(eq(newsRead.storyId, newsStories.id), eq(newsRead.owner, owner)))
      .leftJoin(newsHidden, and(eq(newsHidden.storyId, newsStories.id), eq(newsHidden.owner, owner)))
      .where(
        and(
          isNotNull(newsFollows.notifySince),
          gt(newsStories.firstSeen, newsFollows.notifySince),
          isNull(newsRead.storyId),
          isNull(newsHidden.storyId),
        ),
      )
      .all();

    return [
      ...posts.map((r) => ({ kind: "post" as const, ...r, notifySince: r.notifySince ?? 0 })),
      ...stories.map((r) => ({ kind: "story" as const, ...r, notifySince: r.notifySince ?? 0 })),
    ];
  }

  /** Позначити прочитаним. Чужого (поста, якого вже немає) позначка не створює. */
  markRead(owner: string, items: { kind: "post" | "story"; id: string }[], at: number = Date.now()) {
    const posts = items.filter((i) => i.kind === "post").map((i) => i.id);
    const stories = items.filter((i) => i.kind === "story").map((i) => i.id);
    this.db.transaction((tx) => {
      if (posts.length) {
        const known = tx.select({ id: peoplePosts.id }).from(peoplePosts).where(inArray(peoplePosts.id, posts)).all();
        if (known.length) {
          tx.insert(peopleRead).values(known.map((r) => ({ owner, postId: r.id, at }))).onConflictDoNothing().run();
        }
      }
      if (stories.length) {
        const known = tx.select({ id: newsStories.id }).from(newsStories).where(inArray(newsStories.id, stories)).all();
        if (known.length) {
          tx.insert(newsRead).values(known.map((r) => ({ owner, storyId: r.id, at }))).onConflictDoNothing().run();
        }
      }
    });
  }

  /** Скільки людей і джерел каналу з дзвіночком. */
  following(owner: string): { people: number; sources: number } {
    const people =
      this.db
        .select({ n: sql<number>`count(*)` })
        .from(peopleFollows)
        .where(and(eq(peopleFollows.owner, owner), isNotNull(peopleFollows.notifySince)))
        .get()?.n ?? 0;
    const sources =
      this.db
        .select({ n: sql<number>`count(*)` })
        .from(newsFollows)
        .where(and(eq(newsFollows.owner, owner), isNotNull(newsFollows.notifySince)))
        .get()?.n ?? 0;
    return { people, sources };
  }

  /** Прочитане ще без каналу — першому підключеному, разом зі списками. */
  adoptOrphans(owner: string) {
    this.db.transaction((tx) => {
      tx.run(sql`UPDATE OR IGNORE ${peopleRead} SET owner = ${owner} WHERE owner = ''`);
      tx.run(sql`UPDATE OR IGNORE ${newsRead} SET owner = ${owner} WHERE owner = ''`);
    });
  }
}
