import { Injectable } from "@nestjs/common";
import type { FreeRequests } from "@ycb/contracts";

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
  /** Запити до безкоштовних моделей за сьогодні; `null` — OpenRouter не назвав. */
  free: FreeRequests | null;
};

type KeyInfo = {
  usage_daily?: unknown;
  free_model_daily_requests?: { used?: unknown; limit?: unknown };
};

/**
 * Баланс рахунку OpenRouter: `/credits` каже, скільки поповнено й витрачено на
 * всьому рахунку, `/key` — скільки цей ключ витратив за день і скільки
 * безкоштовних запитів уже з'їв. Обидва працюють зі звичайним ключем і нічого
 * не коштують.
 */
@Injectable()
export class OpenRouterBalanceClient {
  private cache: { key: string; at: number; value: OpenRouterBalance } | null = null;

  async balance(key: string, force = false): Promise<OpenRouterBalance> {
    if (!force && this.cache?.key === key && Date.now() - this.cache.at < CACHE_MS) return this.cache.value;

    const [credits, info] = await Promise.all([
      this.get<{ total_credits?: unknown; total_usage?: unknown }>("/credits", key),
      this.get<KeyInfo>("/key", key).catch(() => null),
    ]);
    const total = Number(credits.total_credits);
    const spent = Number(credits.total_usage);
    if (!Number.isFinite(total) || !Number.isFinite(spent)) throw new Error("OpenRouter не назвав баланс");

    const today = Number(info?.usage_daily);
    const value = {
      balance: total - spent,
      credits: total,
      today: Number.isFinite(today) ? today : null,
      free: OpenRouterBalanceClient.free(info),
    };
    this.cache = { key, at: Date.now(), value };
    return value;
  }

  /** Лічильник без ліміту чи з кривими числами — не лічильник: краще нічого, ніж «0 із 0». */
  static free(info: KeyInfo | null): FreeRequests | null {
    const used = Number(info?.free_model_daily_requests?.used);
    const limit = Number(info?.free_model_daily_requests?.limit);
    if (!Number.isFinite(used) || !Number.isFinite(limit) || limit <= 0) return null;
    return { used: Math.max(0, used), limit };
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
