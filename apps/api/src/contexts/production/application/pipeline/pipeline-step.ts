import type { StepKey, StepMode, VideoApp } from "../../../../platform/config";
import type { Job, JobState } from "../../domain/job";

export type Progress = { done: number; total: number; etaSec?: number; message?: string };

export type StepLogLevel = "info" | "warn" | "error" | "debug";

export type StepContext = {
  job: Job;
  jobId: string;
  /** Аппа задачі — та, у якій її почали, хай канал потім і переїде. */
  app: VideoApp;
  key: StepKey;
  signal: AbortSignal;
  /** Мініатюрі режим потрібен і всередині: `авто` там — інший спосіб роботи. */
  mode: StepMode;
  /** Свіжий стан — кроки читають те, що дописали попередні. */
  state: JobState;
  patch: (patch: JobState) => void;
  log: (message: string, level?: StepLogLevel) => void;
  progress: (p: Progress) => void;
  cost: (usd: number) => void;
  /** Артефакти для UI. */
  setArtifacts: (artifacts: unknown) => void;
};

/**
 * Крок конвеєра. `isDone` дивиться на диск, а не в базу: артефакт на місці
 * переважує будь-який стан — на цьому тримається відновлення після перезапуску.
 */
export abstract class PipelineStep {
  abstract readonly key: StepKey;

  isDone(_ctx: StepContext): Promise<boolean> {
    return Promise.resolve(false);
  }

  abstract run(ctx: StepContext): Promise<void>;
}

/** Без вибору людини робити нічого: пауза ДО роботи, артефакти вже викладено. */
export class NeedsInput extends Error {
  override name = "NeedsInput";
}

/**
 * Причина обриву, що їде разом із сигналом: зупинка задачі повертає крок у
 * `pending`, зупинка ОДНОГО кроку лишає слід і кнопку «перезапустити».
 */
export class Stop {
  /** `null` — спиняли всю задачу. */
  constructor(readonly step: StepKey | null = null) {}

  static stepOf(signal: AbortSignal): StepKey | null {
    return signal.reason instanceof Stop ? signal.reason.step : null;
  }
}
