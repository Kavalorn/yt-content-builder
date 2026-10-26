import { Module } from "@nestjs/common";
import { AnalyticsModule } from "../analytics/public-api";
import { AssistantModule } from "../assistant/public-api";
import { PublishingModule } from "../publishing/public-api";
import { SettingsModule } from "../settings/public-api";
import { ChannelProfileService } from "./application/channel-profile.service";
import { InboxService } from "./application/inbox/inbox.service";
import { SubscriptionFeed } from "./application/inbox/subscription-feed";
import { InterestRefreshService } from "./application/interest/interest-refresh.service";
import { InterestService } from "./application/interest/interest.service";
import { InterestWatcher } from "./application/interest/interest.watcher";
import { HnCollectorService } from "./application/news/hn/hn-collector.service";
import { HnCollectorWatcher } from "./application/news/hn/hn-collector.watcher";
import { HnTrailsService } from "./application/news/hn/hn-trails.service";
import { NewsBoardService } from "./application/news/news-board.service";
import { NewsSourcesService } from "./application/news/news-sources.service";
import { NewsSweepService } from "./application/news/news-sweep.service";
import { NewsSweepWatcher } from "./application/news/news-sweep.watcher";
import { PeopleAccountsService } from "./application/people/people-accounts.service";
import { PeopleBoardService } from "./application/people/people-board.service";
import { PeopleSweepService } from "./application/people/people-sweep.service";
import { PeopleSweepWatcher } from "./application/people/people-sweep.watcher";
import { PeopleSummaryService } from "./application/people/people-summary.service";
import { PeopleTranslateService } from "./application/people/people-translate.service";
import { StorySummaryService } from "./application/news/summary/story-summary.service";
import { StoryTextGatherer } from "./application/news/summary/story-text.gatherer";
import { SummaryModelService } from "./application/news/summary/summary-model.service";
import { ResearchOrphans } from "./application/research-orphans.service";
import { SourceTextReader } from "./application/sources/source-text.reader";
import { TextModelService } from "./application/text-model/text-model.service";
import { ReferenceReader } from "./application/titles/reference.reader";
import { RefSearchService } from "./application/titles/ref-search.service";
import { TitleCheckService } from "./application/titles/title-check.service";
import { TitleIdeasService } from "./application/titles/title-ideas.service";
import { TitleMaterialReader } from "./application/titles/title-material";
import { ChannelDiscoveryService } from "./application/trends/channel-discovery.service";
import { DiscoveredChannels } from "./application/trends/discovered-channels";
import { TrendBoardService } from "./application/trends/trend-board.service";
import { TrendFollowService } from "./application/trends/trend-follow.service";
import { TrendSweepService } from "./application/trends/trend-sweep.service";
import { TrendSweepWatcher } from "./application/trends/trend-sweep.watcher";
import { InboxRepository } from "./infrastructure/inbox/inbox.repository";
import { HackerNewsSource } from "./infrastructure/interest/hacker-news.source";
import { InterestRepository } from "./infrastructure/interest/interest.repository";
import { WikipediaSource } from "./infrastructure/interest/wikipedia.source";
import { ArticleReader } from "./infrastructure/news/article.reader";
import { DiscussionReader } from "./infrastructure/news/discussion.reader";
import { GitHubReposFeed } from "./infrastructure/news/feeds/github-repos.feed";
import { HackerNewsFeed } from "./infrastructure/news/feeds/hacker-news.feed";
import { LobstersFeed } from "./infrastructure/news/feeds/lobsters.feed";
import { NewsFeedReader } from "./infrastructure/news/feeds/news-feed.reader";
import { RssFeed } from "./infrastructure/news/feeds/rss.feed";
import { HackerNewsApi } from "./infrastructure/news/hn/hacker-news.api";
import { HnRepository } from "./infrastructure/news/hn/hn.repository";
import { NewsSummaryRepository } from "./infrastructure/news/news-summary.repository";
import { NewsRepository } from "./infrastructure/news/news.repository";
import { YouTubeVideoReader } from "./infrastructure/news/youtube-video.reader";
import { PeoplePlatforms } from "./infrastructure/people/people-platforms";
import { PeopleSummaryRepository } from "./infrastructure/people/people-summary.repository";
import { PeopleRepository } from "./infrastructure/people/people.repository";
import { XProfilePage } from "./infrastructure/people/x/x-profile.page";
import { TrendRepository } from "./infrastructure/trends/trend.repository";
import { YouTubeSearchPage } from "./infrastructure/trends/youtube-search.page";
import { InboxController } from "./interface/http/inbox.controller";
import { InterestController } from "./interface/http/interest.controller";
import { NewsController } from "./interface/http/news.controller";
import { PeopleController } from "./interface/http/people.controller";
import { ReferencesController } from "./interface/http/references.controller";
import { TitlesController } from "./interface/http/titles.controller";
import { TrendsController } from "./interface/http/trends.controller";
import { ResearchOwner } from "./interface/http/research-owner";

/** Контекст розвідки: тренди ніші, стрічка новин, інтерес до тем, люди, підписки й назви для нового відео. */
@Module({
  imports: [AssistantModule, AnalyticsModule, PublishingModule, SettingsModule],
  controllers: [
    TrendsController,
    NewsController,
    InterestController,
    PeopleController,
    InboxController,
    TitlesController,
    ReferencesController,
  ],
  providers: [
    TrendRepository,
    NewsRepository,
    NewsSummaryRepository,
    YouTubeSearchPage,
    DiscussionReader,
    ArticleReader,
    YouTubeVideoReader,
    HackerNewsFeed,
    LobstersFeed,
    GitHubReposFeed,
    RssFeed,
    NewsFeedReader,
    TextModelService,
    ChannelProfileService,
    SourceTextReader,
    ResearchOrphans,
    ResearchOwner,
    DiscoveredChannels,
    ChannelDiscoveryService,
    TrendSweepService,
    TrendSweepWatcher,
    TrendBoardService,
    TrendFollowService,
    NewsSweepService,
    NewsSourcesService,
    NewsSweepWatcher,
    HackerNewsApi,
    HnRepository,
    HnCollectorService,
    HnCollectorWatcher,
    HnTrailsService,
    SummaryModelService,
    StoryTextGatherer,
    StorySummaryService,
    NewsBoardService,
    ReferenceReader,
    TitleMaterialReader,
    TitleIdeasService,
    TitleCheckService,
    RefSearchService,
    InterestRepository,
    WikipediaSource,
    HackerNewsSource,
    InterestRefreshService,
    InterestService,
    InterestWatcher,
    PeopleRepository,
    PeopleSummaryRepository,
    XProfilePage,
    PeoplePlatforms,
    PeopleAccountsService,
    PeopleSweepService,
    PeopleSweepWatcher,
    PeopleTranslateService,
    PeopleSummaryService,
    PeopleBoardService,
    InboxRepository,
    InboxService,
    SubscriptionFeed,
  ],
  exports: [SourceTextReader, SubscriptionFeed],
})
export class ResearchModule {}
