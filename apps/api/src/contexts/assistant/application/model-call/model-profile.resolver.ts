import { Injectable } from "@nestjs/common";
import type { Profile } from "@ycb/contracts";
import type { ProfileKey } from "../../../../platform/config";
import { Dialect } from "../../domain/engine/dialect";
import { ModelEngine } from "../../domain/engine/model-engine";
import { JobProfiles } from "../../domain/ports/job-profiles.port";

@Injectable()
export class ModelProfileResolver {
  constructor(private readonly profiles: JobProfiles) {}

  resolve(jobId: string | null, key: ProfileKey, override?: Partial<Profile> | null): Profile {
    const base = this.profiles.resolve(jobId, key);
    return {
      provider: override?.provider ?? base.provider,
      model: override?.model ?? base.model,
      effort: override?.effort === undefined ? base.effort : override.effort,
      overridden: base.overridden,
    };
  }

  /** Якими іменами називати інструменти в промпті цього виду виклику. */
  dialectFor(jobId: string | null, key: ProfileKey): Dialect {
    return Dialect.of(ModelEngine.idFor(this.resolve(jobId, key).provider));
  }
}
