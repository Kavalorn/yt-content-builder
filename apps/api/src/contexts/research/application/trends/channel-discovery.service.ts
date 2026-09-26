import { Injectable } from "@nestjs/common";
import type { TrendDiscovery } from "@ycb/contracts";
import { ChannelDirectoryApi } from "../../../publishing/public-api";
import { TrendRepository } from "../../infrastructure/trends/trend.repository";
import { YouTubeSearchPage } from "../../infrastructure/trends/youtube-search.page";
import { DiscoveredChannels } from "./discovered-channels";

const SEARCH_LIST_COST = 100;
const BRIEFS_PER_UNIT = 50;

/**
 * Пошук каналів ніші. Основний шлях — сторінка видачі (безкоштовно) плюс один
 * `channels.list` на всю сторінку; `search.list` за сто одиниць — лише зі згоди.
 */
@Injectable()
export class ChannelDiscoveryService {
  constructor(
    private readonly trends: TrendRepository,
    private readonly searchPage: YouTubeSearchPage,
    private readonly discovered: DiscoveredChannels,
    private readonly directory: ChannelDirectoryApi,
  ) {}

  async discover(owner: string, query: string, opts: { paid?: boolean; signal?: AbortSignal } = {}): Promise<TrendDiscovery> {
    const trimmed = query.trim();
    if (!trimmed) throw new Error("вкажіть, що шукати");

    let source: TrendDiscovery["source"] = "page";
    let units = 0;
    let ids = opts.paid ? [] : await this.searchPage.channelIds(trimmed, opts.signal);

    if (ids.length === 0) {
      if (!opts.paid) return { query: trimmed, candidates: [], source: "page", units: 0, needsApi: true };
      ids = await this.directory.search(trimmed, opts.signal, owner || null);
      source = "api";
      units += SEARCH_LIST_COST;
    }

    const briefs = await this.directory.briefs(ids, opts.signal, owner || null);
    units += Math.ceil(ids.length / BRIEFS_PER_UNIT);
    this.discovered.remember(briefs);

    return {
      query: trimmed,
      candidates: briefs.map((brief) => ({ ...brief, known: this.trends.isFollowed(owner, brief.id) })),
      source,
      units,
      needsApi: false,
    };
  }
}
