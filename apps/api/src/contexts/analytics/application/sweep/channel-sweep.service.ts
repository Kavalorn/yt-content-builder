import { Injectable } from "@nestjs/common";
import type { AnalyticsSweepResult, YouTubeChannel } from "@ycb/contracts";
import { config } from "../../../../platform/config";
import { listJobs } from "../../../production/public-api";
import {
  channelBrief,
  quotaOfChannel,
  recentUploads,
  videoFacts,
  youtubeStatus,
  type VideoFacts,
} from "../../../publishing/public-api";
import { VideoChapters } from "../../domain/chapters";
import { ViewStats } from "../../domain/stats";
import { ChannelVideoRepository } from "../../infrastructure/channel/channel-video.repository";
import { DeepSyncService } from "../deep-sync/deep-sync.service";

export type SweepState = { running: boolean; startedAt: number | null };
export type SweepResult = { videos: number; units: number; at: number };

const DAY_MS = 86_400_000;
const DEFAULT_HISTORY_DAYS = 400;

/**
 * Обхід власного каналу: зняти лічильники в сьогоднішній день. Три одиниці
 * квоти — канал, завантаження, статистика пачкою; дорогого `search.list` немає.
 * Кожен канал — своїм ключем: приховані відео в плейлисті бачить лише власник.
 */
@Injectable()
export class ChannelSweepService {
  /** Які канали зараз обходяться й відколи. */
  private readonly running = new Map<string, number>();

  constructor(
    private readonly videos: ChannelVideoRepository,
    private readonly deepSync: DeepSyncService,
  ) {}

  state(channelId: string | null): SweepState {
    const at = channelId ? this.running.get(channelId) : undefined;
    return { running: at !== undefined, startedAt: at ?? null };
  }

  isRunning(channelId: string): boolean {
    return this.running.has(channelId);
  }

  /** `null` — автоматичного оновлення немає. */
  nextSweepAt(channelId: string): number | null {
    const hours = config.analytics?.sweepHours ?? 0;
    if (hours <= 0) return null;
    const last = this.videos.lastChannelDay(channelId);
    return last ? last.ts + hours * 3_600_000 : Date.now();
  }

  /**
   * Кнопка «оновити»: лічильники — за секунду, і відповідь чекає на них;
   * аналітика — у фоні, і йде навіть тоді, коли лічильники не знялись.
   */
  async refresh(channelId?: string | null): Promise<AnalyticsSweepResult> {
    const channel = await ChannelSweepService.channelOf(channelId);
    try {
      const result = await this.sweep(channel?.id ?? channelId);
      return { ...result, deep: this.deepSync.start(channel) };
    } catch (error) {
      this.deepSync.start(channel);
      throw error;
    }
  }

  /** Кидає, а не мовчить: людина має побачити причину, а не порожній екран. */
  async sweep(channelId?: string | null, signal?: AbortSignal): Promise<SweepResult> {
    const channel = ChannelSweepService.ensureReady(await ChannelSweepService.channelOf(channelId));
    if (this.running.has(channel.id)) throw new Error("оновлення вже йде");

    this.running.set(channel.id, Date.now());
    const before = quotaOfChannel(channel.id).spent;
    const via = { channel: channel.id, note: `аналітика: ${channel.title}` };

    try {
      const brief = await channelBrief(channel.id, signal, via);
      if (!brief) throw new Error("YouTube не впізнав підключений канал");
      const ids = await recentUploads(brief.uploads, signal, via);
      const facts: VideoFacts[] = ids.length ? await videoFacts(ids, signal, via) : [];

      const at = Date.now();
      const day = ViewStats.localDay(at);
      const chapters = new Map(facts.map((f) => [f.id, VideoChapters.parse(f.description, f.durationSec)]));
      this.videos.save(channel.id, facts, ChannelSweepService.ourVideos(), chapters, at);
      this.videos.dropMissing(channel.id, facts.map((f) => f.id));
      this.videos.saveVideoDays(day, at, facts);
      // Перегляди каналу — від самого каналу: сума по першій сторінці завантажень розходилась би з YouTube.
      this.videos.saveChannelDay({
        channelId: channel.id,
        day,
        ts: at,
        subs: brief.subs,
        views: brief.views ?? facts.reduce((sum, f) => sum + f.views, 0),
        videoCount: brief.videoCount ?? facts.length,
      });
      const keep = config.analytics?.historyDays ?? DEFAULT_HISTORY_DAYS;
      this.videos.pruneDays(ViewStats.localDay(at - keep * DAY_MS));

      return { videos: facts.length, units: quotaOfChannel(channel.id).spent - before, at };
    } finally {
      this.running.delete(channel.id);
    }
  }

  private static async channelOf(channelId?: string | null): Promise<YouTubeChannel | null> {
    const status = await youtubeStatus();
    return (channelId ? status.channels.find((c) => c.id === channelId) : status.channel) ?? null;
  }

  private static ensureReady(channel: YouTubeChannel | null): YouTubeChannel {
    if (!channel) throw new Error("канал не підключено — зробіть це в налаштуваннях");
    if (channel.state === "off") throw new Error(`«${channel.title}» від'єднано — підключіть його знову в налаштуваннях`);
    if (channel.state === "broken") throw new Error(`«${channel.title}»: ${channel.problem ?? "згода не діє"}`);
    return channel;
  }

  /** Відео, зроблені конвеєром: крок публікації пише їхній id у стан задачі. */
  private static ourVideos(): Map<string, string> {
    const ours = new Map<string, string>();
    for (const job of listJobs()) {
      try {
        const state = JSON.parse(job.state_json) as { publishVideoId?: string };
        if (state.publishVideoId) ours.set(state.publishVideoId, job.id);
      } catch {
        // Пошкоджений стан однієї задачі не зриває обхід.
      }
    }
    return ours;
  }
}
