import { Injectable } from "@nestjs/common";
import type { StepKey } from "../../../platform/config";
import { StepEstimator, type Estimate, type EstimateTarget } from "../domain/estimate";
import type { Job, JobState } from "../domain/job";
import { StepTimingRepository } from "../infrastructure/persistence/step-timing.repository";

/** Скільки останніх прогонів беремо на крок. */
const WINDOW = 10;

@Injectable()
export class EstimateService {
  constructor(private readonly timings: StepTimingRepository) {}

  estimate(target: EstimateTarget): Estimate {
    return StepEstimator.estimate(this.timings.samples(WINDOW), target);
  }

  forJob(job: Job, state: JobState, done: Set<StepKey>): Estimate {
    return this.estimate({ videoSec: state.voiceSec ?? job.target_sec, musicMode: job.music_mode, done });
  }
}
