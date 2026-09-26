import { Injectable, Logger } from "@nestjs/common";
import type { JobState } from "../../production/public-api";
import { ChannelRecord } from "../infrastructure/persistence/channel-record";
import { ChannelRepository } from "../infrastructure/persistence/channel.repository";
import { YouTubeVideosApi } from "../infrastructure/youtube/youtube-videos.api";
import type { VideoStatus } from "../infrastructure/youtube/youtube.types";
import { ProductionGateway } from "./ports/production.gateway";

/** YouTube перемикає відео не в ту саму секунду — без паузи кожне оновлення списку било б у Google. */
const MIN_GAP_MS = 60_000;

type Overdue = { jobId: string; videoId: string; channel: string | null };

/**
 * Відкладена публікація: у призначену годину YouTube робить відео публічним
 * сам і нікого не повідомляє. Питаємо лише про ті, чия година настала, а в нас
 * вони досі не публічні — список сам себе вичерпує. `publishAt` не стираємо:
 * це єдина згадка, коли відео вийшло насправді.
 */
@Injectable()
export class PublishSyncService {
  private readonly logger = new Logger("Publishing");
  private lastRun = 0;

  constructor(
    private readonly channels: ChannelRepository,
    private readonly videos: YouTubeVideosApi,
    private readonly production: ProductionGateway,
  ) {}

  /** Скільком задачам це щось змінило. Помилки кидає — фатальні вони чи ні, вирішує той, хто кликав. */
  async sync(options: { force?: boolean } = {}): Promise<number> {
    if (!this.channels.list().some((row) => ChannelRecord.usable(row))) return 0;

    const now = Date.now();
    const due = this.overdue(now);
    if (!due.length) return 0;
    if (!options.force && now - this.lastRun < MIN_GAP_MS) return 0;
    this.lastRun = now;

    const { fresh, failure } = await this.fetchStatuses(due);

    let changed = 0;
    for (const { jobId, videoId, channel } of due) {
      const real = channel ? fresh.get(channel)?.get(videoId) : undefined;
      // Прибрали руками — краще застаріле, ніж вигадане.
      if (!real || real.privacyStatus === this.production.state(jobId).publishStatus) continue;
      this.production.recordPrivacy(jobId, real.privacyStatus);
      changed += 1;
    }

    if (failure) throw failure;
    return changed;
  }

  /** Читання списку задач не має падати через те, що Google не відповів. */
  async syncQuietly(): Promise<void> {
    try {
      await this.sync();
    } catch (error) {
      this.logger.error(`не вдалося перечитати стан відео на каналі: ${String(error)}`);
    }
  }

  /** Кожен канал — своїм ключем; відмова одного не лишає без відповіді решту. */
  private async fetchStatuses(due: Overdue[]) {
    const fresh = new Map<string, Map<string, VideoStatus>>();
    let failure: unknown = null;
    for (const channel of new Set(due.map((d) => d.channel))) {
      if (!channel || !ChannelRecord.usable(this.channels.get(channel))) continue;
      const ids = due.filter((d) => d.channel === channel).map((d) => d.videoId);
      try {
        fresh.set(channel, await this.videos.statuses(ids, channel));
      } catch (error) {
        failure ??= error;
      }
    }
    return { fresh, failure };
  }

  private overdue(now: number): Overdue[] {
    return this.production.jobs().flatMap((job) => {
      const state = JSON.parse(job.state_json) as JobState;
      if (!state.publishVideoId || !state.publishAt || state.publishStatus === "public") return [];
      const at = Date.parse(state.publishAt);
      if (!Number.isFinite(at) || at > now) return [];
      return [{ jobId: job.id, videoId: state.publishVideoId, channel: this.channels.ofJob(job.channel_id)?.id ?? null }];
    });
  }
}
