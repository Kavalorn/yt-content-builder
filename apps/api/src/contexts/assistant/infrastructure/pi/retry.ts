import { isSharedPool } from "../../domain/provider-error";
import type { Pi } from "./runtime";

/**
 * Перепитати провайдера, коли він відповів помилкою.
 *
 * Безкоштовна модель відмовляє часто й не по справі: «rate limit» раз на
 * хвилину, «provider returned error» на рівному місці, обрив з'єднання посеред
 * потоку. Падати на першій такій відповіді означає втратити годину роботи кроку
 * через секундну заминку на чужому боці.
 *
 * Правила — не наші. Класифікатор помилок (`isRetryableAssistantError`) і
 * розрахунок затримки (`retryDelayMs`) беруться з pi, тож перепитуємо ми рівно
 * там і рівно стільки, скільки його власний CLI. Головне в тому класифікаторі —
 * що він відрізняє заминку від вичерпаної квоти: «quota exceeded» і «billing»
 * не ретраяться взагалі, бо до кінця доби відповідь не зміниться.
 *
 * Повторюється один запит до моделі, а не хід агента: інструменти, які вже
 * відпрацювали, не запускаються вдруге. Невдала спроба відкидається цілком — те
 * саме робить harness pi в себе.
 */

export type RetryPolicy = {
  enabled: boolean;
  maxRetries: number;
  baseDelayMs: number;
  maxAgentDelayMs: number;
  /** Стеля паузи для чужого котла — див. `waitFor` нижче. */
  sharedPoolDelayMs: number;
  /** Скільки терпіти глухий простій — див. `retrying` нижче. */
  maxStallMs: number;
};

/**
 * Скільки чекати перед наступною спробою.
 *
 * Подвоєння працює, коли навантаження створюємо ми: відступаючи, ми його й
 * знімаємо. Але спільний безкоштовний пул наповнюють чужі люди, а він
 * відкривається на секунди — виміряно на `qwen3.8-27b:free`: сорок проб за дві
 * хвилини, дві вдалі. Відступ там шкодить: за півгодини подвоєння дає сім
 * спроб (шанс пройти ≈30%), а рівна пауза в півхвилини — шістдесят (≈95%).
 * Тому для цього виду відмов затримка впирається в невелику стелю, а бюджет
 * спроб лишається тим самим.
 */
function waitFor(pi: Pi, policy: RetryPolicy, attempt: number, error: string): number {
  const full = pi.ai.retryDelayMs(policy, attempt);
  return isSharedPool(error) ? Math.min(full, policy.sharedPoolDelayMs) : full;
}

/** Про кожну паузу треба сказати вголос: крок може мовчати годинами. */
export type OnRetry = (
  attempt: number,
  maxRetries: number,
  delayMs: number,
  error: string,
) => void;

class Aborted extends Error {}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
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

type StreamFn = Pi["models"]["streamSimple"];

/**
 * Обгортка над потоком моделі: назовні той самий `streamFn`, тільки терплячий.
 *
 * Події невдалої спроби доходять до агента як є — у кожній із них їде повний
 * знімок відповіді, тож наступна спроба просто перезаписує попередню. Завершальна
 * подія притримується: саме вона закриває потік, і віддати її означало б
 * оголосити виклик невдалим до того, як ми спробували ще раз.
 *
 * Терпіння міряється не спробами, а простоєм поспіль, і лічильник живе на весь
 * виклик, а не на один хід. Причина видно з живого прогону: агентний крок — це
 * десятки ходів, кожен новий хід починав відлік спроб заново, і єдиним, що
 * колись зупиняло крок, лишався годинний таймаут. Година очікування нікому не
 * потрібна: краще чесно впасти через десять хвилин глухої тиші, віддати
 * `LimitError` і дати автодоводці взяти крок пізніше.
 *
 * Лічильник обнуляється на кожній вдалій відповіді — саме тому це «простій
 * поспіль», а не сума за весь виклик. Крок, який іде й лише інколи перечікує
 * заминку, здоровий; крок, який півгодини не може достукатись, — ні.
 */
export function retrying(
  pi: Pi,
  policy: RetryPolicy,
  signal: AbortSignal | undefined,
  onRetry?: OnRetry,
): StreamFn {
  const { ai, models } = pi;
  const base = models.streamSimple.bind(models);
  if (!policy.enabled || policy.maxRetries <= 0) return base;

  // Простій поспіль за весь виклик: ходів багато, терпіння одне.
  let stalled = 0;

  return ((model, context, options) => {
    const out = ai.createAssistantMessageEventStream();

    void (async () => {
      for (let attempt = 0; ; attempt += 1) {
        const inner = base(model, context, options);
        let last: Parameters<typeof out.push>[0] | null = null;

        for await (const event of inner) {
          if (event.type === "done" || event.type === "error") {
            last = event;
            continue;
          }
          out.push(event);
        }

        const message = await inner.result();
        if (message.stopReason !== "error") stalled = 0;

        const again =
          message.stopReason === "error" &&
          attempt < policy.maxRetries &&
          stalled < policy.maxStallMs &&
          ai.isRetryableAssistantError(message);

        if (!again) {
          if (last) out.push(last);
          else out.end(message);
          return;
        }

        const said = message.errorMessage ?? "невідома помилка";
        const delayMs = waitFor(pi, policy, attempt + 1, said);
        stalled += delayMs;
        onRetry?.(attempt + 1, policy.maxRetries, delayMs, said);

        try {
          await sleep(delayMs, signal);
        } catch {
          // Скасування посеред паузи — це скасування виклику, а не його провал.
          out.end({ ...message, stopReason: "aborted" });
          return;
        }
      }
    })();

    return out;
  }) as StreamFn;
}
