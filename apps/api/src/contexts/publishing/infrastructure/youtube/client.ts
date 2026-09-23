import { charge, markExhausted, type QuotaOp } from "../../application/quota";
import { API, YouTubeError } from "./youtube-api";
import type { OwnChannel } from "./youtube-api";
import { authFor } from "./auth";
import { updateLook } from "./channels";

/**
 * Виклик до API каналу: одне місце, де рахується квота й розбираються відмови.
 *
 * Google відповідає помилкою на десяток різних способів, і лише один із них —
 * «квоти більше немає». Відрізняти їх треба в одному місці, бо від цього
 * залежить, чекати до півночі чи показати людині проблему.
 */

// ── виклики API ─────────────────────────────────────────────────────────────

type ApiError = {
  error?: { message?: string; errors?: { reason?: string }[]; code?: number };
};

/** Розібрана відмова Google. Окремо від кидання — її ще треба порахувати. */
export async function failure(res: Response, fallback: string): Promise<YouTubeError> {
  const text = await res.text().catch(() => "");
  let message = fallback;
  let reason: string | null = null;

  try {
    const parsed = JSON.parse(text) as ApiError;
    if (parsed.error?.message) message = parsed.error.message;
    reason = parsed.error?.errors?.[0]?.reason ?? null;
  } catch {
    if (text.trim()) message = text.slice(0, 400);
  }

  return new YouTubeError(message, res.status, reason);
}

export async function fail(res: Response, fallback: string): Promise<never> {
  throw await failure(res, fallback);
}

/**
 * Відмова саме через добову квоту.
 *
 * `rateLimitExceeded` сюди не входить навмисно: це «занадто часто», а не
 * «на сьогодні все», і минає воно за секунди.
 */
const isQuotaError = (error: YouTubeError): boolean =>
  error.reason === "quotaExceeded" || error.reason === "dailyLimitExceeded";

/**
 * Хто платить за запит.
 *
 * Списуємо ПІСЛЯ відповіді й лише тоді, коли Google запит виконав: відмова
 * через вичерпану квоту сама квоти не коштує. Зате вона коштує нам знання —
 * наш підрахунок відстав, і про це треба записати окремо.
 */
export function account(op: QuotaOp, spend: Spend, error?: YouTubeError) {
  if (!error) {
    charge(op, spend);
    return;
  }
  if (isQuotaError(error)) markExhausted(spend.note ?? op, spend.project ?? null);
  else charge(op, spend);
}

/**
 * Кому приписати витрату й від чийого імені йти.
 *
 * `channel` — чиїм ключем стукати. Для всього, що стосується власних відео, він
 * обов'язковий за змістом: приховане й заплановане бачить лише власник, а
 * вантажити на канал можна тільки його ж ключем. Порожньо — годиться будь-який
 * живий канал; так ходить розвідка по чужих, публічних даних.
 */
export type Spend = {
  jobId?: string | null;
  note?: string | null;
  channel?: string | null;
  /**
   * Чий проєкт платить. Заповнює той, хто взяв токен: лише він знає, від
   * чийого імені пішов запит.
   */
  project?: string | null;
};

export async function api<T>(
  url: string,
  op: QuotaOp,
  init?: RequestInit,
  spend: Spend = {},
): Promise<T> {
  const auth = await authFor(spend.channel);
  return call<T>(auth.token, url, op, init, { ...spend, project: auth.project });
}

/** Запит із уже відомим токеном — для тієї єдиної миті, коли канал ще не записаний. */
async function call<T>(
  token: string,
  url: string,
  op: QuotaOp,
  init: RequestInit | undefined,
  spend: Spend,
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(init?.headers ?? {}), authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const error = await failure(res, `YouTube відповів ${res.status}`);
    account(op, spend, error);
    throw error;
  }

  account(op, spend);
  return (await res.json()) as T;
}

type OwnItem = {
  id: string;
  snippet?: {
    title?: string;
    customUrl?: string;
    thumbnails?: { default?: { url?: string }; medium?: { url?: string } };
  };
};

const ownOf = (item: OwnItem): OwnChannel => ({
  id: item.id,
  title: item.snippet?.title ?? item.id,
  handle: item.snippet?.customUrl ?? null,
  thumb: item.snippet?.thumbnails?.default?.url ?? item.snippet?.thumbnails?.medium?.url ?? null,
});

/**
 * Власний канал токена. Функцією, а не константою: `API` приходить із модуля,
 * який сам імпортує цей, і в мить завантаження його ще немає.
 */
const mine = () => `${API}/channels?part=snippet&mine=true`;

/**
 * Чий це токен — одразу після згоди.
 *
 * Токен ще ні до чого не прив'язаний: канал, якому він належить, ми саме й
 * дізнаємось цим запитом. `null` — в акаунта немає каналу YouTube.
 */
export async function ownChannel(token: string, project: string | null): Promise<OwnChannel | null> {
  const data = await call<{ items?: OwnItem[] }>(token, mine(), "channels.list", undefined, {
    note: "підключення каналу",
    project,
  });
  const item = data.items?.[0];
  return item ? ownOf(item) : null;
}

/** Перечитати назву й аватар каналу. Коштує одиницю квоти — тому лише кнопкою. */
export async function refreshLook(channelId: string): Promise<OwnChannel | null> {
  const data = await api<{ items?: OwnItem[] }>(mine(), "channels.list", undefined, {
    channel: channelId,
    note: "назва каналу",
  });
  const item = data.items?.[0];
  if (!item) return null;
  // Ключ, що веде на інший канал, — не привід переписати цьому назву чужою.
  if (item.id !== channelId) {
    throw new YouTubeError("ключ цього каналу веде на інший канал — перепідключіть його");
  }

  const own = ownOf(item);
  updateLook(channelId, own);
  return own;
}
