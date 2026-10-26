import { Module } from "@nestjs/common";
import { AssistantModule } from "../assistant/public-api";
import { MediaModule } from "../media/public-api";
import { PublishingModule } from "../publishing/public-api";
import { SettingsModule } from "../settings/public-api";
import { AssetLibraryService } from "./application/asset-library.service";
import { BrandLogoService } from "./application/brand-logo.service";
import { ImageLabService } from "./application/image-lab.service";
import { ImageRecipeRunner } from "./application/image-recipe.runner";
import { MusicBenchService } from "./application/music-bench.service";
import { MusicPoolService } from "./application/music-pool.service";
import { ThumbTemplateService } from "./application/thumb-template.service";
import { TrackLibraryService } from "./application/track-library.service";
import { VoiceLabService } from "./application/voice-lab.service";
import { VoicePartsRunner } from "./application/voice-parts.runner";
import { AssetSetDirectory } from "./infrastructure/asset-sets/asset-set.directory";
import { LogoSources } from "./infrastructure/logos/logo-sources";
import { OpenRouterImagesClient } from "./infrastructure/openrouter/openrouter-images.client";
import { OpenRouterSpeechClient } from "./infrastructure/openrouter/openrouter-speech.client";
import { MusicPoolStore } from "./infrastructure/persistence/music-pool.store";
import { ThumbRefDirectory } from "./infrastructure/thumb-refs/thumb-ref.directory";
import { TrackCatalog } from "./infrastructure/tracks/track-catalog";
import { VoiceSampleDirectory } from "./infrastructure/voice-samples/voice-sample.directory";
import { LibraryController } from "./interface/http/library.controller";
import { ThumbsController } from "./interface/http/thumbs.controller";
import { TracksController } from "./interface/http/tracks.controller";
import { VoiceController } from "./interface/http/voice.controller";

/**
 * Контекст бібліотеки: те, що зроблено наперед і лежить до потреби — підкладки,
 * пісочниці моделей картинок і голосу, еталони й шаблони мініатюри, набори
 * файлів, які кроки «Сцени» й «Мініатюра» беруть самі.
 */
@Module({
  imports: [AssistantModule, MediaModule, SettingsModule, PublishingModule],
  controllers: [TracksController, ThumbsController, VoiceController, LibraryController],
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
    OpenRouterSpeechClient,
    VoiceSampleDirectory,
    VoicePartsRunner,
    VoiceLabService,
    AssetSetDirectory,
    AssetLibraryService,
    LogoSources,
    BrandLogoService,
  ],
  exports: [TrackCatalog, MusicPoolService, ThumbTemplateService, ImageRecipeRunner, AssetLibraryService, BrandLogoService],
})
export class LibraryModule {}
