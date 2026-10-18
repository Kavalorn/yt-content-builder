import { config } from "../../../../platform/config";

export class PeopleConfig {
  static windowDays(): number {
    return config.people?.windowDays ?? 14;
  }

  /** 0 — автоматичного обходу немає. */
  static sweepMinutes(): number {
    return config.people?.sweepMinutes ?? 30;
  }

  /**
   * Пауза між профілями одного обходу: X бачить усі запити з однієї адреси,
   * і десяток поспіль без перерви — це вже не людина. Тести ставлять нуль.
   */
  static pauseMs(): number {
    const raw = Number(process.env.YCB_PEOPLE_PAUSE_MS || NaN);
    if (Number.isFinite(raw) && raw >= 0) return raw;
    return 1500 + Math.floor(Math.random() * 1500);
  }
}
