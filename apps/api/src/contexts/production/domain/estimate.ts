import { STEP_KEYS, type StepKey } from "../../../platform/config";
import type { MusicMode } from "./job";

export type StepStat = {
  key: StepKey;
  runs: number;
  medianSec: number | null;
  minSec: number | null;
  maxSec: number | null;
  /** Секунд роботи на хвилину готового відео. `null` — крок не масштабується. */
  perMinute: number | null;
  estimateSec: number | null;
};

export type Estimate = {
  steps: StepStat[];
  totalSec: number | null;
  /** Лише кроки, які ще не зроблені. */
  leftSec: number | null;
};

export type StepSample = {
  sec: number;
  /** Секунд готового відео в тому прогоні. */
  videoSec: number;
  musicMode: MusicMode;
};

export type EstimateTarget = {
  /** Факт озвучки, якщо він є, інакше ціль. */
  videoSec: number;
  musicMode: MusicMode;
  done?: Set<StepKey>;
};

/** Мініатюра малюється один раз незалежно від довжини відео. */
const SCALES: Record<StepKey, boolean> = {
  script: true,
  voice: true,
  storyboard: true,
  music: true,
  assets: true,
  scenes: true,
  render: true,
  thumb: false,
  publish: true,
};

/**
 * Скільки триватиме прогін — з власних минулих прогонів. Міряємо, скільки
 * триває ХВИЛИНА ВІДЕО на кроці (майже все тут лінійне за довжиною), і
 * беремо медіану: один перерваний прогін зсуває середнє вдвічі.
 */
export class StepEstimator {
  static estimate(samples: Map<StepKey, StepSample[]>, target: EstimateTarget): Estimate {
    const minutes = Math.max(target.videoSec, 1) / 60;
    const steps = STEP_KEYS.map((key) => StepEstimator.stat(key, StepEstimator.relevant(key, samples, target), minutes));

    const known = steps.filter((s) => s.estimateSec !== null);
    const total = known.reduce((sum, s) => sum + s.estimateSec!, 0);
    const left = known.filter((s) => !target.done?.has(s.key)).reduce((sum, s) => sum + s.estimateSec!, 0);
    return {
      steps,
      totalSec: known.length ? Math.round(total) : null,
      leftSec: known.length ? Math.round(left) : null,
    };
  }

  static median(values: number[]): number | null {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  }

  /** Генерація треку й копіювання файлу — різні речі: чуже краще не підставляти. */
  private static relevant(key: StepKey, samples: Map<StepKey, StepSample[]>, target: EstimateTarget): StepSample[] {
    const sample = samples.get(key) ?? [];
    return key === "music" ? sample.filter((s) => s.musicMode === target.musicMode) : sample;
  }

  private static stat(key: StepKey, sample: StepSample[], minutes: number): StepStat {
    const seconds = sample.map((s) => s.sec);
    const perMinute = SCALES[key]
      ? StepEstimator.median(sample.filter((s) => s.videoSec > 0).map((s) => s.sec / (s.videoSec / 60)))
      : null;
    const medianSec = StepEstimator.median(seconds);
    const estimateSec = perMinute !== null ? perMinute * minutes : medianSec;
    return {
      key,
      runs: sample.length,
      medianSec: medianSec === null ? null : Math.round(medianSec),
      minSec: seconds.length ? Math.round(Math.min(...seconds)) : null,
      maxSec: seconds.length ? Math.round(Math.max(...seconds)) : null,
      perMinute: perMinute === null ? null : Math.round(perMinute),
      estimateSec: estimateSec === null ? null : Math.round(estimateSec),
    };
  }
}
