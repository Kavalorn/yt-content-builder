import { Injectable } from "@nestjs/common";
import type { NewsBoard, NewsSweepRow as WireNewsSweep, NewsStory } from "@ycb/contracts";
import { NewsCoverage, type CoverageStatus, type Video } from "../../domain/news/match";
import { StoryScoring, type StorySort } from "../../domain/news/score";
import { Paging } from "../../domain/paging";
import { TrendScoring, type SortDir } from "../../domain/trends/score";
import { NewsRepository, type NewsSweepRow } from "../../infrastructure/news/news.repository";
import { TrendRepository } from "../../infrastructure/trends/trend.repository";
import { NewsConfig } from "./news.config";
import { NewsSourcesService } from "./news-sources.service";
import { NewsSweepService } from "./news-sweep.service";
import { StorySummaryService } from "./summary/story-summary.service";

/** Скільки днів назад дивимось на відео, шукаючи покриття теми. */
const VIDEO_WINDOW_DAYS = 30;
const PAGE_SIZE = 80;
const DAY_MS = 86_400_000;

export type NewsFilters = {
  days?: number;
  status?: CoverageStatus | "all";
  sourceId?: string;
  sort?: StorySort;
  dir?: SortDir;
  withHidden?: boolean;
  /** Нуль — новини не потрібні, лише джерела й лічильники. */
  limit?: number;
  offset?: number;
};

type Covered = Omit<NewsStory, "summary" | "fit">;

/**
 * Стрічка «раніше за відео». Уся цінність — в одній колонці: чи вже зняли про
 * це відео в ніші нашого каналу. Випередження не обіцяне, а виміряне.
 */
@Injectable()
export class NewsBoardService {
  constructor(
    private readonly news: NewsRepository,
    private readonly trends: TrendRepository,
    private readonly sources: NewsSourcesService,
    private readonly sweeps: NewsSweepService,
    private readonly summaries: StorySummaryService,
  ) {}

  board(owner: string, filters: NewsFilters = {}): NewsBoard {
    const now = Date.now();
    const days = filters.days ?? NewsConfig.windowDays();
    const scored = this.covered(owner, now - days * DAY_MS, now);

    // Стрічка гортається, а не обрізається: порядок за джерелом інакше губив би цілі джерела.
    const ranked = StoryScoring.sort(this.filtered(scored, filters), filters.sort ?? "heat", filters.dir);
    const limit = Math.max(0, filters.limit ?? PAGE_SIZE);
    const offset = Paging.clampOffset(filters.offset ?? 0, limit, ranked.length);
    const page = limit === 0 ? [] : ranked.slice(offset, offset + limit);

    const perSource = new Map<string, number>();
    for (const story of scored) perSource.set(story.sourceId, (perSource.get(story.sourceId) ?? 0) + 1);
    const leads = scored.map((s) => s.leadDays).filter((d): d is number => d !== null);

    return {
      stories: this.withDigests(owner, page),
      sources: this.sources.list(owner, perSource),
      sweep: {
        ...this.sweeps.progress(owner),
        last: NewsBoardService.toWireSweep(this.news.lastSweep(owner)),
        nextAt: this.sweeps.nextAt(owner),
      },
      window: { days, videoDays: VIDEO_WINDOW_DAYS },
      counts: {
        open: scored.filter((s) => s.status === "open" && !s.hidden).length,
        starting: scored.filter((s) => s.status === "starting").length,
        covered: scored.filter((s) => s.status === "covered").length,
        hidden: scored.filter((s) => s.hidden).length,
      },
      page: { offset, limit, total: ranked.length },
      lead: {
        medianDays: leads.length ? Number(TrendScoring.median(leads)!.toFixed(1)) : null,
        samples: leads.length,
      },
      channels: this.trends.followed(owner).length,
    };
  }

  private covered(owner: string, since: number, now: number): Covered[] {
    const rows = this.news.freshStories(owner, since);
    const sources = new Map(this.news.followedSources(owner).map((s) => [s.id, s]));
    const videos = this.nicheVideos(owner, now);
    // Рідкісність слова — по спільному корпусу новин і назв відео.
    const lex = NewsCoverage.lexicon([...rows.map((r) => r.title), ...videos.map((v) => v.title)]);

    return rows.flatMap((row) => {
      const source = sources.get(row.sourceId);
      if (!source) return [];
      const found = NewsCoverage.coverage({ title: row.title, publishedAt: row.publishedAt }, videos, lex);
      return [
        {
          ...StoryScoring.score(row, source, now),
          covered: found.videos,
          status: NewsCoverage.statusOf(found.videos.length),
          matched: found.matched,
          leadDays: found.leadDays,
        },
      ];
    });
  }

  private filtered(scored: Covered[], filters: NewsFilters): Covered[] {
    return scored.filter(
      (s) =>
        (filters.withHidden || !s.hidden) &&
        (!filters.status || filters.status === "all" || s.status === filters.status) &&
        (!filters.sourceId || s.sourceId === filters.sourceId),
    );
  }

  /** Зміст і оцінка — лише для сторінки, що піде у відповідь. */
  private withDigests(owner: string, page: Covered[]): NewsStory[] {
    const ids = page.map((s) => s.id);
    const summaries = this.summaries.summariesOf(ids);
    const fits = this.summaries.fitsOf(owner, ids);
    return page.map((s) => ({ ...s, summary: summaries.get(s.id) ?? null, fit: fits.get(s.id) ?? null }));
  }

  /** Відео ніші цього каналу, за якими звіряємо покриття. */
  private nicheVideos(owner: string, now: number): Video[] {
    const channels = new Map(this.trends.followed(owner).map((c) => [c.id, c.title]));
    return this.trends.freshVideos(owner, now - VIDEO_WINDOW_DAYS * DAY_MS).map((row) => ({
      id: row.id,
      title: row.title,
      url: `https://www.youtube.com/watch?v=${row.id}`,
      channelTitle: channels.get(row.channelId) ?? "",
      publishedAt: row.publishedAt,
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
