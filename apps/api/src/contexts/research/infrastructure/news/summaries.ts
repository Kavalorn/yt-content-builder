import { and, eq, inArray } from "drizzle-orm";
import { PROVIDER_IDS } from "@ycb/contracts";
import { db } from "../../../../platform/database/connection";
import { settingsService } from "../../../settings/public-api";
import { newsFits, newsSummaries } from "../persistence/schema";
import { readChoice, type SummaryChoice } from "../../domain/news/summary";

/**
 * Пам'ять коротких змістів і вибір моделі, якою їх складати.
 *
 * Вибір — одне значення на всю програму, а не на канал: переказ статті не
 * залежить від того, у чиїй стрічці вона трапилась. Лежить у наскрізних
 * налаштуваннях, як і решта того, що правлять із панелі.
 */

export type SummaryRow = typeof newsSummaries.$inferSelect;

export const summaryRow = (storyId: string): SummaryRow | null =>
  db.select().from(newsSummaries).where(eq(newsSummaries.storyId, storyId)).get() ?? null;

/** Змісти кількох новин одним запитом — для сторінки стрічки. */
export const summaryRows = (storyIds: string[]): SummaryRow[] =>
  storyIds.length
    ? db.select().from(newsSummaries).where(inArray(newsSummaries.storyId, storyIds)).all()
    : [];

/** Записати зміст. Складений заново перекриває попередній. */
export function saveSummary(row: SummaryRow) {
  const { storyId, ...rest } = row;
  db.insert(newsSummaries)
    .values(row)
    .onConflictDoUpdate({ target: newsSummaries.storyId, set: rest })
    .run();
}

// ── під канал ───────────────────────────────────────────────────────────────

export type FitRow = typeof newsFits.$inferSelect;

/** Оцінка новини для каналу — лише зроблена з тим самим профілем, що зараз. */
export const fitRow = (owner: string, storyId: string, profile: string): FitRow | null =>
  db
    .select()
    .from(newsFits)
    .where(and(eq(newsFits.owner, owner), eq(newsFits.storyId, storyId), eq(newsFits.profile, profile)))
    .get() ?? null;

/** Оцінки сторінки стрічки одним запитом. */
export const fitRows = (owner: string, storyIds: string[], profile: string): FitRow[] =>
  storyIds.length
    ? db
        .select()
        .from(newsFits)
        .where(
          and(eq(newsFits.owner, owner), eq(newsFits.profile, profile), inArray(newsFits.storyId, storyIds)),
        )
        .all()
    : [];

export function saveFit(row: FitRow) {
  const { owner, storyId, ...rest } = row;
  db.insert(newsFits)
    .values(row)
    .onConflictDoUpdate({ target: [newsFits.owner, newsFits.storyId], set: rest })
    .run();
}

const MODEL_KEY = "news_summary_model";

export const savedSummaryModel = (): SummaryChoice =>
  readChoice(settingsService.get(MODEL_KEY), PROVIDER_IDS);

export const saveSummaryModel = (choice: SummaryChoice) =>
  settingsService.set(MODEL_KEY, JSON.stringify(choice));
