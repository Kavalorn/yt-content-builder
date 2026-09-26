import { Injectable } from "@nestjs/common";
import { SettingsService } from "../../../settings/public-api";
import type { ChannelRow } from "../persistence/channel-record";
import { AUTH_ENDPOINT, SCOPES } from "../youtube/youtube.endpoints";
import { YouTubeError } from "../youtube/youtube.error";
import type { Tokens } from "../youtube/youtube.types";
import { GoogleTokenApi } from "./google-token.api";
import { OAuthCredentials } from "./oauth-credentials";

const STATE_KEY = "youtube_oauth_state";
/** З запасом навіть на вхід у чужий акаунт. */
const STATE_TTL_MS = 30 * 60_000;

type PendingConsent = {
  state: string;
  ts: number;
  /** Канал, який перепідключають; `null` — додають новий. */
  channel: string | null;
  /** `null` — спільний клієнт. */
  client: string | null;
};

export type ConsentGrant = {
  tokens: Tokens;
  email: string | null;
  /** Канал, який збирались перепідключити. */
  meant: string | null;
  client: string | null;
};

/**
 * Згода Google. Одноразовий `state` лежить у базі, а не в пам'яті процесу:
 * флоу, початий до перезапуску, не має обриватись на «невідомий state».
 */
@Injectable()
export class ConsentFlow {
  constructor(
    private readonly credentials: OAuthCredentials,
    private readonly tokens: GoogleTokenApi,
    private readonly settings: SettingsService,
  ) {}

  /**
   * `offline` + `consent` — єдиний надійний спосіб отримати токен оновлення;
   * `select_account` — бо акаунтів кілька, і без нього Google мовчки бере поточний.
   */
  async url(channel: ChannelRow | null = null, client: string | null = null): Promise<string> {
    const creds = await this.credentials.require(client);
    const pending: PendingConsent = { state: crypto.randomUUID(), ts: Date.now(), channel: channel?.id ?? null, client };
    this.settings.set(STATE_KEY, JSON.stringify(pending));

    const params = new URLSearchParams({
      client_id: creds.clientId,
      redirect_uri: creds.redirectUri,
      response_type: "code",
      scope: SCOPES.join(" "),
      access_type: "offline",
      prompt: "select_account consent",
      include_granted_scopes: "true",
      state: pending.state,
    });
    if (channel?.email) params.set("login_hint", channel.email);
    return `${AUTH_ENDPOINT}?${params}`;
  }

  async exchange(code: string, state: string | null): Promise<ConsentGrant> {
    const pending = this.takeState(state);
    if (!pending) throw new YouTubeError("прострочений або чужий запит на підключення");
    this.settings.set(STATE_KEY, "");

    const creds = await this.credentials.require(pending.client);
    const payload = await this.tokens.request({
      code,
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      redirect_uri: creds.redirectUri,
      grant_type: "authorization_code",
    });
    if (!payload.refresh_token) {
      throw new YouTubeError(
        "Google не дав токена оновлення — заберіть доступ застосунку в акаунті й підключіть канал ще раз",
      );
    }

    return {
      tokens: {
        refreshToken: payload.refresh_token,
        accessToken: payload.access_token ?? null,
        expiresAt: GoogleTokenApi.expiresAt(payload),
        scope: payload.scope ?? SCOPES.join(" "),
      },
      email: GoogleTokenApi.emailOf(payload.id_token),
      meant: pending.channel,
      client: pending.client,
    };
  }

  /** `null` — чужа або прострочена згода. */
  private takeState(state: string | null): PendingConsent | null {
    const raw = this.settings.get(STATE_KEY);
    if (!raw || !state) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<PendingConsent>;
      if (typeof parsed.ts !== "number" || Date.now() - parsed.ts > STATE_TTL_MS) return null;
      if (parsed.state !== state) return null;
      return { state, ts: parsed.ts, channel: parsed.channel ?? null, client: parsed.client ?? null };
    } catch {
      return null;
    }
  }
}
