import { Module } from "@nestjs/common";
import { NewsController } from "./interface/http/news.controller";
import { TitlesController } from "./interface/http/titles.controller";
import { TrendsController } from "./interface/http/trends.controller";

/** Контекст розвідки: тренди ніші, стрічка новин і назви для нового відео. */
@Module({ controllers: [TrendsController, NewsController, TitlesController] })
export class ResearchModule {}
