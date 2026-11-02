import { Module, type OnApplicationBootstrap } from "@nestjs/common";
import { WORKERS_ON } from "../../platform/workers";
import { AssistantModule } from "../assistant/public-api";
import { LibraryModule } from "../library/public-api";
import { MediaModule } from "../media/public-api";
import { PublishingModule } from "../publishing/public-api";
import { ResearchModule } from "../research/public-api";
import { SettingsModule } from "../settings/public-api";
import { PublishActionsService } from "./application/actions/publish-actions.service";
import { SceneActionsService } from "./application/actions/scene-actions.service";
import { StepControlService } from "./application/actions/step-control.service";
import { ChannelApps } from "./application/channel-apps.service";
import { ThumbActionsService } from "./application/actions/thumb-actions.service";
import { VoiceActionsService } from "./application/actions/voice-actions.service";
import { LogoActionsService } from "./application/actions/logo-actions.service";
import { EstimateService } from "./application/estimate.service";
import { JobNamingService } from "./application/job-naming.service";
import { JobCreationService } from "./application/jobs/job-creation.service";
import { JobNotesService } from "./application/jobs/job-notes.service";
import { ScheduledStarts } from "./application/jobs/scheduled-starts.service";
import { ChannelAppListener } from "./application/listeners/channel-app.listener";
import { PIPELINE_STEPS, PipelineRunner } from "./application/pipeline/pipeline.runner";
import { StepContextFactory } from "./application/pipeline/step-context.factory";
import { AssetsStep } from "./application/pipeline/steps/assets.step";
import { MusicStep } from "./application/pipeline/steps/music.step";
import { PublishStep } from "./application/pipeline/steps/publish.step";
import { RenderStep } from "./application/pipeline/steps/render.step";
import { ScenesStep } from "./application/pipeline/steps/scenes.step";
import { ScriptStep } from "./application/pipeline/steps/script.step";
import { StoryboardStep } from "./application/pipeline/steps/storyboard.step";
import { ThumbStep } from "./application/pipeline/steps/thumb.step";
import { VoiceStep } from "./application/pipeline/steps/voice.step";
import { PresetsService } from "./application/presets.service";
import { ProfileChoices } from "./application/profiles/profile-choices.service";
import { PurgeService } from "./application/purge.service";
import { JobQueue } from "./application/queue/job-queue.service";
import { SceneAuthor } from "./application/scenes/scene-author";
import { SceneLibrary } from "./application/scenes/scene-library";
import { SceneWorkspace } from "./application/scenes/scene-workspace";
import { CaptionTrackService } from "./application/captions/caption-track.service";
import { SceneNotesService } from "./application/script/scene-notes.service";
import { ScriptEditService } from "./application/script/script-edit.service";
import { ScriptMeter } from "./application/script/script-meter";
import { ScriptReviewService } from "./application/script/script-review.service";
import { ScriptWriter } from "./application/script/script-writer";
import { SourceDownloader } from "./application/script/source-downloader";
import { ThumbRecipe } from "./application/thumb/thumb-recipe";
import { ThumbVariables } from "./application/thumb/thumb-variables";
import { ThumbCritic } from "./application/thumb/thumb-critic";
import { ThumbFiles } from "./application/thumb/thumb-files";
import { JobViews } from "./application/views/job-views.service";
import { QueuePulse } from "./application/views/queue-pulse.service";
import { ReadableFiles } from "./infrastructure/files/readable-files";
import { DraftRepository } from "./infrastructure/persistence/draft.repository";
import { JobNoteRepository } from "./infrastructure/persistence/job-note.repository";
import { StepTimingRepository } from "./infrastructure/persistence/step-timing.repository";
import { PreviewCache } from "./infrastructure/previews/preview.cache";
import { RemotionCli } from "./infrastructure/remotion/remotion-cli";
import { VideoAppScaffold } from "./infrastructure/video-apps/video-app.scaffold";
import { AppsController } from "./interface/http/apps.controller";
import { DocumentsController } from "./interface/http/documents.controller";
import { DraftsController } from "./interface/http/drafts.controller";
import { FilesController } from "./interface/http/files.controller";
import { JobEventsController } from "./interface/http/job-events.controller";
import { JobNotesController } from "./interface/http/job-notes.controller";
import { JobProfilesController } from "./interface/http/job-profiles.controller";
import { JobsController } from "./interface/http/jobs.controller";
import { MetaController } from "./interface/http/meta.controller";
import { PresetsController } from "./interface/http/presets.controller";
import { PublishController } from "./interface/http/publish.controller";
import { ScenesController } from "./interface/http/scenes.controller";
import { StepsController } from "./interface/http/steps.controller";
import { ThumbController } from "./interface/http/thumb.controller";
import { VoiceChunksController } from "./interface/http/voice-chunks.controller";
import { LogosController } from "./interface/http/logos.controller";

const STEPS = [ScriptStep, VoiceStep, StoryboardStep, MusicStep, AssetsStep, ScenesStep, RenderStep, ThumbStep, PublishStep];

const PIPELINE = [
  ...STEPS,
  { provide: PIPELINE_STEPS, useFactory: (...steps: unknown[]) => steps, inject: STEPS },
  StepContextFactory,
  PipelineRunner,
  ScriptMeter,
  ScriptWriter,
  SourceDownloader,
  SceneWorkspace,
  SceneLibrary,
  SceneAuthor,
  ThumbFiles,
  ThumbCritic,
  ThumbRecipe,
  ThumbVariables,
  CaptionTrackService,
];

const APPLICATION = [
  ChannelApps,
  ChannelAppListener,
  JobNamingService,
  JobCreationService,
  JobNotesService,
  ScheduledStarts,
  StepControlService,
  SceneActionsService,
  ThumbActionsService,
  VoiceActionsService,
  LogoActionsService,
  PublishActionsService,
  ScriptEditService,
  ScriptReviewService,
  SceneNotesService,
  EstimateService,
  PresetsService,
  ProfileChoices,
  PurgeService,
  JobViews,
  QueuePulse,
];

const INFRASTRUCTURE = [
  JobNoteRepository,
  DraftRepository,
  StepTimingRepository,
  VideoAppScaffold,
  RemotionCli,
  PreviewCache,
  ReadableFiles,
];

/**
 * Контекст виробництва — ядро застосунку: задача та її шлях від назви до відео
 * на каналі. Решта контекстів або постачають йому вміння (моделі, рушії,
 * бібліотека), або живуть із його результату (публікація).
 */
@Module({
  imports: [AssistantModule, LibraryModule, MediaModule, PublishingModule, ResearchModule, SettingsModule],
  controllers: [
    JobsController,
    JobEventsController,
    JobProfilesController,
    JobNotesController,
    StepsController,
    ScenesController,
    VoiceChunksController,
    LogosController,
    ThumbController,
    PublishController,
    DraftsController,
    DocumentsController,
    MetaController,
    FilesController,
    AppsController,
    PresetsController,
  ],
  providers: [...PIPELINE, ...APPLICATION, ...INFRASTRUCTURE],
})
export class ProductionModule implements OnApplicationBootstrap {
  constructor(
    private readonly queue: JobQueue,
    private readonly starts: ScheduledStarts,
  ) {}

  /** Спершу почате, потім заплановане: перерване стає в чергу першим. */
  onApplicationBootstrap(): void {
    if (!WORKERS_ON) return;
    this.queue.resumeInterrupted();
    this.starts.watch();
  }
}
