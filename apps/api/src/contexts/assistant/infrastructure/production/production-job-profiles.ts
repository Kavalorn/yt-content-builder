import { Injectable } from "@nestjs/common";
import type { Profile } from "@ycb/contracts";
import { defaultProfile, sessionsOn, type ProfileKey } from "../../../../platform/config";
import { ensureSession, jobKnowsSession, resolveProfile } from "../../../production/public-api";
import type { JobProfiles, SessionPhase } from "../../domain/ports/job-profiles.port";

@Injectable()
export class ProductionJobProfiles implements JobProfiles {
  resolve(jobId: string | null, key: ProfileKey): Profile {
    return jobId ? resolveProfile(jobId, key) : defaultProfile(key);
  }

  ensureSession(jobId: string, phase: SessionPhase): string {
    return ensureSession(jobId, phase);
  }

  sessionsEnabled(): boolean {
    return sessionsOn();
  }

  knowsSession(sessionId: string): boolean {
    return jobKnowsSession(sessionId);
  }
}
