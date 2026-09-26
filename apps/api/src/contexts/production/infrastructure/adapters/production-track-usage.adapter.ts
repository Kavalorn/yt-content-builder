import { Injectable } from "@nestjs/common";
import { TrackUsage, type TrackUse } from "../../../library/public-api";
import { retargetTrack, trackUsage } from "../persistence/jobs.repository";

@Injectable()
export class ProductionTrackUsage extends TrackUsage {
  usage(): Map<string, TrackUse> {
    return trackUsage();
  }

  retarget(oldPath: string, newPath: string): void {
    retargetTrack(oldPath, newPath);
  }
}
