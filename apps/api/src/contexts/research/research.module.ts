import { Module } from "@nestjs/common";
import { NewsController } from "./interface/http/news.controller";
import { TrendsController } from "./interface/http/trends.controller";

/** Контекст розвідки: тренди ніші й стрічка новин. */
@Module({ controllers: [TrendsController, NewsController] })
export class ResearchModule {}
