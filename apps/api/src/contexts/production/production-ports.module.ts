import { Global, Module } from "@nestjs/common";
import { PublishedJobs } from "../analytics/public-api";
import { JobJournal, JobProfiles, LimitedJobs } from "../assistant/public-api";
import { ChoreQueue, TrackUsage } from "../library/public-api";
import { ProductionGateway } from "../publishing/public-api";
import { FirstChannelListener } from "./application/listeners/first-channel.listener";
import { ProductionChoreQueue } from "./infrastructure/adapters/production-chore-queue.adapter";
import { ProductionGatewayAdapter } from "./infrastructure/adapters/production-gateway.adapter";
import { ProductionJobJournal } from "./infrastructure/adapters/production-job-journal.adapter";
import { ProductionJobProfiles } from "./infrastructure/adapters/production-job-profiles.adapter";
import { ProductionLimitedJobs } from "./infrastructure/adapters/production-limited-jobs.adapter";
import { ProductionPublishedJobs } from "./infrastructure/adapters/production-published-jobs.adapter";
import { ProductionTrackUsage } from "./infrastructure/adapters/production-track-usage.adapter";

/**
 * Реалізації портів, якими сусіди питають виробництво. Глобально: сусіди
 * оголошують порт у себе й не імпортують виробництво, тож циклу залежностей немає.
 */
@Global()
@Module({
  providers: [
    { provide: ProductionGateway, useClass: ProductionGatewayAdapter },
    { provide: JobProfiles, useClass: ProductionJobProfiles },
    { provide: JobJournal, useClass: ProductionJobJournal },
    { provide: LimitedJobs, useClass: ProductionLimitedJobs },
    { provide: ChoreQueue, useClass: ProductionChoreQueue },
    { provide: TrackUsage, useClass: ProductionTrackUsage },
    { provide: PublishedJobs, useClass: ProductionPublishedJobs },
    FirstChannelListener,
  ],
  exports: [ProductionGateway, JobProfiles, JobJournal, LimitedJobs, ChoreQueue, TrackUsage, PublishedJobs],
})
export class ProductionPortsModule {}
