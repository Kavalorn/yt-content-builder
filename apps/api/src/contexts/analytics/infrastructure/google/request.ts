import { accessToken } from "../../../publishing/public-api";
import { classify, type FailureKind } from "../../domain/failure";

/**
 * Запит до API аналітики від імені каналу.
 *
 * Згода й токен живуть у публікації — там само, де й решта ключів каналу, —
 * а сюди приходить лише готовий токен доступу. Квоти Data API ці запити не
 * чіпають: в аналітики своя, і рахувати її книгою витрат публікації означало б
 * показати людині витрату, якої не було.
 */

export class GoogleFailure extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly reason: string | null,
    readonly kind: FailureKind,
    /** Де ввімкнути API — Google дає посилання з номером саме того проєкту. */
    readonly enableUrl: string | null,
  ) {
    super(message);
    this.name = "GoogleFailure";
  }
}

type ErrorBody = {
  error?: {
    message?: string;
    status?: string;
    errors?: { reason?: string }[];
    details?: { reason?: string; metadata?: { activationUrl?: string } }[];
  };
};

/** Розібрати відмову: причина кодом і, якщо є, посилання на ввімкнення API. */
export async function failureOf(res: Response): Promise<GoogleFailure> {
  const text = await res.text().catch(() => "");
  let message = `Google відповів ${res.status}`;
  let reason: string | null = null;
  let enableUrl: string | null = null;

  try {
    const error = (JSON.parse(text) as ErrorBody).error;
    if (error?.message) message = error.message;
    reason =
      error?.errors?.find((e) => e.reason)?.reason ??
      error?.details?.find((d) => d.reason)?.reason ??
      error?.status ??
      null;
    enableUrl = error?.details?.find((d) => d.metadata?.activationUrl)?.metadata?.activationUrl ?? null;
  } catch {
    if (text.trim()) message = text.trim().slice(0, 300);
  }

  enableUrl ??=
    /https:\/\/console\.(?:developers|cloud)\.google\.com\/apis\/[^\s"')]+/.exec(message)?.[0] ?? null;

  return new GoogleFailure(message, res.status, reason, classify(res.status, reason, message), enableUrl);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Запит із токеном каналу.
 *
 * «Занадто часто» й збої самого Google повторюються двічі з паузою: це
 * мине за секунди, і ради них зривати довге завантаження історії не варто.
 * Решта відмов — одразу нагору, з причиною.
 */
export async function googleFetch(
  channelId: string,
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await accessToken(channelId);

  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(url, {
      ...init,
      headers: { ...(init.headers as Record<string, string> | undefined), authorization: `Bearer ${token}` },
    });
    if (res.ok) return res;

    const failure = await failureOf(res);
    const passing = failure.kind === "rate" || res.status >= 500;
    if (passing && attempt < 2) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    throw failure;
  }
}
