import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { WORKERS_ON } from "../../../../platform/workers";
import { ChannelCatalog, YouTubeError } from "../../../publishing/public-api";
import { DeepSyncService } from "../deep-sync/deep-sync.service";
import { ChannelSweepService } from "./channel-sweep.service";

const TICK_MS = 15 * 60_000;

/**
 * Обходить канали, яким настав час, — по черзі: десять паралельних запитів
 * з одного застосунку Google і обмежує.
 */
@Injectable()
export class ChannelSweepWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger("Analytics");
  private timer: NodeJS.Timeout | null = null;
  private ticking = false;

  constructor(
    private readonly sweeps: ChannelSweepService,
    private readonly deepSync: DeepSyncService,
    private readonly channels: ChannelCatalog,
  ) {}

  onApplicationBootstrap(): void {
    if (!WORKERS_ON) return;
    this.timer = setInterval(() => void this.tick(), TICK_MS).unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    if (this.ticking) return;
    this.ticking = true;
    try {
      for (const id of this.channels.liveIds()) {
        const at = this.sweeps.nextSweepAt(id);
        if (at === null || this.sweeps.isRunning(id)) continue;
        if (Date.now() >= at) await this.sweeps.sweep(id).catch((error: unknown) => this.report(error));
        if (this.deepSync.isDue(id)) await this.deepSync.sync(id);
      }
    } finally {
      this.ticking = false;
    }
  }

  /** «Канал не підключено» — стан речей, а не подія: людина й так бачить його на екрані. */
  private report(error: unknown): void {
    if (error instanceof YouTubeError && error.reason === "quotaExceeded") return;
    if (error instanceof Error && error.message.includes("не підключено")) return;
    this.logger.warn(`аналітика каналу не оновилась: ${String(error)}`);
  }
}
