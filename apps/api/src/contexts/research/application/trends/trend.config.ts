import { config } from "../../../../platform/config";

export class TrendConfig {
  static windowDays(): number {
    return config.trends?.windowDays ?? 14;
  }

  static matureDays(): number {
    return config.trends?.matureDays ?? 21;
  }

  static shortMaxSec(): number {
    return config.trends?.shortMaxSec ?? 90;
  }

  /** 0 — автоматичного обходу немає. */
  static sweepHours(): number {
    return config.trends?.sweepHours ?? 0;
  }
}
