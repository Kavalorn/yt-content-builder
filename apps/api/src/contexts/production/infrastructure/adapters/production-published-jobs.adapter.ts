import { Injectable } from "@nestjs/common";
import { PublishedJobs } from "../../../analytics/public-api";
import { listJobs } from "../persistence/jobs.repository";

@Injectable()
export class ProductionPublishedJobs extends PublishedJobs {
  byVideo(): Map<string, string> {
    const ours = new Map<string, string>();
    for (const job of listJobs()) {
      try {
        const state = JSON.parse(job.state_json) as { publishVideoId?: string };
        if (state.publishVideoId) ours.set(state.publishVideoId, job.id);
      } catch {
        // Пошкоджений стан однієї задачі не зриває обхід.
      }
    }
    return ours;
  }
}
