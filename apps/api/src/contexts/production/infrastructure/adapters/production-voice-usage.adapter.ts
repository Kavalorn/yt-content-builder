import { Injectable } from "@nestjs/common";
import { VoiceUsage, type VoiceUse } from "../../../library/public-api";
import { JobRepository } from "../persistence/job.repository";

@Injectable()
export class ProductionVoiceUsage extends VoiceUsage {
  constructor(private readonly jobs: JobRepository) {
    super();
  }

  usage(): Map<string, VoiceUse> {
    return this.jobs.voiceUsage();
  }

  retarget(oldName: string, newName: string): void {
    this.jobs.retargetVoice(oldName, newName);
  }
}
