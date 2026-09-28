import { Injectable } from "@nestjs/common";

const BASE = "https://openrouter.ai/api/v1";
const TIMEOUT_MS = 15_000;
/** Баланс міняється лише з витратами — хвилини в пам'яті досить, а сторінка питає частіше. */
const CACHE_MS = 60_000;

export type OpenRouterBalance = {
  /** Скільки лишилось на рахунку, долари. */
  balance: number;
  /** Скільки всього поповнено. */
  credits: number;
  /** Скільки цей ключ витратив сьогодні (UTC), якщо OpenRouter назвав. */
  today: number | null;
};

/**
 * Баланс рахунку OpenRouter: `/credits` каже, скільки поповнено й витрачено на
 * всьому рахунку, `/key` — скільки цей ключ витратив за день. Обидва працюють
 * зі звичайним ключем і нічого не коштують.
 */
@Injectable()
export class OpenRouterBalanceClient {
  private cache: { key: string; at: number; value: OpenRouterBalance } | null = null;

  async balance(key: string, force = false): Promise<OpenRouterBalance> {
    if (!force && this.cache?.key === key && Date.now() - this.cache.at < CACHE_MS) return this.cache.value;

    const [credits, info] = await Promise.all([
      this.get<{ total_credits?: unknown; total_usage?: unknown }>("/credits", key),
      this.get<{ usage_daily?: unknown }>("/key", key).catch(() => null),
    ]);
    const total = Number(credits.total_credits);
    const spent = Number(credits.total_usage);
    if (!Number.isFinite(total) || !Number.isFinite(spent)) throw new Error("OpenRouter не назвав баланс");

    const today = Number(info?.usage_daily);
    const value = { balance: total - spent, credits: total, today: Number.isFinite(today) ? today : null };
    this.cache = { key, at: Date.now(), value };
    return value;
  }

  private async get<T>(path: string, key: string): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 401 || res.status === 403) throw new Error("OpenRouter не прийняв ключ");
    if (!res.ok) throw new Error(`OpenRouter відповів ${res.status}`);
    return (((await res.json()) as { data?: T }).data ?? {}) as T;
  }
}
