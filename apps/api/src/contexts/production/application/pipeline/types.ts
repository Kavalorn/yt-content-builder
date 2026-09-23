import type { StepKey, StepMode, VideoApp } from "../../../../platform/config";
import type { Job, JobState } from "../../infrastructure/persistence/jobs.repository";

export type Progress = {
  done: number;
  total: number;
  etaSec?: number;
  message?: string;
};

export type StepContext = {
  job: Job;
  jobId: string;
  /**
   * Відео-аппа задачі: куди класти сценарій, сцени й рендер і з якої теки
   * кликати модель. Своя в кожного каналу — і задача пам'ятає ту, у якій її
   * почали, хай канал потім і переїде.
   */
  app: VideoApp;
  key: StepKey;
  signal: AbortSignal;
  /**
   * Режим цього кроку — `авто` чи `підтвердити`.
   *
   * Автомату він потрібен, щоб знати, КОЛИ спинятись, і майже всім крокам
   * цього досить. Мініатюрі — ні: у неї `авто` означає ще й «нема кому
   * дивитись на кадр», тобто зовсім інший спосіб роботи, де промпт пише Клод і
   * він же перевіряє літери. Тому режим доїжджає й у сам крок.
   */
  mode: StepMode;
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

/**
 * Причина обриву прогону.
 *
 * `signal.aborted` каже лише «спинились», але не каже, з чиєї волі. Зупинка
 * всієї задачі лишає крок у `pending`: продовження почне його заново, і сліду
 * тут не треба. Зупинка ОДНОГО кроку — навпаки, має лишити слід і кнопку
 * «перезапустити», інакше натиснуте «зупинити» виглядало б як тиха відмова.
 *
 * Тому причина їде разом із сигналом: `AbortController.abort(reason)` доносить
 * її до того самого місця, де ловиться обрив, і не потребує другого каналу.
 */
export class Stop {
  /** Крок, який просили обірвати; `null` — спиняли всю задачу. */
  constructor(readonly step: StepKey | null = null) {}
}

/** Який саме крок просили обірвати. `null` — обрив не адресний. */
export function stoppedStep(signal: AbortSignal): StepKey | null {
  return signal.reason instanceof Stop ? signal.reason.step : null;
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
