import { Module, type OnApplicationBootstrap, type OnModuleInit } from "@nestjs/common";
import { AssistantModule } from "../assistant/public-api";
import { SettingsModule } from "../settings/public-api";
import { AbTestLooks } from "./application/ab-tests/ab-test.looks";
import { AbTestService } from "./application/ab-tests/ab-test.service";
import { AbTestWatcher } from "./application/ab-tests/ab-test.watcher";
import { CardSections } from "./application/card/card-sections";
import { CardSuggester } from "./application/card/card-suggester";
import { CardService } from "./application/card/card.service";
import { ChannelAdminService } from "./application/channels/channel-admin.service";
import { ChannelCatalog } from "./application/channels/channel-catalog.service";
import { ChannelConnectionService } from "./application/channels/channel-connection.service";
import { PublishSyncService } from "./application/publish-sync.service";
import { QuotaService } from "./application/quota/quota.service";
import { ChannelAuth } from "./infrastructure/google-auth/channel-auth";
import { ConsentFlow } from "./infrastructure/google-auth/consent-flow";
import { GoogleTokenApi } from "./infrastructure/google-auth/google-token.api";
import { OAuthClientFiles } from "./infrastructure/google-auth/oauth-client.files";
import { OAuthCredentials } from "./infrastructure/google-auth/oauth-credentials";
import { AbTestRepository } from "./infrastructure/persistence/ab-test.repository";
import { ChannelRepository } from "./infrastructure/persistence/channel.repository";
import { QuotaLedger } from "./infrastructure/persistence/quota-ledger.repository";
import { ChannelDirectoryApi } from "./infrastructure/youtube/channel-directory.api";
import { OwnChannelApi } from "./infrastructure/youtube/own-channel.api";
import { VideoUploadApi } from "./infrastructure/youtube/video-upload.api";
import { YouTubeApiClient } from "./infrastructure/youtube/youtube-api.client";
import { YouTubeVideosApi } from "./infrastructure/youtube/youtube-videos.api";
import { AbTestsController } from "./interface/http/ab-tests.controller";
import { YouTubeController } from "./interface/http/youtube.controller";
import { PublishingBridge } from "./interface/legacy/publishing.bridge";

/** Контекст публікації: канал, згода, квота, картка відео й A/B-тести викладеного. */
@Module({
  imports: [AssistantModule, SettingsModule],
  controllers: [YouTubeController, AbTestsController],
  providers: [
    ChannelRepository,
    QuotaLedger,
    AbTestRepository,
    OAuthClientFiles,
    OAuthCredentials,
    GoogleTokenApi,
    ConsentFlow,
    ChannelAuth,
    YouTubeApiClient,
    OwnChannelApi,
    VideoUploadApi,
    YouTubeVideosApi,
    ChannelDirectoryApi,
    QuotaService,
    ChannelCatalog,
    ChannelConnectionService,
    ChannelAdminService,
    CardService,
    CardSections,
    CardSuggester,
    PublishSyncService,
    AbTestLooks,
    AbTestService,
    AbTestWatcher,
  ],
  exports: [
    ChannelCatalog,
    ChannelAdminService,
    QuotaService,
    ChannelAuth,
    ChannelDirectoryApi,
    YouTubeVideosApi,
    VideoUploadApi,
    CardService,
    CardSections,
    CardSuggester,
    PublishSyncService,
    AbTestService,
    AbTestWatcher,
  ],
})
export class PublishingModule implements OnModuleInit, OnApplicationBootstrap {
  constructor(
    private readonly quota: QuotaService,
    private readonly channels: ChannelCatalog,
    private readonly admin: ChannelAdminService,
    private readonly cards: CardService,
    private readonly sections: CardSections,
    private readonly suggester: CardSuggester,
    private readonly uploads: VideoUploadApi,
    private readonly videos: YouTubeVideosApi,
    private readonly abTests: AbTestService,
    private readonly sync: PublishSyncService,
  ) {}

  onModuleInit(): void {
    PublishingBridge.connect({
      channels: this.channels,
      admin: this.admin,
      cards: this.cards,
      sections: this.sections,
      suggester: this.suggester,
      uploads: this.uploads,
      videos: this.videos,
      abTests: this.abTests,
      sync: this.sync,
    });
  }

  /** Догін сьогоднішньої квоти — одноразовий, сам себе позначає зробленим. */
  onApplicationBootstrap(): void {
    this.quota.seedSpentToday();
  }
}
