import { Module } from "@nestjs/common";
import { AbTestsController } from "./interface/http/ab-tests.controller";
import { YouTubeController } from "./interface/http/youtube.controller";

/** Контекст публікації: канал, згода, квота, A/B-тести викладеного. */
@Module({ controllers: [YouTubeController, AbTestsController] })
export class PublishingModule {}
