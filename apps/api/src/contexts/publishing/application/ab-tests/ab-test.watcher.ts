import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { WORKERS_ON } from "../../../../platform/workers";
import { AbTestRules } from "../../domain/ab-test";
import { AbTestRepository } from "../../infrastructure/persistence/ab-test.repository";
import { YouTubeError } from "../../infrastructure/youtube/youtube.error";
import { AbTestService } from "./ab-test.service";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** Невдалу перевірку (мережа, згода, квота) — не частіше. */
const RETRY_MS = 6 * HOUR_MS;

/** Раз на годину підбиває тести, чиї два тижні минули, — по одному: квота спільна з вивантаженням. */
@Injectable()
export class AbTestWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger("AbTest");
  private timer: NodeJS.Timeout | null = null;
  private ticking = false;

  constructor(
    private readonly tests: AbTestRepository,
    private readonly service: AbTestService,
  ) {}

  onApplicationBootstrap(): void {
    if (!WORKERS_ON) return;
    this.timer = setInterval(() => void this.tick(), HOUR_MS).unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async settleDue(): Promise<number> {
    const now = Date.now();
    let settled = 0;
    for (const row of this.tests.launchedBefore(now - AbTestRules.TEST_DAYS * DAY_MS)) {
      if (row.checkedAt !== null && now - row.checkedAt < RETRY_MS) continue;
      try {
        await this.service.settle(row);
        settled += 1;
      } catch (error) {
        // Причина вже в рядку; у журнал — лише несподіване.
        if (!(error instanceof YouTubeError)) this.logger.warn(`A/B-тест ${row.videoId}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    return settled;
  }

  private async tick(): Promise<void> {
    if (this.ticking) return;
    this.ticking = true;
    try {
      await this.settleDue();
    } finally {
      this.ticking = false;
    }
  }
}
