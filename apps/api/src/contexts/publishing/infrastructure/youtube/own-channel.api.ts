import { Injectable } from "@nestjs/common";
import { ChannelRepository } from "../persistence/channel.repository";
import { YouTubeApiClient } from "./youtube-api.client";
import { API } from "./youtube.endpoints";
import { YouTubeError } from "./youtube.error";
import type { OwnChannel } from "./youtube.types";

type OwnItem = {
  id: string;
  snippet?: { title?: string; customUrl?: string; thumbnails?: { default?: { url?: string }; medium?: { url?: string } } };
};

const MINE = `${API}/channels?part=snippet&mine=true`;

/** Власний канал токена: хто він і як виглядає. */
@Injectable()
export class OwnChannelApi {
  constructor(
    private readonly api: YouTubeApiClient,
    private readonly channels: ChannelRepository,
  ) {}

  /** Одразу після згоди. `null` — в акаунта немає каналу YouTube. */
  async of(token: string, project: string | null): Promise<OwnChannel | null> {
    const data = await this.api.withToken<{ items?: OwnItem[] }>(token, MINE, "channels.list", undefined, {
      note: "підключення каналу",
      project,
    });
    const item = data.items?.[0];
    return item ? OwnChannelApi.ownOf(item) : null;
  }

  /** Коштує одиницю квоти — тому лише кнопкою. */
  async refreshLook(channelId: string): Promise<OwnChannel | null> {
    const data = await this.api.get<{ items?: OwnItem[] }>(MINE, "channels.list", undefined, {
      channel: channelId,
      note: "назва каналу",
    });
    const item = data.items?.[0];
    if (!item) return null;
    if (item.id !== channelId) throw new YouTubeError("ключ цього каналу веде на інший канал — перепідключіть його");

    const own = OwnChannelApi.ownOf(item);
    this.channels.updateLook(channelId, own);
    return own;
  }

  private static ownOf(item: OwnItem): OwnChannel {
    return {
      id: item.id,
      title: item.snippet?.title ?? item.id,
      handle: item.snippet?.customUrl ?? null,
      thumb: item.snippet?.thumbnails?.default?.url ?? item.snippet?.thumbnails?.medium?.url ?? null,
    };
  }
}
