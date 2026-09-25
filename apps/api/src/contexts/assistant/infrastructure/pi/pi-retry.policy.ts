import { Injectable } from "@nestjs/common";
import { retryPolicy } from "../../../../platform/config";

export type RetryPolicy = {
  enabled: boolean;
  maxRetries: number;
  baseDelayMs: number;
  maxAgentDelayMs: number;
  /** Стеля паузи для зайнятого спільного пулу постачальника. */
  sharedPoolDelayMs: number;
  /** Скільки терпіти глухий простій поспіль, перш ніж здатись. */
  maxStallMs: number;
};

@Injectable()
export class PiRetryPolicy {
  current(): RetryPolicy {
    return retryPolicy();
  }
}
