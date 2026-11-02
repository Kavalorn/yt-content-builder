import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { ChannelRecord } from "../persistence/channel-record";
import { ChannelRepository } from "../persistence/channel.repository";
import { YouTubeApiClient } from "./youtube-api.client";
import { UPLOAD } from "./youtube.endpoints";
import { YouTubeError } from "./youtube.error";
import type { Spend } from "./youtube.types";

export type CaptionTrack = {
  /** Мова начитки, як у `defaultAudioLanguage` відео: `en`. */
  language: string;
  /** Текст `.srt`. */
  srt: string;
};

/**
 * Доріжка субтитрів до вже викладеного відео — 400 одиниць квоти.
 *
 * Назва доріжки порожня: тоді плеєр показує її просто мовою («English»), без
 * приписки, і поруч з автоматичними субтитрами YouTube вона стоїть як основна.
 */
@Injectable()
export class CaptionsApi {
  constructor(
    private readonly api: YouTubeApiClient,
    private readonly channels: ChannelRepository,
  ) {}

  async insert(videoId: string, track: CaptionTrack, spend: Spend & { channel: string }, signal?: AbortSignal): Promise<string> {
    if (!ChannelRecord.mayCaption(ChannelRecord.tokens(this.channels.get(spend.channel)))) {
      throw new YouTubeError("згода каналу видана без права на субтитри — перепідключіть канал у налаштуваннях");
    }
    const boundary = `ycb-${randomUUID()}`;
    const meta = { snippet: { videoId, language: track.language, name: "", isDraft: false } };
    const body = [
      `--${boundary}`,
      "content-type: application/json; charset=UTF-8",
      "",
      JSON.stringify(meta),
      `--${boundary}`,
      "content-type: application/octet-stream",
      "",
      track.srt,
      `--${boundary}--`,
      "",
    ].join("\r\n");

    const done = await this.api.get<{ id: string }>(
      `${UPLOAD}/captions?part=snippet&uploadType=multipart`,
      "captions.insert",
      { method: "POST", signal, headers: { "content-type": `multipart/related; boundary=${boundary}` }, body },
      spend,
    );
    return done.id;
  }
}
