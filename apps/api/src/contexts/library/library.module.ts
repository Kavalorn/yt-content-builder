import { Module } from "@nestjs/common";
import { AssistantModule } from "../assistant/public-api";
import { MediaModule } from "../media/public-api";
import { PublishingModule } from "../publishing/public-api";
import { SettingsModule } from "../settings/public-api";
import { ImageLabService } from "./application/image-lab.service";
import { ImageRecipeRunner } from "./application/image-recipe.runner";
import { MusicBenchService } from "./application/music-bench.service";
import { MusicPoolService } from "./application/music-pool.service";
import { ThumbTemplateService } from "./application/thumb-template.service";
import { TrackLibraryService } from "./application/track-library.service";
import { OpenRouterImagesClient } from "./infrastructure/openrouter/openrouter-images.client";
import { MusicPoolStore } from "./infrastructure/persistence/music-pool.store";
import { ThumbRefDirectory } from "./infrastructure/thumb-refs/thumb-ref.directory";
import { TrackCatalog } from "./infrastructure/tracks/track-catalog";
import { ThumbsController } from "./interface/http/thumbs.controller";
import { TracksController } from "./interface/http/tracks.controller";

/**
 * Контекст бібліотеки: те, що зроблено наперед і лежить до потреби — підкладки,
 * пісочниця моделей картинок, еталони й шаблони мініатюри.
 */
@Module({
  imports: [AssistantModule, MediaModule, SettingsModule, PublishingModule],
  controllers: [TracksController, ThumbsController],
  providers: [
    TrackCatalog,
    ThumbRefDirectory,
    MusicPoolStore,
    MusicPoolService,
    TrackLibraryService,
    MusicBenchService,
    OpenRouterImagesClient,
    ImageLabService,
    ImageRecipeRunner,
    ThumbTemplateService,
  ],
  exports: [TrackCatalog, MusicPoolService, ThumbTemplateService, ImageRecipeRunner],
})
export class LibraryModule {}
