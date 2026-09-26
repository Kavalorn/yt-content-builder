import { Injectable, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { WORKERS_ON } from "../../../../platform/workers";
import { ChannelCatalog } from "../../../publishing/public-api";
import { TrendRepository } from "../../infrastructure/trends/trend.repository";
import { TrendSweepService } from "./trend-sweep.service";

/** Як часто перевіряти, чи не час іти. Сам обхід від цього не залежить. */
const TICK_MS = 10 * 60_000;

/**
 * Обходить списки живих каналів, чия черга настала, — по одному. Відмови
 * («список порожній», «квота бережеться») — стан речей, а не події: їх видно на дошці.
 */
@Injectable()
export class TrendSweepWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private timer: NodeJS.Timeout | null = null;
  private ticking = false;

  constructor(
    private readonly sweeps: TrendSweepService,
    private readonly trends: TrendRepository,
    private readonly channels: ChannelCatalog,
  ) {}

  onApplicationBootstrap(): void {
    if (!WORKERS_ON) return;
    this.trends.closeInterruptedSweeps();
    this.timer = setInterval(() => void this.tick(), TICK_MS).unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    if (this.ticking || this.sweeps.isRunning) return;
    this.ticking = true;
    try {
      for (const owner of this.channels.liveIds()) {
        const at = this.sweeps.nextAt(owner);
        if (at === null || Date.now() < at || !this.sweeps.hasWork(owner)) continue;
        await this.sweeps.sweep(owner, "auto").catch(() => {});
      }
    } finally {
      this.ticking = false;
    }
  }
}
