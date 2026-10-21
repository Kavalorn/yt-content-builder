import { Injectable } from "@nestjs/common";
import type { NewsBoard, NewsSweepRow as WireNewsSweep, NewsStory } from "@ycb/contracts";
import { StoryScoring, type StorySort } from "../../domain/news/score";
import { Paging } from "../../domain/paging";
import { TextSearch } from "../../domain/search";
import type { SortDir } from "../../domain/trends/score";
import { NewsRepository, type NewsSweepRow } from "../../infrastructure/news/news.repository";
import { NewsConfig } from "./news.config";
import { NewsSourcesService } from "./news-sources.service";
import { NewsSweepService } from "./news-sweep.service";
import { HnTrailsService } from "./hn/hn-trails.service";
import { StorySummaryService } from "./summary/story-summary.service";

const PAGE_SIZE = 80;
const DAY_MS = 86_400_000;

export type NewsFilters = {
  /** Нуль — без вікна: усе, що ще лежить у базі. */
  days?: number;
  sourceId?: string;
  /** Підрядок у назві. Джерело має свій фільтр: «github» інакше приносив би весь GitHub. */
  q?: string;
  /** Порядок одним ключем; без нього — за помітністю. */
  sort?: StorySort;
  /** Без напряму — природний для ключа. */
  dir?: SortDir;
  /** Оцінка під канал: число — від нього й вище, `none` — лише ще не оцінені. */
  fit?: number | "none";
  withHidden?: boolean;
  /** Лише принесене останнім обходом. Межі ще немає (обходів менше двох) — нічого. */
  onlyNew?: boolean;
  /** Нуль — новини не потрібні, лише джерела й лічильники. */
  limit?: number;
  offset?: number;
};

type Scored = Omit<NewsStory, "summary" | "fit" | "summaryError" | "trail">;

/** Стрічка джерел каналу: новини з балами відносно свого джерела, сторінками. */
@Injectable()
export class NewsBoardService {
  constructor(
    private readonly news: NewsRepository,
    private readonly sources: NewsSourcesService,
    private readonly sweeps: NewsSweepService,
    private readonly summaries: StorySummaryService,
    private readonly trails: HnTrailsService,
  ) {}

  board(owner: string, filters: NewsFilters = {}): NewsBoard {
    const now = Date.now();
    const days = filters.days ?? NewsConfig.windowDays();
    const scored = this.scored(owner, days === 0 ? 0 : now - days * DAY_MS, now);
    const newSince = this.news.newSince(owner);
    const isNew = (s: Scored) => newSince !== null && s.firstSeen > newSince;

    // Стрічка гортається, а не обрізається: порядок за джерелом інакше губив би цілі джерела.
    const sort = filters.sort ?? "heat";
    // Оцінки всієї стрічки — лише коли за ними шикують чи відбирають: інакше вони потрібні тільки сторінці.
    const fits =
      filters.fit !== undefined || sort === "fit" ? this.summaries.fitScores(owner) : new Map<string, number>();
    const picked = this.filtered(scored, filters, fits).filter((s) => !filters.onlyNew || isNew(s));
    const ranked = StoryScoring.sort(picked, sort, filters.dir, fits);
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
        newSince,
        nextAt: this.sweeps.nextAt(owner),
      },
      window: { days },
      counts: {
        hidden: scored.filter((s) => s.hidden).length,
        // Нові у вікні — без інших відборів: число на перемикачі «лише нові».
        new: scored.filter((s) => isNew(s) && (filters.withHidden || !s.hidden)).length,
      },
      page: { offset, limit, total: ranked.length },
      rateable: this.summaries.rateable(owner),
      typicalTrail: this.trails.typical(now),
    };
  }

  /**
   * Матеріали за id — у тому самому вигляді, що й у стрічці: з балами проти
   * свого джерела, змістом і оцінкою. Для підписок: туди йде принесене
   * підписками, а не сторінка стрічки.
   */
  storiesOf(owner: string, ids: string[]): NewsStory[] {
    if (ids.length === 0) return [];
    const wanted = new Set(ids);
    return this.withDigests(
      owner,
      this.scored(owner, 0, Date.now()).filter((s) => wanted.has(s.id)),
    );
  }

  private scored(owner: string, since: number, now: number): Scored[] {
    const sources = new Map(this.news.followedSources(owner).map((s) => [s.id, s]));
    return this.news.freshStories(owner, since).flatMap((row) => {
      const source = sources.get(row.sourceId);
      return source ? [StoryScoring.score(row, source, now)] : [];
    });
  }

  private filtered(scored: Scored[], filters: NewsFilters, fits: ReadonlyMap<string, number>): Scored[] {
    const found = TextSearch.matcher(filters.q);
    const { fit } = filters;
    const rated = (id: string) =>
      fit === undefined ? true : fit === "none" ? !fits.has(id) : (fits.get(id) ?? -1) >= fit;
    return scored.filter(
      (s) =>
        (filters.withHidden || !s.hidden) &&
        (!filters.sourceId || s.sourceId === filters.sourceId) &&
        found(s.title) &&
        rated(s.id),
    );
  }

  /** Зміст, оцінка, невдала спроба й графік — лише для сторінки, що піде у відповідь. */
  private withDigests(owner: string, page: Scored[]): NewsStory[] {
    const ids = page.map((s) => s.id);
    const summaries = this.summaries.summariesOf(ids);
    const fits = this.summaries.fitsOf(owner, ids);
    const errors = this.summaries.errorsOf(owner, ids);
    const trails = this.trails.trailsOf(ids);
    return page.map((s) => ({
      ...s,
      summary: summaries.get(s.id) ?? null,
      fit: fits.get(s.id) ?? null,
      summaryError: errors.get(s.id) ?? null,
      trail: trails.get(s.id) ?? null,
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
