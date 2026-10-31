import { Global, Module, type OnModuleInit } from "@nestjs/common";
import { PublishedJobs } from "../analytics/public-api";
import { JobJournal, JobProfiles, LimitedJobs } from "../assistant/public-api";
import { TrackUsage, VoiceUsage } from "../library/public-api";
import { WaitingJobs } from "../notifications/public-api";
import { ProductionGateway } from "../publishing/public-api";
import { SettingsModule } from "../settings/public-api";
import { JournalService } from "./application/journal/journal.service";
import { FirstChannelListener } from "./application/listeners/first-channel.listener";
import { JobProfilesService } from "./application/profiles/job-profiles.service";
import { JobQueue } from "./application/queue/job-queue.service";
import { ProductionGatewayAdapter } from "./infrastructure/adapters/production-gateway.adapter";
import { ProductionJobJournal } from "./infrastructure/adapters/production-job-journal.adapter";
import { ProductionJobProfiles } from "./infrastructure/adapters/production-job-profiles.adapter";
import { ProductionLimitedJobs } from "./infrastructure/adapters/production-limited-jobs.adapter";
import { ProductionPublishedJobs } from "./infrastructure/adapters/production-published-jobs.adapter";
import { ProductionTrackUsage } from "./infrastructure/adapters/production-track-usage.adapter";
import { ProductionVoiceUsage } from "./infrastructure/adapters/production-voice-usage.adapter";
import { ProductionWaitingJobs } from "./infrastructure/adapters/production-waiting-jobs.adapter";
import { JobEventRepository } from "./infrastructure/persistence/job-event.repository";
import { JobStepRepository } from "./infrastructure/persistence/job-step.repository";
import { JobRepository } from "./infrastructure/persistence/job.repository";
import { VideoAppDirectory } from "./infrastructure/video-apps/video-app.directory";
import { VideoAppInstaller } from "./infrastructure/video-apps/video-app.installer";

const CORE = [
  JobRepository,
  JobStepRepository,
  JobEventRepository,
  JournalService,
  JobProfilesService,
  JobQueue,
  VideoAppInstaller,
  VideoAppDirectory,
];

const PORTS = [
  { provide: ProductionGateway, useClass: ProductionGatewayAdapter },
  { provide: JobProfiles, useClass: ProductionJobProfiles },
  { provide: JobJournal, useClass: ProductionJobJournal },
  { provide: LimitedJobs, useClass: ProductionLimitedJobs },
  { provide: TrackUsage, useClass: ProductionTrackUsage },
  { provide: VoiceUsage, useClass: ProductionVoiceUsage },
  { provide: PublishedJobs, useClass: ProductionPublishedJobs },
  { provide: WaitingJobs, useClass: ProductionWaitingJobs },
];

/**
 * Задачі, черга й журнал, на яких стоять порти сусідів. Глобально: сусіди
 * оголошують порт у себе й не імпортують виробництво, тож циклу залежностей немає.
 */
@Global()
@Module({
  imports: [SettingsModule],
  providers: [...CORE, ...PORTS, FirstChannelListener],
  exports: [...CORE, ...PORTS.map((port) => port.provide)],
})
export class ProductionCoreModule implements OnModuleInit {
  constructor(private readonly steps: JobStepRepository) {}

  /** Задачі, заведені до появи нового кроку, дістають його рядок раніше, ніж їх торкнеться черга. */
  onModuleInit(): void {
    this.steps.backfill();
  }
}
