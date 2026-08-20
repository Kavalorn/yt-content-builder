import type { StepKey } from "../config";
import type { Job, JobState } from "../db";

export type Progress = {
  done: number;
  total: number;
  etaSec?: number;
  message?: string;
};

export type StepContext = {
  job: Job;
  jobId: string;
  key: StepKey;
  signal: AbortSignal;
  /** Свіжий стан пайплайну — кроки читають те, що дописали попередні. */
  state: JobState;
  patch: (patch: JobState) => void;
  log: (message: string, level?: "info" | "warn" | "error" | "debug") => void;
  progress: (p: Progress) => void;
  cost: (usd: number) => void;
  /** Куди крок складає свої артефакти для UI. */
  setArtifacts: (artifacts: unknown) => void;
};

/**
 * Крок не може продовжитись, поки людина щось не обере.
 *
 * Це не помилка: артефакти крок уже виклав (наприклад, каталог треків), і задача
 * стає в `waiting` рівно так само, як після кроку з підтвердженням. Різниця лише
 * в тому, що тут пауза сталася ДО роботи, а не після неї.
 */
export class NeedsInput extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NeedsInput";
  }
}

export type Step = {
  key: StepKey;
  /**
   * Чи крок уже зроблений — перевіркою файлів, а не прапорця в базі.
   * Це і є механізм відновлення: артефакт на диску переважує будь-який стан.
   */
  isDone?: (ctx: StepContext) => Promise<boolean>;
  run: (ctx: StepContext) => Promise<void>;
};
