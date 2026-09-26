import { Injectable } from "@nestjs/common";
import type { Profile } from "@ycb/contracts";
import { defaultProfile, sessionsOn, type ProfileKey } from "../../../../platform/config";
import { JobProfiles, type SessionPhase } from "../../../assistant/public-api";
import { JobProfilesService } from "../../application/profiles/job-profiles.service";
import { JobRepository } from "../persistence/job.repository";

@Injectable()
export class ProductionJobProfiles extends JobProfiles {
  constructor(
    private readonly profiles: JobProfilesService,
    private readonly jobs: JobRepository,
  ) {
    super();
  }

  resolve(jobId: string | null, key: ProfileKey): Profile {
    return jobId ? this.profiles.resolve(jobId, key) : defaultProfile(key);
  }

  ensureSession(jobId: string, phase: SessionPhase): string {
    return this.jobs.openSession(jobId, phase);
  }

  sessionsEnabled(): boolean {
    return sessionsOn();
  }

  knowsSession(sessionId: string): boolean {
    return this.jobs.knowsSession(sessionId);
  }
}
