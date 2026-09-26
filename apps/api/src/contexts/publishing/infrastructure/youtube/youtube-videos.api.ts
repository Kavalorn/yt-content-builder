import { Injectable } from "@nestjs/common";
import { ChannelRecord } from "../persistence/channel-record";
import { ChannelRepository } from "../persistence/channel.repository";
import { YouTubeApiClient } from "./youtube-api.client";
import { API } from "./youtube.endpoints";
import { YouTubeError } from "./youtube.error";
import type { VideoLook, VideoStatus } from "./youtube.types";

/** Обмеження Google на один `videos.list`; ціна — одиниця за пачку. */
const IDS_PER_CALL = 50;

type VideoItem = {
  id: string;
  status?: {
    privacyStatus?: string;
    publishAt?: string | null;
    uploadStatus?: string;
    selfDeclaredMadeForKids?: boolean;
    madeForKids?: boolean;
    embeddable?: boolean;
    license?: string;
    publicStatsViewable?: boolean;
  };
};

type SnippetItem = { id: string; snippet?: { title?: string; thumbnails?: { medium?: { url?: string } } } };

/**
 * Відео, які вже на каналі: стан, розклад, що на них видно. Питається ключем
 * власника — заплановане приховане, і чужим ключем воно виглядало б видаленим.
 */
@Injectable()
export class YouTubeVideosApi {
  constructor(
    private readonly api: YouTubeApiClient,
    private readonly channels: ChannelRepository,
  ) {}

  /** Id, якого YouTube не повернув, — видалене відео: його просто немає в мапі. */
  async statuses(ids: string[], channel: string, signal?: AbortSignal): Promise<Map<string, VideoStatus>> {
    const found = new Map<string, VideoStatus>();
    for (const batch of YouTubeVideosApi.batches(ids)) {
      const data = await this.api.get<{ items?: VideoItem[] }>(
        `${API}/videos?part=status&id=${batch.map(encodeURIComponent).join(",")}`,
        "videos.list",
        { signal },
        { channel },
      );
      for (const item of data.items ?? []) found.set(item.id, YouTubeVideosApi.statusOf(item));
    }
    return found;
  }

  async status(videoId: string, channel: string, signal?: AbortSignal): Promise<VideoStatus | null> {
    return (await this.statuses([videoId], channel, signal)).get(videoId) ?? null;
  }

  /**
   * `videos.update` замінює частину `status` цілком — тому спершу читаємо
   * поточний стан і віддаємо його назад разом із новою датою.
   */
  async reschedule(videoId: string, publishAt: string, channel: string, signal?: AbortSignal): Promise<VideoStatus> {
    if (!ChannelRecord.mayManage(ChannelRecord.tokens(this.channels.get(channel)))) {
      throw new YouTubeError("згода каналу видана без права правити викладене — перепідключіть канал у налаштуваннях");
    }
    const at = Date.parse(publishAt);
    if (Number.isNaN(at)) throw new YouTubeError("час публікації не читається");
    if (at <= Date.now()) throw new YouTubeError("новий час виходу вже минув");

    const current = await this.status(videoId, channel, signal);
    if (!current) throw new YouTubeError("відео немає на каналі — можливо, його прибрали руками");
    if (!current.publishAt || Date.parse(current.publishAt) <= Date.now()) {
      throw new YouTubeError(
        current.privacyStatus === "private"
          ? "відео лежить приховане без дати виходу — дату дає сама публікація"
          : "відео вже вийшло на канал — переносити нічого",
      );
    }

    const updated = await this.api.get<VideoItem>(
      `${API}/videos?part=status`,
      "videos.update",
      {
        method: "PUT",
        signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: videoId,
          status: {
            privacyStatus: "private",
            publishAt: new Date(at).toISOString(),
            selfDeclaredMadeForKids: current.madeForKids,
            embeddable: current.embeddable,
            license: current.license,
            publicStatsViewable: current.publicStatsViewable,
          },
        }),
      },
      { note: "перенесення дати виходу", channel },
    );
    return YouTubeVideosApi.statusOf(updated);
  }

  async looks(ids: string[], channel: string, signal?: AbortSignal): Promise<Map<string, VideoLook>> {
    const found = new Map<string, VideoLook>();
    for (const batch of YouTubeVideosApi.batches(ids)) {
      const data = await this.api.get<{ items?: SnippetItem[] }>(
        `${API}/videos?part=snippet&id=${batch.map(encodeURIComponent).join(",")}`,
        "videos.list",
        { signal },
        { note: "A/B-тест: що на відео", channel },
      );
      for (const item of data.items ?? []) {
        found.set(item.id, {
          id: item.id,
          title: item.snippet?.title ?? "",
          thumbUrl: item.snippet?.thumbnails?.medium?.url ?? `https://i.ytimg.com/vi/${item.id}/mqdefault.jpg`,
        });
      }
    }
    return found;
  }

  /** Адреса мініатюри стала, а картинка за нею міняється — мітка просить свіжу. */
  async lookBytes(url: string, signal?: AbortSignal): Promise<Uint8Array> {
    const target = new URL(url);
    target.searchParams.set("ycb", String(Date.now()));
    const res = await fetch(target, { signal });
    if (!res.ok) throw new YouTubeError(`мініатюра відео не віддалась (${res.status})`, res.status);
    return new Uint8Array(await res.arrayBuffer());
  }

  private static batches(ids: string[]): string[][] {
    const out: string[][] = [];
    for (let i = 0; i < ids.length; i += IDS_PER_CALL) out.push(ids.slice(i, i + IDS_PER_CALL));
    return out;
  }

  private static statusOf(item: VideoItem): VideoStatus {
    return {
      id: item.id,
      privacyStatus: item.status?.privacyStatus ?? "private",
      publishAt: item.status?.publishAt ?? null,
      uploadStatus: item.status?.uploadStatus ?? null,
      // Назад віддаємо саме «заявлене», тож і читаємо його першим.
      madeForKids: item.status?.selfDeclaredMadeForKids ?? item.status?.madeForKids ?? false,
      embeddable: item.status?.embeddable ?? true,
      license: item.status?.license ?? "youtube",
      publicStatsViewable: item.status?.publicStatsViewable ?? true,
    };
  }
}
