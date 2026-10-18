import { Injectable, type OnApplicationBootstrap, type OnApplicationShutdown } from "@nestjs/common";
import { WORKERS_ON } from "../../../platform/workers";
import { TelegramApi, TelegramError } from "../infrastructure/telegram/telegram.api";
import { TelegramBot } from "./telegram-bot.service";
import { TelegramDelivery } from "./telegram-delivery.service";
import { TelegramLinkService } from "./telegram-link.service";

/** Доставка — щохвилини: людей обходять раз на пів години, джерела раз на годину. */
const TICK_MS = 60_000;
/** Скільки секунд Telegram тримає порожнє опитування. */
const POLL_SEC = 25;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms).unref());

/**
 * Фон бота: довге опитування Telegram (Start і кнопки) і щохвилинна доставка.
 *
 * Без токена опитування спить і раз на пів хвилини дивиться, чи токен не
 * з'явився. 409 — той самий бот опитується деінде (другий сервер): тоді
 * відступаємо надовше, щоб не виривати оновлення один в одного.
 */
@Injectable()
export class TelegramWatcher implements OnApplicationBootstrap, OnApplicationShutdown {
  private stopped = false;
  private abort: AbortController | null = null;
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly link: TelegramLinkService,
    private readonly api: TelegramApi,
    private readonly bot: TelegramBot,
    private readonly delivery: TelegramDelivery,
  ) {}

  onApplicationBootstrap(): void {
    if (!WORKERS_ON) return;
    void this.poll();
    this.timer = setInterval(() => void this.delivery.tick().catch(() => {}), TICK_MS).unref();
  }

  onApplicationShutdown(): void {
    this.stopped = true;
    this.abort?.abort();
    if (this.timer) clearInterval(this.timer);
  }

  private async poll(): Promise<void> {
    let offset = 0;
    while (!this.stopped) {
      const secrets = this.link.current();
      if (!secrets) {
        await sleep(30_000);
        continue;
      }
      this.abort = new AbortController();
      try {
        const signal = AbortSignal.any([this.abort.signal, AbortSignal.timeout((POLL_SEC + 15) * 1000)]);
        const updates = await this.api.getUpdates(secrets.token, offset, POLL_SEC, signal);
        for (const update of updates) {
          offset = update.update_id + 1;
          // Переклад триває секунди — опитування на нього не чекає.
          void this.bot.handle(update).catch(() => {});
        }
      } catch (error) {
        if (this.stopped) return;
        await sleep(error instanceof TelegramError && error.code === 409 ? 60_000 : 10_000);
      }
    }
  }
}
