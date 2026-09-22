import type { ProviderId } from "@ycb/contracts";
import { apiKey, dropKey, saveKey } from "../infrastructure/providers/keys";

/**
 * Ключ провайдера з боку панелі: перевірити й покласти.
 *
 * Перевірка не формальність. Ключ із зайвим пробілом або від іншого сервісу
 * виглядає як робочий, і дізнатись про це можна було б аж на кроці сцен —
 * через годину після того, як його вставили. Один запит до провайдера зараз
 * коштує нічого й відповідає на це одразу.
 *
 * Ключ у відповідь не повертається ніколи — ні цілим, ні в тексті помилки.
 */

const CHECK_TIMEOUT_MS = 15_000;

/** `rejected` — провайдер сказав «ні». Це не те саме, що «не вдалося спитати». */
type Check = { ok: boolean; note: string; rejected?: boolean };

const money = (v: unknown): string => `$${Number(v ?? 0).toFixed(2)}`;

/**
 * OpenRouter розповідає про ключ усе, що нам потрібно: тариф, залишок кредитів
 * і — найцінніше для безкоштовних моделей — скільки запитів лишилось сьогодні.
 */
async function checkOpenRouter(key: string): Promise<Check> {
  const res = await fetch("https://openrouter.ai/api/v1/key", {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
  });

  if (res.status === 401 || res.status === 403) {
    return { ok: false, rejected: true, note: "ключ не прийнято" };
  }
  if (!res.ok) return { ok: false, note: `OpenRouter відповів ${res.status}` };

  const body = (await res.json()) as {
    data?: {
      is_free_tier?: boolean;
      limit?: number | null;
      limit_remaining?: number | null;
      free_model_daily_requests?: { used?: number; limit?: number; remaining?: number };
    };
  };
  const d = body.data ?? {};
  const parts = [d.is_free_tier ? "безкоштовний тариф" : "платний тариф"];

  if (d.limit != null) parts.push(`кредитів ${money(d.limit_remaining)} із ${money(d.limit)}`);
  const free = d.free_model_daily_requests;
  if (free?.limit) {
    parts.push(`безкоштовних запитів сьогодні: лишилось ${free.remaining ?? 0} із ${free.limit}`);
  }

  return { ok: true, note: parts.join(", ") };
}

/** У Groq окремого опису ключа немає — питаємо список моделей. */
async function checkGroq(key: string): Promise<Check> {
  const res = await fetch("https://api.groq.com/openai/v1/models", {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
  });

  if (res.status === 401 || res.status === 403) {
    return { ok: false, rejected: true, note: "ключ не прийнято" };
  }
  if (!res.ok) return { ok: false, note: `Groq відповів ${res.status}` };

  const body = (await res.json()) as { data?: unknown[] };
  return { ok: true, note: `ключ робочий, моделей у відповіді: ${body.data?.length ?? 0}` };
}

/** Перевірити ключ у провайдера. Мережа могла й не відповісти — це не «поганий ключ». */
export async function checkProviderKey(provider: ProviderId, key: string): Promise<Check> {
  if (provider === "anthropic") return { ok: false, note: "Claude працює по підписці, без ключа" };
  try {
    return provider === "openrouter" ? await checkOpenRouter(key) : await checkGroq(key);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    return { ok: false, note: `не вдалося перевірити: ${why}` };
  }
}

export type SaveResult = { saved: boolean; note: string };

/**
 * Ключ мусить бути таким, щоб його можна було покласти в заголовок запиту.
 *
 * Перевірка не про формат конкретного провайдера, а про фізику: у заголовку
 * HTTP живуть лише друковані символи ASCII. Вставлений з кирилицею «ключ»
 * валив сам запит на перевірку — і це виглядало як «не додзвонились», тобто
 * як привід зберегти. Виглядало неправильно: такий ключ не запрацює ніколи.
 */
const HEADER_SAFE = /^[!-~]+$/;

/**
 * Покласти ключ, попередньо спитавши провайдера, чи він його впізнає.
 *
 * Відмову провайдера («ключ не прийнято») поважаємо й не зберігаємо. А от коли
 * не відповіла мережа — зберігаємо: інтернет міг відвалитись на секунду, і
 * втрачати через це щойно вставлений ключ безглуздо. Різниця видно з відповіді.
 */
export async function saveProviderKey(provider: ProviderId, key: string): Promise<SaveResult> {
  const trimmed = key.trim();
  if (!trimmed) return { saved: false, note: "порожній ключ" };
  if (!HEADER_SAFE.test(trimmed)) {
    return { saved: false, note: "ключ не прийнято: у ньому є символи, яких у ключі не буває" };
  }

  const check = await checkProviderKey(provider, trimmed);
  if (check.rejected) return { saved: false, note: check.note };

  saveKey(provider, trimmed);
  return { saved: true, note: check.ok ? check.note : `збережено, але ${check.note}` };
}

export function dropProviderKey(provider: ProviderId): void {
  dropKey(provider);
}

/** Чи є зараз чим ходити до провайдера — без показу самого ключа. */
export const keyPresent = (provider: ProviderId): boolean => apiKey(provider) !== null;
