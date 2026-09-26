import { Injectable } from "@nestjs/common";
import type { Profile } from "@ycb/contracts";
import { defaultProfile, sessionsOn, type ProfileKey } from "../../../../platform/config";
import { JobProfiles, type SessionPhase } from "../../../assistant/public-api";
import { ensureSession, jobKnowsSession, resolveProfile } from "../persistence/jobs.repository";

@Injectable()
export class ProductionJobProfiles extends JobProfiles {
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
