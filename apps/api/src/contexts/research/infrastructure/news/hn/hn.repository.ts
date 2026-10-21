import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, notInArray, sql } from "drizzle-orm";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../../../platform/database/database.module";
import { HnSeries, type HnPoint, type HnSample, type HnTick } from "../../../domain/news/hn-series";
import { hnItems, hnSamples, hnTicks } from "../../persistence/schema";
import type { HnAuthor, HnHit } from "./hacker-news.api";

/** Пам'ять часових рядів Hacker News. */

/** SQLite терпить і більше, але так запити лишаються читабельними в журналі. */
const CHUNK = 500;

export type HnTickRecord = HnTick & { kind: "young" | "older"; items: number; ranked: boolean; error: string | null };

export type HnTrailInput = { createdAt: number; bestRank: number | null; samples: HnSample[] };

type Known = { score: number; comments: number; rank: number | null; bestRank: number | null; frontAt: number | null };

@Injectable()
export class HnRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /**
   * Прочитане обходом: історія — останнім станом, замір — лише коли щось
   * змінилось. `ranks` — місця в рейтингу; `null` — рейтинг не прочитався, і
   * місце лишається тим, що було, а не стає «не на головній».
   */
  record(hits: readonly HnHit[], ranks: ReadonlyMap<number, number> | null, at: number): { fresh: number; samples: number } {
    if (hits.length === 0) return { fresh: 0, samples: 0 };
    const known = this.known(hits.map((h) => h.id));
    let fresh = 0;
    let samples = 0;

    this.db.transaction((tx) => {
      for (const hit of hits) {
        const prev = known.get(hit.id) ?? null;
        const position = ranks ? (ranks.get(hit.id) ?? null) : null;
        const point: HnPoint = {
          score: hit.score,
          comments: hit.comments,
          rank: ranks ? HnSeries.frontRank(position) : (prev?.rank ?? null),
        };
        const bestRank =
          position === null ? (prev?.bestRank ?? null) : Math.min(position, prev?.bestRank ?? position);
        const frontAt = prev?.frontAt ?? (point.rank !== null ? at : null);

        tx.insert(hnItems)
          .values({
            id: hit.id,
            title: hit.title,
            url: hit.url,
            author: hit.author,
            kind: hit.kind,
            createdAt: hit.createdAt,
            firstSeen: at,
            seenAt: at,
            score: point.score,
            comments: point.comments,
            rank: point.rank,
            bestRank,
            frontAt,
          })
          .onConflictDoUpdate({
            target: hnItems.id,
            set: {
              title: hit.title,
              url: hit.url,
              seenAt: at,
              score: point.score,
              comments: point.comments,
              rank: point.rank,
              bestRank,
              frontAt,
            },
          })
          .run();

        if (prev === null) fresh += 1;
        if (HnSeries.changed(prev, point)) {
          tx.insert(hnSamples)
            .values({ itemId: hit.id, at, score: point.score, comments: point.comments, rank: point.rank })
            .onConflictDoNothing()
            .run();
          samples += 1;
        }
      }
    });

    return { fresh, samples };
  }

  logTick(tick: HnTickRecord) {
    this.db.insert(hnTicks).values({ ...tick, ranked: tick.ranked ? 1 : 0 }).run();
  }

  /** Підсумок на 48-й годині — останній відомий стан. Мертві історії до цього вже не змінюються. */
  finalize(createdBefore: number, at: number): number {
    return this.db
      .update(hnItems)
      .set({ finalScore: sql`${hnItems.score}`, finalComments: sql`${hnItems.comments}`, finalAt: at })
      .where(and(lt(hnItems.createdAt, createdBefore), isNull(hnItems.finalAt)))
      .run().changes;
  }

  /** Автори, про яких ще не питали, — спершу найсвіжіших історій. */
  authorsToCheck(limit: number): string[] {
    return this.db
      .selectDistinct({ author: hnItems.author, createdAt: hnItems.createdAt })
      .from(hnItems)
      .where(and(isNull(hnItems.authorChecked), sql`${hnItems.author} <> ''`))
      .orderBy(desc(hnItems.createdAt))
      .limit(limit * 4)
      .all()
      .map((r) => r.author)
      .filter((author, i, all) => all.indexOf(author) === i)
      .slice(0, limit);
  }

  /** Карма — на момент першого запиту: так вона ближча до тієї, з якою автор публікував. */
  setAuthor(author: string, info: HnAuthor | null, at: number) {
    this.db
      .update(hnItems)
      .set({ authorKarma: info?.karma ?? null, authorSince: info?.since ?? null, authorChecked: at })
      .where(and(eq(hnItems.author, author), isNull(hnItems.authorChecked)))
      .run();
  }

  /** Дозрілі історії, чиї заміри ще не проріджено. */
  toThin(createdBefore: number, limit: number): { id: number; createdAt: number }[] {
    return this.db
      .select({ id: hnItems.id, createdAt: hnItems.createdAt })
      .from(hnItems)
      .where(and(lt(hnItems.createdAt, createdBefore), isNotNull(hnItems.finalAt), eq(hnItems.thinned, 0)))
      .orderBy(asc(hnItems.createdAt))
      .limit(limit)
      .all();
  }

  samplesOf(id: number): HnSample[] {
    return this.db
      .select({ at: hnSamples.at, score: hnSamples.score, comments: hnSamples.comments, rank: hnSamples.rank })
      .from(hnSamples)
      .where(eq(hnSamples.itemId, id))
      .orderBy(asc(hnSamples.at))
      .all();
  }

  /** Лишити тільки заміри з `keep` і позначити історію проріджуваною. */
  keepSamples(id: number, keep: ReadonlySet<number>) {
    this.db.transaction((tx) => {
      tx.delete(hnSamples)
        .where(and(eq(hnSamples.itemId, id), notInArray(hnSamples.at, [...keep])))
        .run();
      tx.update(hnItems).set({ thinned: 1 }).where(eq(hnItems.id, id)).run();
    });
  }

  /** Що потрібно для графіка: вік, найвище місце й заміри — за id історій. */
  trails(ids: readonly number[]): Map<number, HnTrailInput> {
    const trails = new Map<number, HnTrailInput>();
    for (let i = 0; i < ids.length; i += CHUNK) {
      const part = ids.slice(i, i + CHUNK);
      const items = this.db
        .select({ id: hnItems.id, createdAt: hnItems.createdAt, bestRank: hnItems.bestRank })
        .from(hnItems)
        .where(inArray(hnItems.id, part))
        .all();
      for (const item of items) trails.set(item.id, { createdAt: item.createdAt, bestRank: item.bestRank, samples: [] });

      const rows = this.db
        .select({
          itemId: hnSamples.itemId,
          at: hnSamples.at,
          score: hnSamples.score,
          comments: hnSamples.comments,
          rank: hnSamples.rank,
        })
        .from(hnSamples)
        .where(inArray(hnSamples.itemId, part))
        .orderBy(asc(hnSamples.at))
        .all();
      for (const { itemId, ...sample } of rows) trails.get(itemId)?.samples.push(sample);
    }
    return trails;
  }

  /** Історії, що бували на головній, — опубліковані від `since`. */
  frontPageSince(since: number): number[] {
    return this.db
      .select({ id: hnItems.id })
      .from(hnItems)
      .where(and(gte(hnItems.createdAt, since), isNotNull(hnItems.frontAt)))
      .all()
      .map((row) => row.id);
  }

  /** Останній замір кожної з історій до мити `at` — разом із часом її публікації. */
  lastBefore(ids: readonly number[], at: number): Map<number, { createdAt: number; sample: HnSample | null }> {
    const found = new Map<number, { createdAt: number; sample: HnSample | null }>();
    for (let i = 0; i < ids.length; i += CHUNK) {
      const rows = this.db
        .select({
          id: hnItems.id,
          createdAt: hnItems.createdAt,
          at: sql<number | null>`(SELECT at FROM hn_samples WHERE item_id = ${hnItems.id} AND at <= ${at} ORDER BY at DESC LIMIT 1)`,
          score: sql<number | null>`(SELECT score FROM hn_samples WHERE item_id = ${hnItems.id} AND at <= ${at} ORDER BY at DESC LIMIT 1)`,
        })
        .from(hnItems)
        .where(inArray(hnItems.id, ids.slice(i, i + CHUNK)))
        .all();
      for (const row of rows) {
        found.set(row.id, {
          createdAt: row.createdAt,
          sample: row.at === null || row.score === null ? null : { at: row.at, score: row.score, comments: 0, rank: null },
        });
      }
    }
    return found;
  }

  /** Вдалі обходи від `since` — за зростанням часу. */
  ticks(since: number): HnTick[] {
    return this.db
      .select({ at: hnTicks.at, createdFrom: hnTicks.createdFrom, createdTo: hnTicks.createdTo, minScore: hnTicks.minScore })
      .from(hnTicks)
      .where(and(gte(hnTicks.at, since), isNull(hnTicks.error)))
      .orderBy(asc(hnTicks.at))
      .all();
  }

  private known(ids: readonly number[]): Map<number, Known> {
    const known = new Map<number, Known>();
    for (let i = 0; i < ids.length; i += CHUNK) {
      const rows = this.db
        .select({
          id: hnItems.id,
          score: hnItems.score,
          comments: hnItems.comments,
          rank: hnItems.rank,
          bestRank: hnItems.bestRank,
          frontAt: hnItems.frontAt,
        })
        .from(hnItems)
        .where(inArray(hnItems.id, ids.slice(i, i + CHUNK)))
        .all();
      for (const { id, ...state } of rows) known.set(id, state);
    }
    return known;
  }
}
