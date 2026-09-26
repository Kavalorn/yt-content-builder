import { Injectable } from "@nestjs/common";
import { defaultProfile, PROFILE_KEYS, type Profile, type ProfileKey } from "../../../../platform/config";
import { SettingsService } from "../../../settings/public-api";
import { JobRepository } from "../../infrastructure/persistence/job.repository";

/**
 * Яка модель і глибина міркування піде на виклик. Три шари: конфіг (що
 * встановлено), налаштування (вибір людини з панелі) і перекриття задачі —
 * свідоме рішення для конкретного відео, воно перемагає.
 */
@Injectable()
export class JobProfilesService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly settings: SettingsService,
  ) {}

  configured(key: ProfileKey): Profile {
    const base = defaultProfile(key);
    const saved = this.settings.assistantDefaults()[key];
    if (!saved) return base;
    return {
      // Модель без провайдера — вибір, зроблений до появи чужих провайдерів.
      provider: (saved.provider as Profile["provider"]) ?? (saved.model ? "anthropic" : base.provider),
      model: saved.model ?? base.model,
      effort: saved.effort === undefined ? base.effort : saved.effort,
      overridden: false,
    };
  }

  resolve(jobId: string, key: ProfileKey): Profile {
    const base = this.configured(key);
    const over = this.jobs.profileOverrides(jobId)[key];
    if (!over) return base;
    return {
      provider: over.provider ?? (over.model ? "anthropic" : base.provider),
      model: over.model ?? base.model,
      effort: over.effort === undefined ? base.effort : over.effort,
      overridden: true,
    };
  }

  /** Для інтерфейсу — з уже застосованими перекриттями. */
  list(jobId: string): Record<string, Profile> {
    const over = this.jobs.profileOverrides(jobId);
    const out: Record<string, Profile> = {};
    for (const key of PROFILE_KEYS) out[key] = { ...this.resolve(jobId, key), overridden: over[key] !== undefined };
    return out;
  }

  /** Без прив'язки до задачі — для форми створення й налаштувань. */
  defaults(): Record<string, Profile> {
    const out: Record<string, Profile> = {};
    for (const key of PROFILE_KEYS) out[key] = this.configured(key);
    return out;
  }

  set(jobId: string, key: ProfileKey, patch: Partial<Profile>): void {
    const over = this.jobs.profileOverrides(jobId);
    over[key] = { ...over[key], ...patch };
    this.jobs.writeProfileOverrides(jobId, over);
  }

  clear(jobId: string, key: ProfileKey): void {
    const over = this.jobs.profileOverrides(jobId);
    delete over[key];
    this.jobs.writeProfileOverrides(jobId, over);
  }
}
