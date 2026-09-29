import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { DomainEvents } from "../../../../platform/events/domain-events";
import { ChannelConnected } from "../../../publishing/public-api";
import { ChannelApps } from "../channel-apps.service";

/**
 * Підключений канал одразу дістає свою теку у відео-аппі. Невдача підключення
 * не зриває: згода вже видана, а теку заведе перше відео чи кнопка в налаштуваннях.
 */
@Injectable()
export class ChannelAppListener implements OnModuleInit {
  private readonly logger = new Logger("VideoApps");

  constructor(
    private readonly events: DomainEvents,
    private readonly apps: ChannelApps,
  ) {}

  onModuleInit(): void {
    this.events.on(ChannelConnected, (event) => {
      try {
        this.apps.ensure(event.channelId);
      } catch (error) {
        this.logger.warn(`теку каналу ${event.channelId} не заведено: ${error instanceof Error ? error.message : error}`);
      }
    });
  }
}
