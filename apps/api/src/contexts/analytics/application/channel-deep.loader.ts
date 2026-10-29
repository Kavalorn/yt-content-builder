import { Injectable } from "@nestjs/common";
import { ChannelAnalyticsRepository } from "../infrastructure/channel/channel-analytics.repository";
import type { ChannelDeep } from "./video-table";

@Injectable()
export class ChannelDeepLoader {
  constructor(private readonly analytics: ChannelAnalyticsRepository) {}

  load(channelId: string): ChannelDeep {
    return {
      stats: ChannelDeepLoader.group(this.analytics.channelVideoStats(channelId)),
      reach: ChannelDeepLoader.group(this.analytics.channelVideoReach(channelId)),
      revenue: ChannelDeepLoader.group(this.analytics.channelVideoRevenue(channelId)),
      retention: this.analytics.retentionsOf(channelId),
    };
  }

  private static group<T extends { videoId: string }>(rows: T[]): Map<string, T[]> {
    const out = new Map<string, T[]>();
    for (const row of rows) {
      const list = out.get(row.videoId);
      if (list) list.push(row);
      else out.set(row.videoId, [row]);
    }
    return out;
  }
}
