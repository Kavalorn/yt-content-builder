import { Injectable } from "@nestjs/common";
import { YouTubeApiClient } from "./youtube-api.client";
import { API } from "./youtube.endpoints";
import type { ChannelBrief, Spend, VideoFacts } from "./youtube.types";

const CHANNEL_PARTS = "part=snippet,contentDetails,statistics";
const PER_CALL = 50;
const CHANNEL_ID = /^UC[\w-]{20,}$/;

export type ChannelLookup =
  | { kind: "id"; value: string }
  | { kind: "handle"; value: string }
  | { kind: "user"; value: string }
  | { kind: "page"; value: string };

type ChannelItem = {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    customUrl?: string;
    thumbnails?: { default?: { url?: string }; medium?: { url?: string } };
  };
  contentDetails?: { relatedPlaylists?: { uploads?: string } };
  statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string; hiddenSubscriberCount?: boolean };
};

type FactsItem = {
  id: string;
  snippet?: {
    channelId?: string;
    title?: string;
    description?: string;
    publishedAt?: string;
    thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
  };
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
  status?: { privacyStatus?: string; publishAt?: string };
};

/**
 * Канали й відео YouTube — свої й чужі — дешевими викликами: картки пачкою по
 * п'ятдесят за одиницю, завантаження через плейлист. `search.list` за сто
 * одиниць — лише запасний шлях.
 */
@Injectable()
export class ChannelDirectoryApi {
  constructor(private readonly api: YouTubeApiClient) {}

  async briefs(ids: string[], signal?: AbortSignal, channel?: string | null): Promise<ChannelBrief[]> {
    const out: ChannelBrief[] = [];
    for (let i = 0; i < ids.length; i += PER_CALL) {
      const data = await this.api.get<{ items?: ChannelItem[] }>(
        `${API}/channels?${CHANNEL_PARTS}&id=${ids.slice(i, i + PER_CALL).join(",")}`,
        "channels.list",
        { signal },
        { note: "пошук каналів ніші", channel },
      );
      for (const item of data.items ?? []) {
        const brief = ChannelDirectoryApi.briefOf(item);
        if (brief) out.push(brief);
      }
    }
    // Google віддає канали в порядку id, а доречність — це порядок видачі.
    const rank = new Map(ids.map((id, i) => [id, i]));
    return out.sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
  }

  /** Сто одиниць за запит. */
  async search(query: string, signal?: AbortSignal, channel?: string | null): Promise<string[]> {
    const data = await this.api.get<{ items?: { id?: { channelId?: string } }[] }>(
      `${API}/search?part=snippet&type=channel&maxResults=25&q=${encodeURIComponent(query)}`,
      "search.list",
      { signal },
      { note: `пошук каналів: ${query}`, channel },
    );
    return (data.items ?? []).map((item) => item.id?.channelId).filter((id): id is string => Boolean(id));
  }

  /** Канал за посиланням або ручкою. `null` — такого каналу немає. */
  async lookup(input: string, signal?: AbortSignal, channel?: string | null): Promise<ChannelBrief | null> {
    let lookup = ChannelDirectoryApi.parseQuery(input);
    if (!lookup) return null;
    if (lookup.kind === "page") {
      const id = await ChannelDirectoryApi.idFromPage(lookup.value, signal);
      if (!id) return null;
      lookup = { kind: "id", value: id };
    }

    const param =
      lookup.kind === "id"
        ? `id=${encodeURIComponent(lookup.value)}`
        : lookup.kind === "handle"
          ? `forHandle=${encodeURIComponent(lookup.value)}`
          : `forUsername=${encodeURIComponent(lookup.value)}`;
    const data = await this.api.get<{ items?: ChannelItem[] }>(
      `${API}/channels?${CHANNEL_PARTS}&${param}`,
      "channels.list",
      { signal },
      { note: "пошук каналу для трендів", channel },
    );
    const item = data.items?.[0];
    return item ? ChannelDirectoryApi.briefOf(item) : null;
  }

  async brief(channelId: string, signal?: AbortSignal, spend: Spend = { note: "оновлення каналу трендів" }): Promise<ChannelBrief | null> {
    const data = await this.api.get<{ items?: ChannelItem[] }>(
      `${API}/channels?${CHANNEL_PARTS}&id=${encodeURIComponent(channelId)}`,
      "channels.list",
      { signal },
      spend,
    );
    const item = data.items?.[0];
    return item ? ChannelDirectoryApi.briefOf(item) : null;
  }

  /** П'ятдесят свіжих — межа сторінки, і другої не треба. */
  async recentUploads(playlistId: string, signal?: AbortSignal, spend: Spend = { note: "обхід трендів" }): Promise<string[]> {
    const data = await this.api.get<{ items?: { contentDetails?: { videoId?: string } }[] }>(
      `${API}/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(playlistId)}`,
      "playlistItems.list",
      { signal },
      spend,
    );
    return (data.items ?? []).map((item) => item.contentDetails?.videoId).filter((id): id is string => Boolean(id));
  }

  /** `status` — у ту саму одиницю: без нього заплановане відео виглядало б провалом. */
  async videoFacts(ids: string[], signal?: AbortSignal, spend: Spend = { note: "обхід трендів" }): Promise<VideoFacts[]> {
    const out: VideoFacts[] = [];
    for (let i = 0; i < ids.length; i += PER_CALL) {
      const data = await this.api.get<{ items?: FactsItem[] }>(
        `${API}/videos?part=snippet,statistics,contentDetails,status&id=${ids.slice(i, i + PER_CALL).join(",")}`,
        "videos.list",
        { signal },
        spend,
      );
      for (const item of data.items ?? []) {
        const facts = ChannelDirectoryApi.factsOf(item);
        if (facts) out.push(facts);
      }
    }
    return out;
  }

  /**
   * Усе, що копіюється з адресного рядка: `UC…`, `@handle`, `/channel/`,
   * `/user/`, `/c/`. Назву словами — ні: це `search.list` за сотню одиниць.
   */
  static parseQuery(input: string): ChannelLookup | null {
    const raw = input.trim();
    if (!raw) return null;
    if (CHANNEL_ID.test(raw)) return { kind: "id", value: raw };
    if (raw.startsWith("@")) return { kind: "handle", value: raw };

    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let path: string;
    try {
      const parsed = new URL(url);
      if (!/(^|\.)youtube\.com$/i.test(parsed.hostname)) return null;
      path = parsed.pathname;
    } catch {
      return null;
    }

    const channel = /^\/channel\/(UC[\w-]{20,})/.exec(path);
    if (channel) return { kind: "id", value: channel[1]! };
    const handle = /^\/(@[\w.-]+)/.exec(path);
    if (handle) return { kind: "handle", value: handle[1]! };
    const user = /^\/user\/([\w.-]+)/.exec(path);
    if (user) return { kind: "user", value: user[1]! };
    // `/c/CustomName` API не шукає ніяк — id лежить у розмітці сторінки.
    if (/^\/c\//.test(path)) return { kind: "page", value: url };
    return null;
  }

  /** `PT1H2M3S` → секунди. */
  static parseDuration(iso: string | undefined): number {
    if (!iso) return 0;
    const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
    if (!m) return 0;
    const [, d, h, min, s] = m;
    return Number(d ?? 0) * 86400 + Number(h ?? 0) * 3600 + Number(min ?? 0) * 60 + Number(s ?? 0);
  }

  /** Безкоштовно й повз квоту: звичайний GET публічної сторінки. */
  private static async idFromPage(url: string, signal?: AbortSignal): Promise<string | null> {
    const res = await fetch(url, { signal, headers: { "accept-language": "en", "user-agent": "Mozilla/5.0" } });
    if (!res.ok) return null;
    return /"(?:channelId|externalId)":"(UC[\w-]{20,})"/.exec(await res.text())?.[1] ?? null;
  }

  private static briefOf(item: ChannelItem): ChannelBrief | null {
    const uploads = item.contentDetails?.relatedPlaylists?.uploads;
    if (!uploads) return null;
    return {
      id: item.id,
      title: item.snippet?.title ?? item.id,
      uploads,
      handle: item.snippet?.customUrl ?? null,
      thumb: item.snippet?.thumbnails?.default?.url ?? null,
      subs: item.statistics?.hiddenSubscriberCount ? null : ChannelDirectoryApi.num(item.statistics?.subscriberCount),
      views: ChannelDirectoryApi.num(item.statistics?.viewCount),
      videoCount: ChannelDirectoryApi.num(item.statistics?.videoCount),
      description: item.snippet?.description?.trim() || null,
    };
  }

  private static factsOf(item: FactsItem): VideoFacts | null {
    const publishedAt = Date.parse(item.snippet?.publishedAt ?? "");
    if (!item.snippet?.channelId || Number.isNaN(publishedAt)) return null;
    const scheduled = Date.parse(item.status?.publishAt ?? "");
    return {
      id: item.id,
      channelId: item.snippet.channelId,
      title: item.snippet.title ?? "",
      publishedAt,
      durationSec: ChannelDirectoryApi.parseDuration(item.contentDetails?.duration),
      views: ChannelDirectoryApi.num(item.statistics?.viewCount) ?? 0,
      likes: ChannelDirectoryApi.num(item.statistics?.likeCount),
      comments: ChannelDirectoryApi.num(item.statistics?.commentCount),
      thumb: item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url ?? null,
      description: item.snippet.description?.trim() || null,
      privacy: item.status?.privacyStatus ?? null,
      // Минула мить — уже не план: відео вийшло.
      scheduledAt: Number.isNaN(scheduled) || scheduled <= Date.now() ? null : scheduled,
    };
  }

  private static num(value: string | undefined): number | null {
    if (value === undefined) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
}
