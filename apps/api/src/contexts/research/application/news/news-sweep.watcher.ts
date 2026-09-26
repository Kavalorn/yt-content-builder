import { Injectable, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { WORKERS_ON } from "../../../../platform/workers";
import { ChannelCatalog } from "../../../publishing/public-api";
import { NewsRepository } from "../../infrastructure/news/news.repository";
import { NewsSourcesService } from "./news-sources.service";
import { NewsSweepService } from "./news-sweep.service";

const TICK_MS = 5 * 60_000;

/**
 * Обходить джерела всіх наших каналів, чия черга настала, — і від'єднаних
 * теж: ключ YouTube новинам не потрібен. Без каналів — список без власника.
 */
@Injectable()
export class NewsSweepWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private timer: NodeJS.Timeout | null = null;
  private ticking = false;

  constructor(
    private readonly sweeps: NewsSweepService,
    private readonly sources: NewsSourcesService,
    private readonly news: NewsRepository,
    private readonly channels: ChannelCatalog,
  ) {}

  onApplicationBootstrap(): void {
    if (!WORKERS_ON) return;
    this.sources.seed();
    this.news.closeInterruptedSweeps();
    this.sweeps.rebaseSources();
    this.timer = setInterval(() => void this.tick(), TICK_MS).unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    if (this.ticking || this.sweeps.isRunning) return;
    this.ticking = true;
    try {
      const owners = this.channels.ids();
      for (const owner of owners.length ? owners : [""]) {
        const at = this.sweeps.nextAt(owner);
        if (at === null || Date.now() < at || !this.sweeps.hasWork(owner)) continue;
        await this.sweeps.sweep(owner, "auto").catch(() => {});
      }
    } finally {
      this.ticking = false;
    }
  }
}
