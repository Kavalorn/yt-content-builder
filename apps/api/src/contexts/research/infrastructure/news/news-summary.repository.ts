import { Inject, Injectable } from "@nestjs/common";
import { PROVIDER_IDS } from "@ycb/contracts";
import { and, eq, inArray } from "drizzle-orm";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import { SettingsService } from "../../../settings/public-api";
import { NewsSummaryRules, type SummaryChoice } from "../../domain/news/summary";
import { newsFits, newsSummaries, newsSummaryErrors } from "../persistence/schema";

export type SummaryRow = typeof newsSummaries.$inferSelect;
export type FitRow = typeof newsFits.$inferSelect;
export type SummaryErrorRow = typeof newsSummaryErrors.$inferSelect;

/** Одна модель на всю програму: переказ статті не залежить від каналу. */
const MODEL_KEY = "news_summary_model";

/** Короткі змісти новин, оцінки «під канал», невдалі спроби й вибір моделі, якою їх складати. */
@Injectable()
export class NewsSummaryRepository {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly settings: SettingsService,
  ) {}

  summary(storyId: string): SummaryRow | null {
    return this.db.select().from(newsSummaries).where(eq(newsSummaries.storyId, storyId)).get() ?? null;
  }

  summaries(storyIds: string[]): SummaryRow[] {
    if (!storyIds.length) return [];
    return this.db.select().from(newsSummaries).where(inArray(newsSummaries.storyId, storyIds)).all();
  }

  /** Складений заново перекриває попередній. */
  saveSummary(row: SummaryRow) {
    const { storyId, ...rest } = row;
    this.db.insert(newsSummaries).values(row).onConflictDoUpdate({ target: newsSummaries.storyId, set: rest }).run();
  }

  /** Лише оцінка, зроблена з тим самим профілем каналу, що зараз. */
  fit(owner: string, storyId: string, profile: string): FitRow | null {
    return (
      this.db
        .select()
        .from(newsFits)
        .where(and(eq(newsFits.owner, owner), eq(newsFits.storyId, storyId), eq(newsFits.profile, profile)))
        .get() ?? null
    );
  }

  fits(owner: string, storyIds: string[], profile: string): FitRow[] {
    if (!storyIds.length) return [];
    return this.db
      .select()
      .from(newsFits)
      .where(and(eq(newsFits.owner, owner), eq(newsFits.profile, profile), inArray(newsFits.storyId, storyIds)))
      .all();
  }

  /** Усі оцінки каналу під цю нішу — для порядку за оцінкою по всій стрічці, а не лише сторінці. */
  fitScores(owner: string, profile: string): { storyId: string; score: number }[] {
    return this.db
      .select({ storyId: newsFits.storyId, score: newsFits.score })
      .from(newsFits)
      .where(and(eq(newsFits.owner, owner), eq(newsFits.profile, profile)))
      .all();
  }

  saveFit(row: FitRow) {
    const { owner, storyId, ...rest } = row;
    this.db
      .insert(newsFits)
      .values(row)
      .onConflictDoUpdate({ target: [newsFits.owner, newsFits.storyId], set: rest })
      .run();
  }

  errors(owner: string, storyIds: string[]): SummaryErrorRow[] {
    if (!storyIds.length) return [];
    return this.db
      .select()
      .from(newsSummaryErrors)
      .where(and(eq(newsSummaryErrors.owner, owner), inArray(newsSummaryErrors.storyId, storyIds)))
      .all();
  }

  /** Лише остання: попередня нічого вже не пояснює. */
  saveError(row: SummaryErrorRow) {
    const { owner, storyId, ...rest } = row;
    this.db
      .insert(newsSummaryErrors)
      .values(row)
      .onConflictDoUpdate({ target: [newsSummaryErrors.owner, newsSummaryErrors.storyId], set: rest })
      .run();
  }

  clearError(owner: string, storyId: string) {
    this.db
      .delete(newsSummaryErrors)
      .where(and(eq(newsSummaryErrors.owner, owner), eq(newsSummaryErrors.storyId, storyId)))
      .run();
  }

  model(): SummaryChoice {
    return NewsSummaryRules.readChoice(this.settings.get(MODEL_KEY), PROVIDER_IDS);
  }

  saveModel(choice: SummaryChoice) {
    this.settings.set(MODEL_KEY, JSON.stringify(choice));
  }
}
