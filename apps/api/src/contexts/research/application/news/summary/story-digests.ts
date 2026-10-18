import { PROVIDER_IDS, type StoryAccessKind, type StoryFit, type StorySummary } from "@ycb/contracts";
import { ACCESS_KINDS, NewsSummaryRules } from "../../../domain/news/summary";
import type { FitRow, SummaryRow } from "../../../infrastructure/news/news-summary.repository";

export class StoryDigests {
  static summary(row: SummaryRow): StorySummary {
    const parsed = NewsSummaryRules.parseSummary(row.text) ?? { gist: row.text.slice(0, 500), points: [] };
    return {
      gist: parsed.gist,
      points: parsed.points,
      basis: row.basis === "discussion" ? "discussion" : "article",
      sourceUrl: row.sourceUrl,
      provider: PROVIDER_IDS.find((p) => p === row.provider) ?? "anthropic",
      model: row.model,
      modelTitle: row.modelTitle,
      costUsd: row.costUsd,
      createdAt: row.createdAt,
    };
  }

  static fit(row: FitRow): StoryFit {
    return {
      score: row.score,
      why: row.why,
      viral: row.viral === null ? null : { score: row.viral, why: row.viralWhy ?? "" },
      // У базі — рядок: незнайомий вид (зіпсований руками) — як не оцінено.
      access: StoryDigests.accessKind(row.access) ? { kind: row.access, how: row.accessHow ?? "" } : null,
      model: row.model,
      modelTitle: row.modelTitle,
      createdAt: row.createdAt,
    };
  }

  private static accessKind(value: string | null): value is StoryAccessKind {
    return (ACCESS_KINDS as readonly (string | null)[]).includes(value);
  }
}
