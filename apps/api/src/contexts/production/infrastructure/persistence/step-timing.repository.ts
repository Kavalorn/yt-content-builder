import { Inject, Injectable } from "@nestjs/common";
import { desc, eq, gt } from "drizzle-orm";
import { STEP_KEYS, type StepKey } from "../../../../platform/config";
import { DATABASE, type Database } from "../../../../platform/database/database.module";
import type { StepSample } from "../../domain/estimate";
import type { JobState, MusicMode } from "../../domain/job";
import { jobs, jobSteps } from "./schema";

/** Відпрацьований час кроків минулих прогонів — для прогнозу. */
@Injectable()
export class StepTimingRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Найсвіжіші `window` прогонів на крок; довжина відео — факт озвучки або ціль. */
  samples(window: number): Map<StepKey, StepSample[]> {
    const rows = this.db
      .select({
        key: jobSteps.key,
        workedMs: jobSteps.workedMs,
        targetSec: jobs.targetSec,
        musicMode: jobs.musicMode,
        stateJson: jobs.stateJson,
      })
      .from(jobSteps)
      .innerJoin(jobs, eq(jobs.id, jobSteps.jobId))
      .where(gt(jobSteps.workedMs, 0))
      .orderBy(desc(jobSteps.finishedAt), desc(jobSteps.startedAt))
      .all();

    const out = new Map<StepKey, StepSample[]>();
    for (const row of rows) {
      const key = row.key as StepKey;
      if (!STEP_KEYS.includes(key)) continue;
      const bucket = out.get(key) ?? [];
      if (bucket.length >= window) continue;
      bucket.push({
        sec: row.workedMs / 1000,
        videoSec: StepTimingRepository.voiceSec(row.stateJson) ?? row.targetSec,
        musicMode: row.musicMode as MusicMode,
      });
      out.set(key, bucket);
    }
    return out;
  }

  private static voiceSec(stateJson: string): number | undefined {
    try {
      return (JSON.parse(stateJson) as JobState).voiceSec || undefined;
    } catch {
      return undefined;
    }
  }
}
