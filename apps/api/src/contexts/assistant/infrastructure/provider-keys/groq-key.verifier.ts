import { Injectable } from "@nestjs/common";
import type { KeyCheck, ProviderKeyVerifier } from "../../domain/ports/provider-key-verifier.port";

const TIMEOUT_MS = 15_000;

/** Окремого опису ключа в Groq немає — питаємо список моделей. */
@Injectable()
export class GroqKeyVerifier implements ProviderKeyVerifier {
  readonly provider = "groq" as const;

  async verify(key: string): Promise<KeyCheck> {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 401 || res.status === 403) return { ok: false, rejected: true, note: "ключ не прийнято" };
    if (!res.ok) return { ok: false, note: `Groq відповів ${res.status}` };

    const body = (await res.json()) as { data?: unknown[] };
    return { ok: true, note: `ключ робочий, моделей у відповіді: ${body.data?.length ?? 0}` };
  }
}
