import { Injectable } from "@nestjs/common";
import { ChannelRecord, type ChannelRow } from "../persistence/channel-record";
import { ChannelRepository } from "../persistence/channel.repository";
import { YouTubeError } from "../youtube/youtube.error";
import { GoogleTokenApi, type TokenResponse } from "./google-token.api";
import { OAuthClientFiles } from "./oauth-client.files";
import { OAuthCredentials } from "./oauth-credentials";

export type ChannelToken = { token: string; channel: string; project: string | null };

/**
 * Свіжий токен доступу каналу разом із тим, чию квоту він витрачає.
 * `invalid_grant` записується на канал: сама відмова не минає, і людина
 * має побачити її ще до кнопки.
 */
@Injectable()
export class ChannelAuth {
  constructor(
    private readonly channels: ChannelRepository,
    private readonly credentials: OAuthCredentials,
    private readonly tokens: GoogleTokenApi,
  ) {}

  async accessToken(channelId?: string | null): Promise<string> {
    return (await this.authFor(channelId)).token;
  }

  async authFor(channelId?: string | null): Promise<ChannelToken> {
    const row = this.pick(channelId);
    const project = OAuthClientFiles.projectOfClient(row.clientId);
    const tokens = ChannelRecord.tokens(row);
    if (!tokens || row.problem) throw new YouTubeError(ChannelAuth.deadEnd(row));
    if (tokens.accessToken && Date.now() < tokens.expiresAt) return { token: tokens.accessToken, channel: row.id, project };

    const creds = await this.credentials.require(row.clientId);
    let payload: TokenResponse;
    try {
      payload = await this.tokens.request({
        refresh_token: tokens.refreshToken,
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        grant_type: "refresh_token",
      });
    } catch (error) {
      if (error instanceof YouTubeError && error.reason === "invalid_grant") {
        this.channels.markProblem(row.id, "Google більше не приймає згоду — перепідключіть канал");
        throw new YouTubeError(ChannelAuth.deadEnd(this.channels.get(row.id) ?? row), error.status, error.reason);
      }
      throw error;
    }
    if (!payload.access_token) throw new YouTubeError("Google не дав токена доступу");

    this.channels.writeTokens(row.id, {
      ...tokens,
      accessToken: payload.access_token,
      expiresAt: GoogleTokenApi.expiresAt(payload),
    });
    return { token: payload.access_token, channel: row.id, project };
  }

  /**
   * Названий канал — лише він: відео каналу А не вантажиться ключем Б. Не
   * названий — будь-який живий, спершу обраний (розвідці потрібні лише публічні дані).
   */
  private pick(channelId: string | null | undefined): ChannelRow {
    if (channelId) {
      const row = this.channels.get(channelId);
      if (!row) throw new YouTubeError("такого каналу немає серед підключених");
      return row;
    }
    const active = this.channels.active();
    if (ChannelRecord.usable(active)) return active;
    const any = this.channels.list().find((row) => ChannelRecord.usable(row));
    if (any) return any;
    if (active) return active;
    throw new YouTubeError("канал не підключено");
  }

  private static deadEnd(row: ChannelRow): string {
    return row.problem
      ? `«${row.title}»: ${row.problem}`
      : `«${row.title}» від'єднано — підключіть його знову в налаштуваннях`;
  }
}
