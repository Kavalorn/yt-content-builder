import { Injectable } from "@nestjs/common";
import type { TrendChannel } from "@ycb/contracts";
import { ChannelDirectoryApi, type ChannelBrief } from "../../../publishing/public-api";
import { TrendRepository } from "../../infrastructure/trends/trend.repository";
import { DiscoveredChannels } from "./discovered-channels";
import { TrendBoardService } from "./trend-board.service";

const CHANNEL_ID = /^UC[\w-]{20,}$/;

/** Список конкурентів нашого каналу. */
@Injectable()
export class TrendFollowService {
  constructor(
    private readonly trends: TrendRepository,
    private readonly boards: TrendBoardService,
    private readonly discovered: DiscoveredChannels,
    private readonly directory: ChannelDirectoryApi,
  ) {}

  /**
   * Знайдений пошуком чи вже відомий `UC…` додається безкоштовно; лише нове
   * посилання чи ручка коштують запит. Дублікат — не помилка, а підтвердження.
   */
  async follow(owner: string, query: string): Promise<{ channel: TrendChannel; added: boolean }> {
    const trimmed = query.trim();
    if (!trimmed) throw new Error("вкажіть посилання на канал, @ручку або знайдіть канал пошуком");

    const bare = CHANNEL_ID.test(trimmed);
    const known = bare ? this.trends.channel(trimmed) : null;
    if (known) return this.take(owner, known.id);

    const brief = (bare ? this.discovered.recall(trimmed) : null) ?? (await this.lookup(owner, trimmed));
    if (!brief) {
      throw new Error(
        "канал не знайшовся — потрібне посилання з адресного рядка або @ручка; " +
          "щоб шукати словами, скористайтесь пошуком каналів",
      );
    }
    this.trends.addChannel(brief);
    return this.take(owner, brief.id);
  }

  unfollow(owner: string, id: string): void {
    this.trends.unfollow(owner, id);
  }

  toggle(owner: string, id: string, enabled: boolean): void {
    this.trends.setFollowEnabled(owner, id, enabled);
  }

  hide(owner: string, id: string, hidden: boolean): void {
    this.trends.setHidden(owner, id, hidden);
  }

  /** Список іншого нашого каналу; приховане в кожного своє. */
  copy(from: string, to: string): number {
    return this.trends.copyFollows(from, to);
  }

  private take(owner: string, id: string): { channel: TrendChannel; added: boolean } {
    const had = this.trends.isFollowed(owner, id);
    this.trends.follow(owner, id);
    return { channel: this.boards.followedChannel(owner, id)!, added: !had };
  }

  private async lookup(owner: string, query: string): Promise<ChannelBrief | null> {
    try {
      return await this.directory.lookup(query, undefined, owner || null);
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : String(error));
    }
  }
}
