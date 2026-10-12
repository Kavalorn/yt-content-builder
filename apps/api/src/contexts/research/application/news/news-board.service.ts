import { Injectable } from "@nestjs/common";
import type { NewsBoard, NewsSweepRow as WireNewsSweep, NewsStory } from "@ycb/contracts";
import { StoryScoring, type StorySort } from "../../domain/news/score";
import { Paging } from "../../domain/paging";
import type { SortDir } from "../../domain/trends/score";
import { NewsRepository, type NewsSweepRow } from "../../infrastructure/news/news.repository";
import { NewsConfig } from "./news.config";
import { NewsSourcesService } from "./news-sources.service";
import { NewsSweepService } from "./news-sweep.service";
import { StorySummaryService } from "./summary/story-summary.service";

const PAGE_SIZE = 80;
const DAY_MS = 86_400_000;

export type NewsFilters = {
  days?: number;
  sourceId?: string;
  sort?: StorySort;
  dir?: SortDir;
  withHidden?: boolean;
  /** Нуль — новини не потрібні, лише джерела й лічильники. */
  limit?: number;
  offset?: number;
};

type Scored = Omit<NewsStory, "summary" | "fit" | "summaryError">;

/** Стрічка джерел каналу: новини з балами відносно свого джерела, сторінками. */
@Injectable()
export class NewsBoardService {
  constructor(
    private readonly news: NewsRepository,
    private readonly sources: NewsSourcesService,
    private readonly sweeps: NewsSweepService,
    private readonly summaries: StorySummaryService,
  ) {}

  board(owner: string, filters: NewsFilters = {}): NewsBoard {
    const now = Date.now();
    const days = filters.days ?? NewsConfig.windowDays();
    const scored = this.scored(owner, now - days * DAY_MS, now);

    // Стрічка гортається, а не обрізається: порядок за джерелом інакше губив би цілі джерела.
    const ranked = StoryScoring.sort(this.filtered(scored, filters), filters.sort ?? "heat", filters.dir);
    const limit = Math.max(0, filters.limit ?? PAGE_SIZE);
    const offset = Paging.clampOffset(filters.offset ?? 0, limit, ranked.length);
    const page = limit === 0 ? [] : ranked.slice(offset, offset + limit);

    const perSource = new Map<string, number>();
    for (const story of scored) perSource.set(story.sourceId, (perSource.get(story.sourceId) ?? 0) + 1);

    return {
      stories: this.withDigests(owner, page),
      sources: this.sources.list(owner, perSource),
      sweep: {
        ...this.sweeps.progress(owner),
        last: NewsBoardService.toWireSweep(this.news.lastSweep(owner)),
        nextAt: this.sweeps.nextAt(owner),
      },
      window: { days },
      counts: { hidden: scored.filter((s) => s.hidden).length },
      page: { offset, limit, total: ranked.length },
    };
  }

  private scored(owner: string, since: number, now: number): Scored[] {
    const sources = new Map(this.news.followedSources(owner).map((s) => [s.id, s]));
    return this.news.freshStories(owner, since).flatMap((row) => {
      const source = sources.get(row.sourceId);
      return source ? [StoryScoring.score(row, source, now)] : [];
    });
  }

  private filtered(scored: Scored[], filters: NewsFilters): Scored[] {
    return scored.filter(
      (s) => (filters.withHidden || !s.hidden) && (!filters.sourceId || s.sourceId === filters.sourceId),
    );
  }

  /** Зміст, оцінка й невдала спроба — лише для сторінки, що піде у відповідь. */
  private withDigests(owner: string, page: Scored[]): NewsStory[] {
    const ids = page.map((s) => s.id);
    const summaries = this.summaries.summariesOf(ids);
    const fits = this.summaries.fitsOf(owner, ids);
    const errors = this.summaries.errorsOf(owner, ids);
    return page.map((s) => ({
      ...s,
      summary: summaries.get(s.id) ?? null,
      fit: fits.get(s.id) ?? null,
      summaryError: errors.get(s.id) ?? null,
    }));
  }

  private static toWireSweep(row: NewsSweepRow | null): WireNewsSweep | null {
    return (
      row && {
        id: row.id,
        started_at: row.startedAt,
        finished_at: row.finishedAt,
        reason: row.reason,
        sources: row.sources,
        stories: row.stories,
        fresh: row.fresh,
        error: row.error,
      }
    );
  }
}
