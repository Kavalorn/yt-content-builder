import { Inject, Injectable } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { peopleFits, peopleSummaries, peopleSummaryErrors } from "../persistence/schema";

export type PostSummaryRow = typeof peopleSummaries.$inferSelect;
export type PostFitRow = typeof peopleFits.$inferSelect;
export type PostSummaryErrorRow = typeof peopleSummaryErrors.$inferSelect;

/**
 * Короткі змісти постів, оцінки «під канал» і невдалі спроби — як
 * `NewsSummaryRepository`, лише для постів людей. Модель — та сама, що в
 * новин: її вибір лежить там.
 */
@Injectable()
export class PeopleSummaryRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  summary(postId: string): PostSummaryRow | null {
    return this.db.select().from(peopleSummaries).where(eq(peopleSummaries.postId, postId)).get() ?? null;
  }

  summaries(postIds: string[]): PostSummaryRow[] {
    if (!postIds.length) return [];
    return this.db.select().from(peopleSummaries).where(inArray(peopleSummaries.postId, postIds)).all();
  }

  /** Складений заново перекриває попередній. */
  saveSummary(row: PostSummaryRow) {
    const { postId, ...rest } = row;
    this.db.insert(peopleSummaries).values(row).onConflictDoUpdate({ target: peopleSummaries.postId, set: rest }).run();
  }

  /** Лише оцінка, зроблена з тим самим профілем каналу, що зараз. */
  fit(owner: string, postId: string, profile: string): PostFitRow | null {
    return (
      this.db
        .select()
        .from(peopleFits)
        .where(and(eq(peopleFits.owner, owner), eq(peopleFits.postId, postId), eq(peopleFits.profile, profile)))
        .get() ?? null
    );
  }

  fits(owner: string, postIds: string[], profile: string): PostFitRow[] {
    if (!postIds.length) return [];
    return this.db
      .select()
      .from(peopleFits)
      .where(and(eq(peopleFits.owner, owner), eq(peopleFits.profile, profile), inArray(peopleFits.postId, postIds)))
      .all();
  }

  saveFit(row: PostFitRow) {
    const { owner, postId, ...rest } = row;
    this.db
      .insert(peopleFits)
      .values(row)
      .onConflictDoUpdate({ target: [peopleFits.owner, peopleFits.postId], set: rest })
      .run();
  }

  errors(owner: string, postIds: string[]): PostSummaryErrorRow[] {
    if (!postIds.length) return [];
    return this.db
      .select()
      .from(peopleSummaryErrors)
      .where(and(eq(peopleSummaryErrors.owner, owner), inArray(peopleSummaryErrors.postId, postIds)))
      .all();
  }

  /** Лише остання: попередня нічого вже не пояснює. */
  saveError(row: PostSummaryErrorRow) {
    const { owner, postId, ...rest } = row;
    this.db
      .insert(peopleSummaryErrors)
      .values(row)
      .onConflictDoUpdate({ target: [peopleSummaryErrors.owner, peopleSummaryErrors.postId], set: rest })
      .run();
  }

  clearError(owner: string, postId: string) {
    this.db
      .delete(peopleSummaryErrors)
      .where(and(eq(peopleSummaryErrors.owner, owner), eq(peopleSummaryErrors.postId, postId)))
      .run();
  }
}
