import { Injectable } from "@nestjs/common";
import type { TrendBoard, TrendChannel, TrendSweepRow } from "@ycb/contracts";
import { ChannelCatalog } from "../../../publishing/public-api";
import { Paging } from "../../domain/paging";
import { TextSearch } from "../../domain/search";
import { TrendScoring, type ScoredVideo, type SortDir, type SortKey } from "../../domain/trends/score";
import { TrendRepository, type FollowedRow, type SweepRow } from "../../infrastructure/trends/trend.repository";
import { InterestService } from "../interest/interest.service";
import { TrendConfig } from "./trend.config";
import { TrendSweepService } from "./trend-sweep.service";

const PAGE_SIZE = 20;
const HALF_LIFE_DAYS = 7;
const DAY_MS = 86_400_000;

export type BoardFilters = {
  /** Нуль — без вікна: усе, що ще лежить у базі. */
  days?: number;
  shorts?: "all" | "only" | "none";
  sort?: SortKey;
  /** Не вказаний — природний для порядку: числа спаданням, канали абеткою. */
  dir?: SortDir;
  channelId?: string;
  /** Скільки медіан каналу має набрати відео. */
  minOutlier?: number;
  /** Підрядок у назві відео. Канал має свій фільтр — у пошуку його назва лише шуміла б. */
  q?: string;
  withHidden?: boolean;
  /** Нуль — відео не потрібні, лише все навколо них. */
  limit?: number;
  offset?: number;
};

export type NicheHit = { title: string; channel: string; outlier: number };
export type KnownVideo = { title: string; channel: string; outlier: number | null };

/**
 * Дошка трендів нашого каналу: свій список конкурентів, своє приховане, своя
 * квота. Рахується щоразу заново: кеш, що мовчки відстає від обходу, коштував
 * би довіри до всієї сторінки.
 */
@Injectable()
export class TrendBoardService {
  constructor(
    private readonly trends: TrendRepository,
    private readonly sweeps: TrendSweepService,
    private readonly channelCatalog: ChannelCatalog,
    private readonly interest: InterestService,
  ) {}

  board(owner: string, filters: BoardFilters = {}): TrendBoard {
    const now = Date.now();
    const days = filters.days ?? TrendConfig.windowDays();
    const channels = new Map(this.trends.followed(owner).map((c) => [c.id, c]));
    const scored = this.scored(owner, channels, days === 0 ? 0 : now - days * DAY_MS, now);

    const ranked = TrendScoring.sort(this.filtered(scored, filters), filters.sort ?? "heat", filters.dir);
    const limit = Math.max(0, filters.limit ?? PAGE_SIZE);
    const offset = Paging.clampOffset(filters.offset ?? 0, limit, ranked.length);

    const freshPerChannel = new Map<string, number>();
    for (const v of scored) freshPerChannel.set(v.channelId, (freshPerChannel.get(v.channelId) ?? 0) + 1);

    const quota = this.channelCatalog.quotaOf(owner, now);
    const cost = this.sweeps.cost(owner);
    // Теми зі списку інтересу — лише для відео сторінки: решту ніхто не побачить.
    const markers = limit === 0 ? [] : this.interest.markers(owner, now);
    return {
      videos:
        limit === 0
          ? []
          : ranked.slice(offset, offset + limit).map((v) => ({
              ...v,
              topics: markers.filter((m) => m.pattern.test(v.title)).map((m) => m.mark),
            })),
      channels: [...channels.values()].map((c) => TrendBoardService.toChannel(c, freshPerChannel.get(c.id) ?? 0)),
      sweep: {
        ...this.sweeps.progress(owner),
        last: TrendBoardService.toWireSweep(this.trends.lastSweep(owner)),
        cost,
        affordable: this.channelCatalog.affordableFor(owner, cost),
        nextAt: this.sweeps.nextAt(owner),
      },
      quota: { spent: quota.spent, left: quota.left, limit: quota.limit },
      window: {
        days,
        matureDays: TrendConfig.matureDays(),
        shortMaxSec: TrendConfig.shortMaxSec(),
        halfLifeDays: HALF_LIFE_DAYS,
      },
      counts: {
        shown: ranked.length,
        hidden: scored.filter((v) => v.hidden).length,
        noBase: scored.filter((v) => v.outlier === null).length,
      },
      page: { offset, limit, total: ranked.length },
    };
  }

  channels(owner: string): TrendChannel[] {
    return this.board(owner, { limit: 0 }).channels;
  }

  /** Що нещодавно вистрілило в ніші: без шортсів і без прибраного людиною. */
  nicheHits(owner: string, opts: { days?: number; min?: number; limit?: number } = {}): NicheHit[] {
    const now = Date.now();
    const channels = new Map(this.trends.followed(owner).map((c) => [c.id, c]));
    return this.scored(owner, channels, now - (opts.days ?? 45) * DAY_MS, now)
      .filter((v) => !v.hidden && !v.isShort && v.outlier !== null && v.outlier >= (opts.min ?? 2))
      .map((v) => ({ title: v.title, channel: v.channelTitle, outlier: v.outlier! }))
      .sort((a, b) => b.outlier - a.outlier)
      .slice(0, opts.limit ?? 12);
  }

  /** `null` — ми цього відео не бачили. */
  knownVideo(id: string): KnownVideo | null {
    const found = this.trends.videoWithChannel(id);
    if (!found) return null;
    const { video, channel } = found;
    return { title: video.title, channel: channel.title, outlier: channel.median ? video.views / channel.median : null };
  }

  /** Канал зі списку — таким, яким його показує дошка. */
  followedChannel(owner: string, id: string): TrendChannel | null {
    const row = this.trends.followed(owner).find((c) => c.id === id);
    return row ? TrendBoardService.toChannel(row, 0) : null;
  }

  private scored(owner: string, channels: Map<string, FollowedRow>, since: number, now: number): ScoredVideo[] {
    const shortMaxSec = TrendConfig.shortMaxSec();
    return this.trends.freshVideos(owner, since).flatMap((row) => {
      // Канал прибрали, а каскад ще не дійшов — показувати нема від чийого імені.
      const channel = channels.get(row.channelId);
      return channel ? [TrendScoring.score(row, channel, { now, shortMaxSec })] : [];
    });
  }

  private filtered(scored: ScoredVideo[], filters: BoardFilters): ScoredVideo[] {
    const shorts = filters.shorts ?? "none";
    const min = filters.minOutlier;
    const found = TextSearch.matcher(filters.q);
    return scored.filter(
      (v) =>
        (filters.withHidden || !v.hidden) &&
        (shorts !== "none" || !v.isShort) &&
        (shorts !== "only" || v.isShort) &&
        (!filters.channelId || v.channelId === filters.channelId) &&
        (!min || (v.outlier !== null && v.outlier >= min)) &&
        found(v.title),
    );
  }

  private static toChannel(c: FollowedRow, fresh: number): TrendChannel {
    return {
      id: c.id,
      title: c.title,
      url: `https://www.youtube.com/channel/${c.id}`,
      handle: c.handle,
      thumb: c.thumb,
      subs: c.subs,
      enabled: c.enabled === 1,
      addedAt: c.followedAt,
      checkedAt: c.checkedAt,
      median: c.median,
      sample: c.sample,
      error: c.error,
      fresh,
    };
  }

  /** Імена полів — з тих часів, коли рядок бази летів у відповідь як є: це договір. */
  private static toWireSweep(row: SweepRow | null): TrendSweepRow | null {
    return (
      row && {
        id: row.id,
        started_at: row.startedAt,
        finished_at: row.finishedAt,
        reason: row.reason,
        channels: row.channels,
        videos: row.videos,
        fresh: row.fresh,
        units: row.units,
        error: row.error,
      }
    );
  }
}
