import { LimitResetTime } from "./limit-reset-time";

/** Мітка ліміту в стані задачі. */
export type LimitState = {
  limitedAt?: number;
  limitRetryAt?: number;
  limitTries?: number;
  limitMessage?: string;
};

export type LimitedJob = {
  id: string;
  title: string;
  createdAt: number;
  retryAt: number;
  tries: number;
  /** Спроби вичерпано — далі задача сама не піде. */
  exhausted: boolean;
  message: string | null;
};

const FALLBACK_WAITS_MIN = [15, 30, 60, 120];
const MAX_TRIES = 8;
/** Межа ліміту рахується не за нашим годинником. */
const CLOCK_SLACK_MS = 60_000;
const MESSAGE_MAX_CHARS = 400;

export class LimitSchedule {
  static readonly CLEARED: LimitState = {
    limitedAt: undefined,
    limitRetryAt: undefined,
    limitTries: undefined,
    limitMessage: undefined,
  };

  static next(previous: LimitState, message: string, now = Date.now()): Required<LimitState> {
    const tries = (previous.limitTries ?? 0) + 1;
    return {
      limitedAt: now,
      limitRetryAt: LimitSchedule.retryAt(message, tries, now),
      limitTries: tries,
      limitMessage: message.slice(0, MESSAGE_MAX_CHARS),
    };
  }

  static isMarked(state: LimitState): boolean {
    return state.limitedAt !== undefined || state.limitRetryAt !== undefined;
  }

  static isExhausted(tries: number): boolean {
    return tries > MAX_TRIES;
  }

  private static retryAt(message: string, tries: number, now: number): number {
    const reset = LimitResetTime.parse(message, now);
    if (reset !== null) return reset + CLOCK_SLACK_MS;
    const waitMin = FALLBACK_WAITS_MIN[Math.min(tries - 1, FALLBACK_WAITS_MIN.length - 1)]!;
    return now + waitMin * 60_000;
  }
}
