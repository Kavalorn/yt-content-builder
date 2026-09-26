import { Injectable } from "@nestjs/common";
import { ChannelCatalog, ChannelDirectoryApi, YouTubeError } from "../../../publishing/public-api";
import { TrendScoring } from "../../domain/trends/score";
import { TrendRepository, type FollowedRow } from "../../infrastructure/trends/trend.repository";
import { TrendConfig } from "./trend.config";

/** Плейлист завантажень плюс статистика. */
export const CHANNEL_COST = 2;
/** Назва каналу змінюється раз на рік, а одиниця щодня — третина вартості обходу. */
const REFRESH_DAYS = 7;
/** Старіше не потрапляє ні у вікно, ні в медіану. */
const KEEP_DAYS = 730;
const DAY_MS = 86_400_000;

export type SweepProgress = { running: boolean; startedAt: number; done: number; total: number; channel: string | null };
export type SweepResult = { channels: number; videos: number; fresh: number; units: number; problems: string[] };

type Run = { owner: string; startedAt: number; done: number; total: number; channel: string | null };

/**
 * Обхід ніші: свіжі завантаження всіх каналів списку, по дві одиниці на канал.
 * Регулярність — про швидкість: скільки відео набирає ЗАРАЗ, видно лише з
 * різниці двох обходів. Обхід один на процес — два подвоїли б витрату квоти.
 */
@Injectable()
export class TrendSweepService {
  private run: Run | null = null;

  constructor(
    private readonly trends: TrendRepository,
    private readonly channels: ChannelCatalog,
    private readonly directory: ChannelDirectoryApi,
  ) {}

  get isRunning(): boolean {
    return this.run !== null;
  }

  /** Обхід списку іншого каналу тут не видно. */
  progress(owner: string): SweepProgress {
    const run = this.run?.owner === owner ? this.run : null;
    return {
      running: run !== null,
      startedAt: run?.startedAt ?? 0,
      done: run?.done ?? 0,
      total: run?.total ?? 0,
      channel: run?.channel ?? null,
    };
  }

  cost(owner: string): number {
    return this.enabled(owner).length * CHANNEL_COST;
  }

  hasWork(owner: string): boolean {
    return this.enabled(owner).length > 0;
  }

  /** `null` — автоматичного обходу немає. */
  nextAt(owner: string): number | null {
    const hours = TrendConfig.sweepHours();
    if (hours <= 0) return null;
    const last = this.trends.lastSweep(owner);
    return last ? last.startedAt + hours * 3_600_000 : Date.now();
  }

  /**
   * Помилка на одному каналі не спиняє решту — окрім вичерпаної квоти: після
   * неї наступні запити не виконаються все одно.
   */
  async sweep(owner: string, reason: "hand" | "auto" = "hand"): Promise<SweepResult> {
    const channels = this.assertCanStart(owner);

    const now = Date.now();
    const before = this.channels.quotaOf(owner).spent;
    const sweepId = this.trends.startSweep(owner, reason, now);
    const run: Run = { owner, startedAt: now, done: 0, total: channels.length, channel: null };
    this.run = run;

    const problems: string[] = [];
    let videos = 0;
    let fresh = 0;
    let stopped: string | null = null;

    try {
      for (const channel of channels) {
        run.channel = channel.title;
        try {
          const walked = await this.walk(owner, channel, now);
          videos += walked.videos;
          fresh += walked.fresh;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          this.trends.markChannel(channel.id, { median: channel.median, sample: channel.sample, error: message, at: now });
          problems.push(`${channel.title}: ${message}`);
          if (error instanceof YouTubeError && error.reason === "quotaExceeded") {
            stopped = "квота скінчилась посеред обходу";
            break;
          }
        }
        run.done += 1;
      }

      this.trends.pruneVideos(now - KEEP_DAYS * DAY_MS);
      const units = this.channels.quotaOf(owner).spent - before;
      this.trends.finishSweep(sweepId, {
        channels: run.done,
        videos,
        fresh,
        units,
        error: stopped ?? (problems.length ? problems.join("; ").slice(0, 500) : null),
      });
      return { channels: run.done, videos, fresh, units, problems };
    } finally {
      this.run = null;
    }
  }

  private assertCanStart(owner: string): FollowedRow[] {
    if (this.run) {
      throw new Error(
        this.run.owner === owner ? "обхід уже йде" : "зараз обходиться список іншого каналу — спробуйте за хвилину",
      );
    }
    // Ключем самого каналу: квота його проєкту, і відмова — теж його.
    if (!this.channels.liveIds().includes(owner)) throw new Error("канал не підключено — обхід іде його ключем і його квотою");

    const channels = this.enabled(owner);
    if (channels.length === 0) throw new Error("у списку немає жодного каналу");

    const cost = channels.length * CHANNEL_COST;
    if (!this.channels.affordableFor(owner, cost)) {
      throw new Error(`на обхід треба ${cost} одиниць квоти, а лишок бережеться під публікацію`);
    }
    return channels;
  }

  private async walk(owner: string, channel: FollowedRow, now: number): Promise<{ videos: number; fresh: number }> {
    const stale = !channel.checkedAt || now - channel.checkedAt > REFRESH_DAYS * DAY_MS;
    if (stale) {
      const brief = await this.directory.brief(channel.id, undefined, { note: "оновлення каналу трендів", channel: owner });
      if (brief) this.trends.addChannel(brief);
    }

    const ids = await this.directory.recentUploads(channel.uploads, undefined, { note: "обхід трендів", channel: owner });
    const facts = await this.directory.videoFacts(ids, undefined, { note: "обхід трендів", channel: owner });
    const fresh = this.trends.upsertVideos(facts, now);

    const base = TrendScoring.channelBase(this.trends.channelVideos(channel.id), now, TrendConfig.matureDays());
    this.trends.markChannel(channel.id, { ...base, error: null, at: now });
    return { videos: facts.length, fresh };
  }

  private enabled(owner: string): FollowedRow[] {
    return this.trends.followed(owner).filter((c) => c.enabled === 1);
  }
}
