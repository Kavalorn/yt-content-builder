import { Module, type OnModuleInit } from "@nestjs/common";
import { MediaModule } from "../media/public-api";
import { PublishingModule } from "../publishing/public-api";
import { SettingsModule } from "../settings/public-api";
import { MusicBenchService } from "./application/music-bench.service";
import { MusicPoolService } from "./application/music-pool.service";
import { ThumbBenchService } from "./application/thumb-bench.service";
import { TrackLibraryService } from "./application/track-library.service";
import { MusicPoolStore } from "./infrastructure/persistence/music-pool.store";
import { ThumbRefDirectory } from "./infrastructure/thumb-refs/thumb-ref.directory";
import { TrackCatalog } from "./infrastructure/tracks/track-catalog";
import { ThumbsController } from "./interface/http/thumbs.controller";
import { TracksController } from "./interface/http/tracks.controller";
import { LibraryBridge } from "./interface/legacy/library.bridge";

/** Контекст бібліотеки: те, що зроблено наперед і лежить до потреби — підкладки, пісочниця мініатюр, еталони стилю. */
@Module({
  imports: [MediaModule, SettingsModule, PublishingModule],
  controllers: [TracksController, ThumbsController],
  providers: [
    TrackCatalog,
    ThumbRefDirectory,
    MusicPoolStore,
    MusicPoolService,
    TrackLibraryService,
    MusicBenchService,
    ThumbBenchService,
  ],
  exports: [TrackCatalog, ThumbRefDirectory, MusicPoolService],
})
export class LibraryModule implements OnModuleInit {
  constructor(
    private readonly tracks: TrackCatalog,
    private readonly thumbRefs: ThumbRefDirectory,
  ) {}

  onModuleInit(): void {
    LibraryBridge.connect({ tracks: this.tracks, thumbRefs: this.thumbRefs });
  }
}
