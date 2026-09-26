import { Injectable } from "@nestjs/common";
import { NewsRepository } from "../infrastructure/news/news.repository";
import { TrendRepository } from "../infrastructure/trends/trend.repository";

/** Розвідка, складена ще без каналу, — першому підключеному (разом із його відео). */
@Injectable()
export class ResearchOrphans {
  constructor(
    private readonly trends: TrendRepository,
    private readonly news: NewsRepository,
  ) {}

  adopt(owner: string): void {
    this.trends.adoptOrphans(owner);
    this.news.adoptOrphans(owner);
  }
}
