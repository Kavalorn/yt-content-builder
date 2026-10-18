import { Injectable, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { WORKERS_ON } from "../../../../platform/workers";
import { ChannelCatalog } from "../../../publishing/public-api";
import { PeopleRepository } from "../../infrastructure/people/people.repository";
import { PeopleSweepService } from "./people-sweep.service";

/** Перевірка, чия черга, — щохвилини: таймер буває й у десять хвилин, і п'ять зверху — це половина. */
const TICK_MS = 60_000;

/** Обходить людей усіх наших каналів, чия черга настала. Без каналів — список без власника. */
@Injectable()
export class PeopleSweepWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private timer: NodeJS.Timeout | null = null;
  private ticking = false;

  constructor(
    private readonly sweeps: PeopleSweepService,
    private readonly people: PeopleRepository,
    private readonly channels: ChannelCatalog,
  ) {}

  onApplicationBootstrap(): void {
    if (!WORKERS_ON) return;
    this.people.closeInterruptedSweeps();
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
