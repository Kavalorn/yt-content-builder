import { Injectable } from "@nestjs/common";
import { WaitingJobs, type WaitingStep } from "../../../notifications/public-api";
import { JobStepRepository } from "../persistence/job-step.repository";
import { JobRepository } from "../persistence/job.repository";

@Injectable()
export class ProductionWaitingJobs extends WaitingJobs {
  constructor(
    private readonly jobs: JobRepository,
    private readonly steps: JobStepRepository,
  ) {
    super();
  }

  waiting(): WaitingStep[] {
    return this.jobs
      .list()
      .filter((job) => job.status === "waiting")
      .flatMap((job) =>
        this.steps
          .list(job.id)
          .filter((s) => s.status === "waiting" || s.status === "awaiting_input")
          .map((s) => ({
            jobId: job.id,
            title: job.title,
            channelId: job.channel_id,
            step: s.key,
            status: s.status as WaitingStep["status"],
            since: s.finished_at ?? s.started_at ?? 0,
          })),
      );
  }
}
