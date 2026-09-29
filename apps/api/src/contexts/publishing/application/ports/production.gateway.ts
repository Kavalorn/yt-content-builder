import type { Act, Job, JobState, Source } from "../../../production/public-api";

export type Narration = { start: number; text: string }[];

/**
 * Що публікації треба від виробництва: задачі, їхній стан і матеріали для
 * картки. Реалізує виробництво — публікація від нього не залежить.
 */
export abstract class ProductionGateway {
  abstract jobs(): Job[];
  abstract state(jobId: string): JobState;
  /** Скільки задач у кожного каналу; `null` — задачі без каналу. */
  abstract jobsPerChannel(): Map<string | null, number>;
  /** `null` — текою каналу можна користуватись. */
  abstract appProblem(rel: string): string | null;
  abstract appRoot(job: Job): string;
  /** Справжня приватність відео — і в стан, і в артефакти кроку публікації. */
  abstract recordPrivacy(jobId: string, privacyStatus: string): void;
  abstract acts(state: JobState): Promise<Act[]>;
  /** Речення начитки з таймінгами; порожньо — начитки немає. */
  abstract narration(state: JobState): Promise<Narration>;
  abstract sources(job: Job, state: JobState): Promise<Source[]>;
}
