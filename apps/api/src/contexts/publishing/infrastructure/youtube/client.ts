import { charge, markExhausted, type QuotaOp } from "../../application/quota";
import { API, SCOPES, YouTubeError } from "./youtube-api";
import type { Channel, YouTubeStatus } from "./youtube-api";
import { accessToken, credentialsPath, loadCredentials, mayManage, readTokens, redirectUri, writeTokens } from "./auth";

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
  if (isQuotaError(error)) markExhausted(spend.note ?? op);
  else charge(op, spend);
}

/** Кому приписати витрату: задача й те, що людина впізнає в списку. */
export type Spend = { jobId?: string | null; note?: string | null };

export async function api<T>(
  url: string,
  op: QuotaOp,
  init?: RequestInit,
  spend: Spend = {},
): Promise<T> {
  const token = await accessToken();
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

/** Канал, до якого прив'язані токени. Кешується в тому ж записі, що й вони. */
export async function refreshChannel(): Promise<Channel | null> {
  const data = await api<{ items?: { id: string; snippet?: { title?: string } }[] }>(
    `${API}/channels?part=snippet&mine=true`,
    "channels.list",
  );

  const item = data.items?.[0];
  if (!item) return null;

  const channel: Channel = {
    id: item.id,
    title: item.snippet?.title ?? item.id,
    url: `https://www.youtube.com/channel/${item.id}`,
  };

  const tokens = readTokens();
  if (tokens) writeTokens({ ...tokens, channelId: channel.id, channelTitle: channel.title });

  return channel;
}

/**
 * Стан підключення для панелі.
 *
 * Мережу тут не чіпаємо: цей запит малює екран і має відповідати миттєво навіть
 * тоді, коли інтернету немає. Ім'я каналу береться з того, що зберегли при
 * підключенні.
 */
export async function youtubeStatus(): Promise<YouTubeStatus> {
  const creds = await loadCredentials();
  const tokens = readTokens();

  return {
    configured: Boolean(creds),
    connected: Boolean(tokens),
    channel:
      tokens?.channelId && tokens.channelTitle
        ? {
            id: tokens.channelId,
            title: tokens.channelTitle,
            url: `https://www.youtube.com/channel/${tokens.channelId}`,
          }
        : null,
    redirectUri: redirectUri(),
    credentialsFile: credentialsPath(),
    scopes: SCOPES,
    connectedAt: tokens?.connectedAt ?? null,
    canManage: mayManage(tokens),
    problem: creds
      ? null
      : `немає client_secret: покладіть файл із Google Cloud у ${credentialsPath()}`,
  };
}
