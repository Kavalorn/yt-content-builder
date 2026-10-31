import { Module } from "@nestjs/common";
import { AssistantModule } from "../assistant/public-api";
import { MediaModule } from "../media/public-api";
import { PublishingModule } from "../publishing/public-api";
import { SettingsModule } from "../settings/public-api";
import { AssetLibraryService } from "./application/asset-library.service";
import { BrandLogoService } from "./application/brand-logo.service";
import { ImageLabService } from "./application/image-lab.service";
import { ImageRecipeRunner } from "./application/image-recipe.runner";
import { LocalVoiceRunner } from "./application/local-voice.runner";
import { LogoHuntService } from "./application/logo-hunt.service";
import { MemeHuntService } from "./application/meme-hunt.service";
import { MusicBenchService } from "./application/music-bench.service";
import { MusicPoolService } from "./application/music-pool.service";
import { ThumbTemplateService } from "./application/thumb-template.service";
import { TrackLibraryService } from "./application/track-library.service";
import { VoiceAnchorsService } from "./application/voice-anchors.service";
import { VoiceEnhanceService } from "./application/voice-enhance.service";
import { VoiceLabService } from "./application/voice-lab.service";
import { VoicePartsRunner } from "./application/voice-parts.runner";
import { AssetSetDirectory } from "./infrastructure/asset-sets/asset-set.directory";
import { LogoHuntStore } from "./infrastructure/logos/logo-hunt.store";
import { LogoSources } from "./infrastructure/logos/logo-sources";
import { MemeHuntStore } from "./infrastructure/memes/meme-hunt.store";
import { OpenRouterImagesClient } from "./infrastructure/openrouter/openrouter-images.client";
import { OpenRouterSpeechClient } from "./infrastructure/openrouter/openrouter-speech.client";
import { MusicPoolStore } from "./infrastructure/persistence/music-pool.store";
import { ThumbRefDirectory } from "./infrastructure/thumb-refs/thumb-ref.directory";
import { TrackCatalog } from "./infrastructure/tracks/track-catalog";
import { VoiceSampleDirectory } from "./infrastructure/voice-samples/voice-sample.directory";
import { EnhanceController } from "./interface/http/enhance.controller";
import { LibraryController } from "./interface/http/library.controller";
import { LogoHuntsController } from "./interface/http/logo-hunts.controller";
import { MemeHuntsController } from "./interface/http/meme-hunts.controller";
import { ThumbsController } from "./interface/http/thumbs.controller";
import { TracksController } from "./interface/http/tracks.controller";
import { VoiceAnchorsController } from "./interface/http/voice-anchors.controller";
import { VoiceController } from "./interface/http/voice.controller";

/**
 * Контекст бібліотеки: те, що зроблено наперед і лежить до потреби — підкладки,
 * пісочниці моделей картинок, голосу й покращення голосу, еталони й шаблони
 * мініатюри, набори файлів, які кроки «Сцени» й «Мініатюра» беруть самі.
 */
@Module({
  imports: [AssistantModule, MediaModule, SettingsModule, PublishingModule],
  controllers: [
    TracksController,
    ThumbsController,
    VoiceController,
    VoiceAnchorsController,
    EnhanceController,
    LibraryController,
    LogoHuntsController,
    MemeHuntsController,
  ],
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
    LocalVoiceRunner,
    VoiceLabService,
    VoiceAnchorsService,
    VoiceEnhanceService,
    AssetSetDirectory,
    AssetLibraryService,
    LogoSources,
    BrandLogoService,
    LogoHuntStore,
    LogoHuntService,
    MemeHuntStore,
    MemeHuntService,
  ],
  exports: [
    TrackCatalog,
    MusicPoolService,
    ThumbTemplateService,
    ImageRecipeRunner,
    AssetLibraryService,
    BrandLogoService,
    LogoHuntService,
  ],
})
export class LibraryModule {}
