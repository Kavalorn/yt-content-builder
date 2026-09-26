import { Injectable, type OnModuleInit } from "@nestjs/common";
import { DomainEvents } from "../../../../platform/events/domain-events";
import { FirstChannelConnected } from "../../../publishing/public-api";
import { JobRepository } from "../../infrastructure/persistence/job.repository";

/** Задачі, заведені, поки каналу не було, — першому підключеному: іншого власника в них немає. */
@Injectable()
export class FirstChannelListener implements OnModuleInit {
  constructor(
    private readonly events: DomainEvents,
    private readonly jobs: JobRepository,
  ) {}

  onModuleInit(): void {
    this.events.on(FirstChannelConnected, (event) => this.jobs.adoptUnbound(event.channelId));
  }
}
