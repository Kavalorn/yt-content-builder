import { Injectable, type OnModuleInit } from "@nestjs/common";
import { DomainEvents } from "../../../platform/events/domain-events";
import { FirstChannelConnected } from "../../publishing/public-api";
import { InterestRepository } from "../infrastructure/interest/interest.repository";
import { NewsRepository } from "../infrastructure/news/news.repository";
import { TrendRepository } from "../infrastructure/trends/trend.repository";

/** Розвідка, складена ще без каналу, — першому підключеному (разом із його відео). */
@Injectable()
export class ResearchOrphans implements OnModuleInit {
  constructor(
    private readonly trends: TrendRepository,
    private readonly news: NewsRepository,
    private readonly interest: InterestRepository,
    private readonly events: DomainEvents,
  ) {}

  onModuleInit(): void {
    this.events.on(FirstChannelConnected, (event) => this.adopt(event.channelId));
  }

  adopt(owner: string): void {
    this.trends.adoptOrphans(owner);
    this.news.adoptOrphans(owner);
    this.interest.adoptOrphans(owner);
  }
}
