import { Injectable, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { WORKERS_ON } from "../../../../../platform/workers";
import { NewsRepository } from "../../../infrastructure/news/news.repository";
import { NewsConfig } from "../news.config";
import { HnCollectorService } from "./hn-collector.service";

/** Перший обхід — не одразу: сервер щойно піднявся, хай спершу відповідає панелі. */
const FIRST_DELAY_MS = 15_000;

/**
 * Ходить по Hacker News кожні `news.hnMinutes` хвилин, поки HN читає хоч
 * один наш канал. Окремо від годинного обходу стрічки: часовим рядам потрібні
 * хвилини, а не години.
 */
@Injectable()
export class HnCollectorWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private timer: NodeJS.Timeout | null = null;
  private first: NodeJS.Timeout | null = null;

  constructor(
    private readonly collector: HnCollectorService,
    private readonly news: NewsRepository,
  ) {}

  onApplicationBootstrap(): void {
    const minutes = NewsConfig.hnMinutes();
    if (!WORKERS_ON || minutes <= 0) return;
    this.first = setTimeout(() => void this.tick(), FIRST_DELAY_MS).unref();
    this.timer = setInterval(() => void this.tick(), minutes * 60_000).unref();
  }

  onApplicationShutdown(): void {
    if (this.first) clearTimeout(this.first);
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    if (this.collector.isRunning || !this.news.source("hn")) return;
    await this.collector.tick().catch(() => {});
  }
}
