import { Injectable } from "@nestjs/common";
import type { NewsSweepResult } from "@ycb/contracts";
import { StoryScoring } from "../../domain/news/score";
import { NewsFeedReader } from "../../infrastructure/news/feeds/news-feed.reader";
import { NewsRepository, type FollowedSource } from "../../infrastructure/news/news.repository";
import { NewsConfig } from "./news.config";

/** Два канали з тим самим джерелом — автоматичний обхід не читає його двічі за хвилину. */
const FRESH_READ_MS = 10 * 60_000;
/** За місяць новина вже не привід зняти відео. */
const KEEP_DAYS = 30;
const DAY_MS = 86_400_000;

export type NewsSweepProgress = { running: boolean; startedAt: number; done: number; total: number; source: string | null };

type Run = { owner: string; startedAt: number; done: number; total: number; source: string | null };

/**
 * Обхід джерел. Квоти YouTube не витрачає, тож ходить часто: скільки матеріал
 * набирає ЗАРАЗ, видно лише з різниці двох обходів, а фора над першим відео
 * вимірюється годинами.
 */
@Injectable()
export class NewsSweepService {
  private run: Run | null = null;

  constructor(
    private readonly news: NewsRepository,
    private readonly feeds: NewsFeedReader,
  ) {}

  get isRunning(): boolean {
    return this.run !== null;
  }

  progress(owner: string): NewsSweepProgress {
    const run = this.run?.owner === owner ? this.run : null;
    return {
      running: run !== null,
      startedAt: run?.startedAt ?? 0,
      done: run?.done ?? 0,
      total: run?.total ?? 0,
      source: run?.source ?? null,
    };
  }

  hasWork(owner: string): boolean {
    return this.enabled(owner).length > 0;
  }

  nextAt(owner: string): number | null {
    const hours = NewsConfig.sweepHours();
    if (hours <= 0) return null;
    const last = this.news.lastSweep(owner);
    return last ? last.startedAt + hours * 3_600_000 : Date.now();
  }

  async sweep(owner: string, reason: "hand" | "auto" = "hand"): Promise<NewsSweepResult> {
    if (this.run) {
      throw new Error(
        this.run.owner === owner ? "обхід уже йде" : "зараз обходяться джерела іншого каналу — спробуйте за хвилину",
      );
    }
    const sources = this.enabled(owner);
    if (sources.length === 0) throw new Error("немає жодного ввімкненого джерела");

    const now = Date.now();
    const sweepId = this.news.startSweep(owner, reason, now);
    const run: Run = { owner, startedAt: now, done: 0, total: sources.length, source: null };
    this.run = run;

    const problems: string[] = [];
    let stories = 0;
    let fresh = 0;

    try {
      for (const source of sources) {
        run.source = source.title;
        if (reason === "auto" && NewsSweepService.justRead(source, now)) {
          run.done += 1;
          continue;
        }
        try {
          const items = await this.feeds.read(source);
          stories += items.length;
          fresh += this.news.upsertStories(items, now);
          const base = StoryScoring.sourceBase(this.news.sourceStories(source.id), now, source.kind);
          this.news.markSource(source.id, { ...base, error: null, at: now });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          this.news.markSource(source.id, { median: source.median, sample: source.sample, error: message, at: now });
          problems.push(`${source.title}: ${message}`);
        }
        run.done += 1;
      }

      this.news.pruneStories(now - KEEP_DAYS * DAY_MS);
      this.news.finishSweep(sweepId, {
        sources: run.done,
        stories,
        fresh,
        error: problems.length ? problems.join("; ").slice(0, 500) : null,
      });
      return { sources: run.done, stories, fresh, problems };
    } finally {
      this.run = null;
    }
  }

  /**
   * Типове кожного джерела — заново зі збереженого, без запитів: правило
   * рахунку змінюється з версією (зірки GitHub перейшли із суми на темп).
   */
  rebaseSources(now = Date.now()): void {
    for (const source of this.news.sources()) {
      this.news.setSourceBase(source.id, StoryScoring.sourceBase(this.news.sourceStories(source.id), now, source.kind));
    }
  }

  /** Кнопку натискають, коли хочуть свіже; автоматичний обхід бере прочитане для іншого каналу. */
  private static justRead(source: FollowedSource, now: number): boolean {
    return source.checkedAt !== null && now - source.checkedAt < FRESH_READ_MS && !source.error;
  }

  private enabled(owner: string): FollowedSource[] {
    return this.news.followedSources(owner).filter((s) => s.enabled === 1);
  }
}
