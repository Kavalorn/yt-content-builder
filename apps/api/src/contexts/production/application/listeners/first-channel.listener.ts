import { Injectable, type OnModuleInit } from "@nestjs/common";
import { DomainEvents } from "../../../../platform/events/domain-events";
import { FirstChannelConnected } from "../../../publishing/public-api";
import { adoptUnbound } from "../../infrastructure/persistence/jobs.repository";

/** Задачі, заведені, поки каналу не було, — першому підключеному: іншого власника в них немає. */
@Injectable()
export class FirstChannelListener implements OnModuleInit {
  constructor(private readonly events: DomainEvents) {}

  onModuleInit(): void {
    this.events.on(FirstChannelConnected, (event) => adoptUnbound(event.channelId));
  }
}
