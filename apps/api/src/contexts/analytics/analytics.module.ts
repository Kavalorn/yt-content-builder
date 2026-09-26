import { Module, type OnModuleInit } from "@nestjs/common";
import { PublishingModule } from "../publishing/public-api";
import { BoardService } from "./application/board.service";
import { ChannelDeepLoader } from "./application/channel-deep.loader";
import { ChannelTitlesService } from "./application/channel-titles.service";
import { ChannelAnalyticsPuller } from "./application/deep-sync/channel-analytics.puller";
import { DeepSyncService } from "./application/deep-sync/deep-sync.service";
import { ReachPuller } from "./application/deep-sync/reach.puller";
import { DeepStatusService } from "./application/deep-status.service";
import { ChannelSweepService } from "./application/sweep/channel-sweep.service";
import { ChannelSweepWatcher } from "./application/sweep/channel-sweep.watcher";
import { VideoDetailService } from "./application/video-detail.service";
import { ChannelAnalyticsRepository } from "./infrastructure/channel/channel-analytics.repository";
import { ChannelVideoRepository } from "./infrastructure/channel/channel-video.repository";
import { GoogleApiClient } from "./infrastructure/google/google-api.client";
import { YouTubeAnalyticsApi } from "./infrastructure/google/youtube-analytics.api";
import { YouTubeReportingApi } from "./infrastructure/google/youtube-reporting.api";
import { AnalyticsController } from "./interface/http/analytics.controller";
import { AnalyticsBridge } from "./interface/legacy/analytics.bridge";

/**
 * Контекст аналітики: що сталося з відео після виходу. Лічильники Data API —
 * через публікацію; YouTube Analytics і Reporting API — свої, з токеном каналу.
 */
@Module({
  imports: [PublishingModule],
  controllers: [AnalyticsController],
  providers: [
    ChannelVideoRepository,
    ChannelAnalyticsRepository,
    GoogleApiClient,
    YouTubeAnalyticsApi,
    YouTubeReportingApi,
    ChannelAnalyticsPuller,
    ReachPuller,
    DeepSyncService,
    DeepStatusService,
    ChannelDeepLoader,
    ChannelSweepService,
    ChannelSweepWatcher,
    BoardService,
    VideoDetailService,
    ChannelTitlesService,
  ],
  exports: [ChannelTitlesService],
})
export class AnalyticsModule implements OnModuleInit {
  constructor(private readonly titles: ChannelTitlesService) {}

  onModuleInit(): void {
    AnalyticsBridge.connect(this.titles);
  }
}
