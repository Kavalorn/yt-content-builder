/**
 * Контекст публікації: канал, квота і картка відео. Єдине місце, після якого
 * щось стає незворотним — відео лягає на чужий сервер. Клієнт API і облік
 * квоти спільні з розвідкою й аналітикою.
 */
export { PublishingModule } from "./publishing.module";

export { ChannelCatalog, type ChannelSetup } from "./application/channels/channel-catalog.service";
export { QuotaService } from "./application/quota/quota.service";
export { AbTestWatcher } from "./application/ab-tests/ab-test.watcher";
export { AbTestError } from "./application/ab-tests/ab-test.error";
export { AbTestService, type AbTestInput, type AbVariant } from "./application/ab-tests/ab-test.service";
export { CardService } from "./application/card/card.service";
export { CardSections } from "./application/card/card-sections";
export { CardSuggester } from "./application/card/card-suggester";
export { ChannelAdminService } from "./application/channels/channel-admin.service";
export { PublishSyncService } from "./application/publish-sync.service";
export { VideoUploadApi } from "./infrastructure/youtube/video-upload.api";
export { CaptionsApi, type CaptionTrack } from "./infrastructure/youtube/captions.api";
export { ChannelAuth } from "./infrastructure/google-auth/channel-auth";
export { ChannelDirectoryApi } from "./infrastructure/youtube/channel-directory.api";
export { YouTubeVideosApi } from "./infrastructure/youtube/youtube-videos.api";
export { YouTubeError } from "./infrastructure/youtube/youtube.error";
export { YouTubeUrls } from "./infrastructure/youtube/youtube-urls";
export type {
  ChannelBrief,
  UploadedVideo,
  VideoFacts,
  VideoMeta,
  VideoStatus,
} from "./infrastructure/youtube/youtube.types";

export {
  CardRules,
  DESCRIPTION_MAX,
  PRIVACIES,
  PRIVACY_LABELS,
  TAGS_MAX_CHARS,
  TITLE_MAX,
  TITLE_TEST_MAX,
  type Card,
  type CardInput,
  type Privacy,
} from "./domain/card";
export { AbTestRules } from "./domain/ab-test";
export { Description, type Chapter } from "./domain/description";
export { QUOTA_COSTS, QuotaDay, type QuotaOp } from "./domain/quota";
export { ProductionGateway, type Narration } from "./application/ports/production.gateway";
export { ChannelConnected } from "./domain/events/channel-connected";
export { FirstChannelConnected } from "./domain/events/first-channel-connected";
