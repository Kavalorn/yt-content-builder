import { Injectable, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { WORKERS_ON } from "../../../../platform/workers";
import { InterestRepository } from "../../infrastructure/interest/interest.repository";
import { InterestRefreshService } from "./interest-refresh.service";

/** Як часто перевіряти, чи не час дочитати. Самі ряди оновлюються раз на пів доби. */
const TICK_MS = 30 * 60_000;

/**
 * Дочитує ряди всіх тем усіх наших каналів, чия черга настала.
 *
 * Без каналу й без ключа: джерела відкриті, а ряд один на всіх, хоч би скільки
 * каналів стежили за темою. Невдача лишається на ряду й видна біля теми.
 */
@Injectable()
export class InterestWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly refresher: InterestRefreshService,
    private readonly interest: InterestRepository,
  ) {}

  onApplicationBootstrap(): void {
    if (!WORKERS_ON) return;
    this.timer = setInterval(() => void this.tick(), TICK_MS).unref();
    // Перший прохід — одразу: сервер міг стояти добу, і графіки чекали б пів години.
    void this.tick();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    if (this.refresher.isRunning) return;
    await this.refresher.refresh(this.interest.wantedSeries()).catch(() => {});
  }
}
