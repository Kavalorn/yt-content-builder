import { Injectable } from "@nestjs/common";
import type { KeyCheck, ProviderKeyVerifier } from "../../domain/ports/provider-key-verifier.port";

const TIMEOUT_MS = 15_000;

type KeyInfo = {
  is_free_tier?: boolean;
  limit?: number | null;
  limit_remaining?: number | null;
  free_model_daily_requests?: { used?: number; limit?: number; remaining?: number };
};

/** OpenRouter розповідає про ключ усе: тариф, кредити й залишок безкоштовних запитів на сьогодні. */
@Injectable()
export class OpenRouterKeyVerifier implements ProviderKeyVerifier {
  readonly provider = "openrouter" as const;

  async verify(key: string): Promise<KeyCheck> {
    const res = await fetch("https://openrouter.ai/api/v1/key", {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 401 || res.status === 403) return { ok: false, rejected: true, note: "ключ не прийнято" };
    if (!res.ok) return { ok: false, note: `OpenRouter відповів ${res.status}` };

    const info = ((await res.json()) as { data?: KeyInfo }).data ?? {};
    return { ok: true, note: OpenRouterKeyVerifier.describe(info) };
  }

  private static describe(info: KeyInfo): string {
    const money = (value: unknown) => `$${Number(value ?? 0).toFixed(2)}`;
    const parts = [info.is_free_tier ? "безкоштовний тариф" : "платний тариф"];
    if (info.limit != null) parts.push(`кредитів ${money(info.limit_remaining)} із ${money(info.limit)}`);
    const free = info.free_model_daily_requests;
    if (free?.limit) parts.push(`безкоштовних запитів сьогодні: лишилось ${free.remaining ?? 0} із ${free.limit}`);
    return parts.join(", ");
  }
}
