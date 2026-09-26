import { Injectable } from "@nestjs/common";
import { sleep } from "../../../../platform/runtime";
import { ChannelAuth } from "../../../publishing/public-api";
import { GoogleFailure } from "./google-failure";

const RETRIES = 2;
const RETRY_PAUSE_MS = 1500;

/**
 * Запит до API аналітики від імені каналу: токен дає публікація. «Занадто
 * часто» й збої самого Google повторюються двічі з паузою; решта — одразу нагору.
 */
@Injectable()
export class GoogleApiClient {
  constructor(private readonly auth: ChannelAuth) {}

  async fetch(channelId: string, url: string, init: RequestInit = {}): Promise<Response> {
    const token = await this.auth.accessToken(channelId);
    for (let attempt = 0; ; attempt += 1) {
      const res = await fetch(url, {
        ...init,
        headers: { ...(init.headers as Record<string, string> | undefined), authorization: `Bearer ${token}` },
      });
      if (res.ok) return res;

      const failure = await GoogleFailure.from(res);
      const passing = failure.kind === "rate" || res.status >= 500;
      if (!passing || attempt >= RETRIES) throw failure;
      await sleep(RETRY_PAUSE_MS * (attempt + 1));
    }
  }
}
