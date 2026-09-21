import { Module } from "@nestjs/common";
import { YouTubeController } from "./interface/http/youtube.controller";

/** Контекст публікації: канал, згода, квота. */
@Module({ controllers: [YouTubeController] })
export class PublishingModule {}
