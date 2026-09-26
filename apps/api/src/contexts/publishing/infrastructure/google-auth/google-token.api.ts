import { Injectable } from "@nestjs/common";
import { TOKEN_ENDPOINT } from "../youtube/youtube.endpoints";
import { YouTubeError } from "../youtube/youtube.error";

export type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  id_token?: string;
  error?: string;
  error_description?: string;
};

/** Запас у хвилину: вивантаження на повільному каналі може перетнути годину життя токена. */
const EXPIRY_MARGIN_MS = 60_000;

@Injectable()
export class GoogleTokenApi {
  /** Код відмови окремо від тексту: `invalid_grant` — «згода більше не діє». */
  async request(body: Record<string, string>): Promise<TokenResponse> {
    const res = await fetch(TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(body),
    });
    const payload = (await res.json().catch(() => ({}))) as TokenResponse;
    if (!res.ok || payload.error) {
      throw new YouTubeError(
        payload.error_description || payload.error || `Google відповів ${res.status}`,
        res.status,
        payload.error ?? null,
      );
    }
    return payload;
  }

  static expiresAt(payload: TokenResponse): number {
    return Date.now() + (payload.expires_in ?? 3600) * 1000 - EXPIRY_MARGIN_MS;
  }

  /**
   * Пошта з `id_token`. Підпис не перевіряється: токен прийшов просто з
   * Google у відповідь на запит із нашим секретом, по TLS.
   */
  static emailOf(idToken: string | undefined): string | null {
    const payload = idToken?.split(".")[1];
    if (!payload) return null;
    try {
      const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email?: unknown };
      return typeof claims.email === "string" && claims.email.includes("@") ? claims.email : null;
    } catch {
      return null;
    }
  }
}
