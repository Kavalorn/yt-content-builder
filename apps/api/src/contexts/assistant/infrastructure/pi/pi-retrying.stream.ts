import { ProviderFault } from "../../domain/provider/provider-fault";
import type { RetryPolicy } from "./pi-retry.policy";
import type { Pi } from "./pi.runtime";

type StreamFn = Pi["models"]["streamSimple"];

export type OnRetry = (attempt: number, maxRetries: number, delayMs: number, error: string) => void;

/** Названа провайдером пауза — до межі вікна; трохи зверху, щоб не влучити в саму межу. */
const HINT_MARGIN_MS = 500;

class Aborted extends Error {}

/**
 * Потік моделі, який перепитує провайдера після відмови.
 *
 * Що ретраїти і скільки чекати — вирішує сам pi (`isRetryableAssistantError`,
 * `retryDelayMs`): заминку перечікуємо, вичерпану квоту — ні. Повторюється
 * один запит до моделі, а не хід агента: інструменти вдруге не запускаються.
 *
 * Виняток — відмова, у якій провайдер сам назвав паузу («try again in 6s»):
 * її перечікуємо рівно стільки, навіть якщо pi вважає її квотою. Groq на
 * ліміті токенів за хвилину дописує посилання на `settings/billing`, і pi за
 * цим словом валив кожен такий виклик з першого разу.
 *
 * Терпіння міряється простоєм поспіль на весь виклик, а не спробами на хід:
 * агентний крок — це десятки ходів, і кожен починав би відлік заново.
 */
export class PiRetryingStream {
  /** Простій поспіль; обнуляється кожною вдалою відповіддю. */
  private stalledMs = 0;

  private constructor(
    private readonly pi: Pi,
    private readonly policy: RetryPolicy,
    private readonly signal: AbortSignal | undefined,
    private readonly onRetry: OnRetry | undefined,
  ) {}

  static wrap(pi: Pi, policy: RetryPolicy, signal: AbortSignal | undefined, onRetry?: OnRetry): StreamFn {
    const base = pi.models.streamSimple.bind(pi.models);
    if (!policy.enabled || policy.maxRetries <= 0) return base;
    const retrying = new PiRetryingStream(pi, policy, signal, onRetry);
    return ((model, context, options) => retrying.stream(base, model, context, options)) as StreamFn;
  }

  /**
   * Події невдалої спроби доходять до агента як є — наступна перезаписує
   * попередню. Притримується лише завершальна: вона закрила б потік раніше,
   * ніж ми спробували ще раз.
   */
  private stream(base: StreamFn, ...args: Parameters<StreamFn>): ReturnType<StreamFn> {
    const out = this.pi.ai.createAssistantMessageEventStream();

    void (async () => {
      for (let attempt = 0; ; attempt += 1) {
        const inner = base(...args);
        let last: Parameters<typeof out.push>[0] | null = null;
        for await (const event of inner) {
          if (event.type === "done" || event.type === "error") last = event;
          else out.push(event);
        }

        const message = await inner.result();
        if (message.stopReason !== "error") this.stalledMs = 0;

        if (!this.shouldRetry(message, attempt)) {
          if (last) out.push(last);
          else out.end(message);
          return;
        }

        const error = message.errorMessage ?? "невідома помилка";
        const delayMs = this.delayFor(attempt + 1, error);
        this.stalledMs += delayMs;
        this.onRetry?.(attempt + 1, this.policy.maxRetries, delayMs, error);

        try {
          await this.sleep(delayMs);
        } catch {
          out.end({ ...message, stopReason: "aborted" });
          return;
        }
      }
    })();

    return out as ReturnType<StreamFn>;
  }

  private shouldRetry(message: Awaited<ReturnType<ReturnType<StreamFn>["result"]>>, attempt: number): boolean {
    return (
      message.stopReason === "error" &&
      attempt < this.policy.maxRetries &&
      this.stalledMs < this.policy.maxStallMs &&
      (this.pi.ai.isRetryableAssistantError(message) || this.hintedWait(message.errorMessage ?? "") !== null)
    );
  }

  /**
   * Подвоєння знімає навантаження, яке створюємо ми. Спільний пул наповнюють
   * чужі люди, а відкривається він на секунди — там пауза впирається у свою стелю.
   * Назвав провайдер паузу сам — чекаємо її, а не вгадуємо.
   */
  private delayFor(attempt: number, error: string): number {
    const hinted = this.hintedWait(error);
    if (hinted !== null) return hinted + HINT_MARGIN_MS;
    const full = this.pi.ai.retryDelayMs(this.policy, attempt);
    return ProviderFault.isSharedPool(error) ? Math.min(full, this.policy.sharedPoolDelayMs) : full;
  }

  /** Пауза довша за стелю — це вже не заминка, а добовий ліміт: її не перечікуємо. */
  private hintedWait(error: string): number | null {
    const hint = ProviderFault.waitHint(error);
    return hint !== null && hint <= this.policy.maxAgentDelayMs ? hint : null;
  }

  private sleep(ms: number): Promise<void> {
    const signal = this.signal;
    return new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new Aborted());
      const timer = setTimeout(resolve, ms);
      signal?.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new Aborted());
        },
        { once: true },
      );
    });
  }
}
