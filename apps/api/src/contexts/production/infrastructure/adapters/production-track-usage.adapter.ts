import { Injectable } from "@nestjs/common";
import { TrackUsage, type TrackUse } from "../../../library/public-api";
import { JobRepository } from "../persistence/job.repository";

@Injectable()
export class ProductionTrackUsage extends TrackUsage {
  constructor(private readonly jobs: JobRepository) {
    super();
  }

  usage(): Map<string, TrackUse> {
    return this.jobs.trackUsage();
  }

  retarget(oldPath: string, newPath: string): void {
    this.jobs.retargetTrack(oldPath, newPath);
  }
}
