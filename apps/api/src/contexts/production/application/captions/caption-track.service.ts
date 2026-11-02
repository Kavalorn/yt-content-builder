import path from "node:path";
import { Injectable } from "@nestjs/common";
import type { YouTubeChannel } from "@ycb/contracts";
import { exists, readText, writeFile } from "../../../../platform/files";
import { CaptionsApi, ChannelCatalog } from "../../../publishing/public-api";
import { Captions, type CaptionsState } from "../../domain/captions";
import type { JobState } from "../../domain/job";
import { ToonFormat } from "../../domain/parse/toon";

/**
 * Субтитри відео: `.srt` поруч зі сценарієм і доріжка на YouTube.
 *
 * Обидва кроки — окремий ризик, як і мініатюра: невдача не перекреслює
 * вивантаження, тож вона повертається словами в стані, а не винятком.
 */
@Injectable()
export class CaptionTrackService {
  constructor(
    private readonly captions: CaptionsApi,
    private readonly channels: ChannelCatalog,
  ) {}

  /** Мова начитки — мова каналу, та сама, що в `defaultAudioLanguage` відео. */
  language(channelId: string | null | undefined): string {
    return this.channels.setup(channelId).settings.language || "en";
  }

  /** Файл складається наново щоразу: сценарій могли правити й переозвучити. */
  async prepare(state: JobState, language: string): Promise<CaptionsState> {
    const none = { file: null, language, cues: 0, at: null };
    if (!state.scriptPath || !(await exists(state.scriptPath))) return { ...none, problem: "немає сценарію" };
    if (!state.toonPath || !(await exists(state.toonPath))) return { ...none, problem: "немає таймінгів озвучки" };

    const script = await readText(state.scriptPath);
    if (Captions.legacy(script)) {
      return { ...none, problem: "сценарій без пар {як пишеться|як читається}: числа й абревіатури в ньому лише для голосу" };
    }
    try {
      const cues = Captions.build(script, ToonFormat.parse(await readText(state.toonPath)).words);
      if (cues.length === 0) return { ...none, problem: "у сценарії немає тексту" };
      const file = path.join(path.dirname(state.scriptPath), `captions-${language}.srt`);
      await writeFile(file, Captions.srt(cues));
      return { ...none, file, cues: cues.length, problem: null };
    } catch (error) {
      return { ...none, problem: CaptionTrackService.reason(error) };
    }
  }

  async upload(
    track: CaptionsState,
    videoId: string,
    channel: YouTubeChannel,
    spend: { jobId: string; note: string },
    signal?: AbortSignal,
  ): Promise<CaptionsState> {
    if (!track.file) return track;
    if (!channel.canCaption) {
      return { ...track, problem: "у згоді каналу немає права на субтитри — перепідключіть канал", consent: true };
    }
    try {
      const srt = await readText(track.file);
      await this.captions.insert(videoId, { language: track.language, srt }, { ...spend, channel: channel.id }, signal);
      return { ...track, at: Date.now(), problem: null, consent: undefined };
    } catch (error) {
      if (signal?.aborted) throw error;
      return { ...track, problem: `YouTube не прийняв субтитри: ${CaptionTrackService.reason(error)}` };
    }
  }

  private static reason(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
