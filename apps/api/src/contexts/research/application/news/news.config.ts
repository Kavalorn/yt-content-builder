import { config } from "../../../../platform/config";

export class NewsConfig {
  static windowDays(): number {
    return config.news?.windowDays ?? 7;
  }

  /** 0 — автоматичного обходу немає. */
  static sweepHours(): number {
    return config.news?.sweepHours ?? 1;
  }
}
