import { Injectable, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { AssistantOptions } from "../assistant.options";
import { ModelLimitService } from "./model-limit.service";

/** Дешево: кожен тик — лише запит до власної бази. */
const TICK_MS = 60_000;

@Injectable()
export class LimitResumeWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly options: AssistantOptions,
    private readonly limits: ModelLimitService,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.options.backgroundWorkers) return;
    this.timer = setInterval(() => this.limits.resumeNextDue(), TICK_MS).unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }
}
