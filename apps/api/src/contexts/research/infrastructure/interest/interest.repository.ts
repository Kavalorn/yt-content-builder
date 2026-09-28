import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import type { DayValue, InterestSource } from "../../domain/interest/interest";
import { interestPoints, interestSeries, interestTopics } from "../persistence/schema";

/** Пам'ять інтересу до тем: теми наших каналів і ряди джерел, спільні для всіх. */

export type TopicRow = typeof interestTopics.$inferSelect;
export type SeriesRow = typeof interestSeries.$inferSelect;
export type SeriesKey = { source: InterestSource; key: string };

/**
 * Ряди, які тримає тема.
 *
 * Hacker News шукається самою назвою, тож і ключ у нього — назва в нижньому
 * регістрі: «Bun» і «bun» — один ряд.
 */
export const seriesOf = (topic: Pick<TopicRow, "title" | "wiki">): SeriesKey[] => [
  ...(topic.wiki ? [{ source: "wiki" as const, key: topic.wiki }] : []),
  { source: "hn" as const, key: topic.title.toLowerCase() },
];

const sameKey = (a: SeriesKey, b: SeriesKey) => a.source === b.source && a.key === b.key;

@Injectable()
export class InterestRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  topics(owner: string): TopicRow[] {
    return this.db
      .select()
      .from(interestTopics)
      .where(eq(interestTopics.owner, owner))
      .orderBy(asc(interestTopics.id))
      .all();
  }

  topic(owner: string, id: number): TopicRow | null {
    return (
      this.db
        .select()
        .from(interestTopics)
        .where(and(eq(interestTopics.owner, owner), eq(interestTopics.id, id)))
        .get() ?? null
    );
  }

  addTopic(owner: string, topic: { title: string; wiki: string | null }, at: number = Date.now()): TopicRow {
    return this.db
      .insert(interestTopics)
      .values({ owner, title: topic.title, wiki: topic.wiki, addedAt: at })
      .returning()
      .get();
  }

  /** Разом із рядами, яких більше не тримає жодна тема — нічия тема їх уже не покаже. */
  removeTopic(owner: string, id: number) {
    const topic = this.topic(owner, id);
    if (!topic) return;
    this.db.transaction((tx) => {
      tx.delete(interestTopics).where(eq(interestTopics.id, id)).run();
      const left = tx.select().from(interestTopics).all().flatMap(seriesOf);
      for (const key of seriesOf(topic)) {
        if (left.some((k) => sameKey(k, key))) continue;
        tx.delete(interestPoints)
          .where(and(eq(interestPoints.source, key.source), eq(interestPoints.key, key.key)))
          .run();
        tx.delete(interestSeries)
          .where(and(eq(interestSeries.source, key.source), eq(interestSeries.key, key.key)))
          .run();
      }
    });
  }

  /** Усі ряди, які тримає хоч одна тема, — без повторів. */
  wantedSeries(): SeriesKey[] {
    const out: SeriesKey[] = [];
    for (const key of this.db.select().from(interestTopics).all().flatMap(seriesOf)) {
      if (!out.some((k) => sameKey(k, key))) out.push(key);
    }
    return out;
  }

  series(key: SeriesKey): SeriesRow | null {
    return (
      this.db
        .select()
        .from(interestSeries)
        .where(and(eq(interestSeries.source, key.source), eq(interestSeries.key, key.key)))
        .get() ?? null
    );
  }

  /**
   * Прочитане з джерела — поверх того, що було.
   *
   * Прочитаний проміжок замінюється цілком: бали на Hacker News і вчорашні
   * перегляди доростають, і старе число в ньому — просто застаріле. Покриття
   * лише розширюється: прочитати хвіст не означає забути початок.
   */
  saveRead(key: SeriesKey, from: number, read: { points: DayValue[]; toDay: number | null }, at: number = Date.now()) {
    const prev = this.series(key);
    const upTo = read.toDay ?? from - 1;
    this.db.transaction((tx) => {
      if (upTo >= from) {
        tx.delete(interestPoints)
          .where(
            and(
              eq(interestPoints.source, key.source),
              eq(interestPoints.key, key.key),
              gte(interestPoints.day, from),
              lte(interestPoints.day, upTo),
            ),
          )
          .run();
        for (const p of read.points) {
          if (p.day < from || p.day > upTo) continue;
          tx.insert(interestPoints).values({ source: key.source, key: key.key, day: p.day, value: p.value }).run();
        }
      }

      const fromDay = prev?.fromDay !== null && prev?.fromDay !== undefined ? Math.min(prev.fromDay, from) : from;
      const toDay = Math.max(prev?.toDay ?? upTo, upTo);
      tx.insert(interestSeries)
        .values({ source: key.source, key: key.key, fromDay, toDay, checkedAt: at, error: null })
        .onConflictDoUpdate({
          target: [interestSeries.source, interestSeries.key],
          set: { fromDay, toDay, checkedAt: at, error: null },
        })
        .run();
    });
  }

  /** Невдача не стирає прочитаного раніше — лише каже, чому цього разу не вийшло. */
  markFailed(key: SeriesKey, error: string, at: number = Date.now()) {
    this.db
      .insert(interestSeries)
      .values({ source: key.source, key: key.key, checkedAt: at, error })
      .onConflictDoUpdate({
        target: [interestSeries.source, interestSeries.key],
        set: { checkedAt: at, error },
      })
      .run();
  }

  points(key: SeriesKey, fromDay: number): DayValue[] {
    return this.db
      .select({ day: interestPoints.day, value: interestPoints.value })
      .from(interestPoints)
      .where(
        and(
          eq(interestPoints.source, key.source),
          eq(interestPoints.key, key.key),
          gte(interestPoints.day, fromDay),
        ),
      )
      .all();
  }

  /** Теми, заведені до першого каналу, — першому підключеному. */
  adoptOrphans(owner: string) {
    this.db.run(sql`UPDATE ${interestTopics} SET owner = ${owner} WHERE owner = ''`);
  }
}
