import { Injectable } from "@nestjs/common";
import { ChannelVideoRepository } from "../infrastructure/channel/channel-video.repository";

/**
 * Назви власних відео, новіші спершу, — мірило тематики каналу для сусідів:
 * назва каже про тему точніше за опис, бо це вже вийшло, а не намір.
 */
@Injectable()
export class ChannelTitlesService {
  constructor(private readonly videos: ChannelVideoRepository) {}

  recent(channelId: string, limit = 20): string[] {
    return this.videos
      .list(channelId)
      .slice(0, limit)
      .map((row) => row.title);
  }
}
