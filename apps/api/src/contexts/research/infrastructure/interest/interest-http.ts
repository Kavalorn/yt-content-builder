/**
 * Запит до відкритого API джерела інтересу.
 *
 * Підпис — наш, а не браузера: Вікімедіа прямо просить скрипти назватись і
 * безіменних відсікає першими. Пошти в ньому немає навмисно — вона тут нікому
 * не потрібна.
 */
const USER_AGENT = "yt-content-builder/0.1 (local research tool)";

/** Довше чекати нема сенсу: ці API відповідають за десяті частки секунди. */
const TIMEOUT_MS = 20_000;

export class InterestHttp {
  /** Статус і розібране тіло. Не JSON — `null`: відмову розбирає той, хто питав. */
  static async json<T>(url: string, signal?: AbortSignal): Promise<{ status: number; body: T | null }> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const res = await fetch(url, {
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: { "user-agent": USER_AGENT, accept: "application/json" },
    });
    const body = (await res.json().catch(() => null)) as T | null;
    return { status: res.status, body };
  }
}

/** Що прочитано з джерела: ненульові доби й остання доба, яку воно вже знає. */
export type SourceRead = { points: { day: number; value: number }[]; toDay: number | null };
