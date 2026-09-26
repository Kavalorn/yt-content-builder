import { Injectable } from "@nestjs/common";
import { fileSize, readBytes, readChunk } from "../../../../platform/files";
import { ChannelAuth } from "../google-auth/channel-auth";
import { YouTubeApiClient } from "./youtube-api.client";
import { UPLOAD } from "./youtube.endpoints";
import { YouTubeError } from "./youtube.error";
import { YouTubeUrls } from "./youtube-urls";
import type { Spend, UploadedVideo, VideoMeta } from "./youtube.types";

/** Кратна 256 КіБ — вимога протоколу; обрив коштує рівно однієї частини. */
const CHUNK = 8 * 1024 * 1024;
const CHUNK_ATTEMPTS = 5;

export type UploadInput = {
  file: string;
  meta: VideoMeta;
  /** Відео лягає рівно на той канал, чиїм ключем відкрито сесію. */
  channel: string;
  jobId?: string | null;
  onProgress?: (sent: number, total: number) => void;
  onLog?: (message: string) => void;
  signal?: AbortSignal;
};

/**
 * Вивантаження відео та мініатюри — resumable upload частинами. Єдина
 * незворотна дія в застосунку: після неї відео вже бачили.
 */
@Injectable()
export class VideoUploadApi {
  constructor(
    private readonly auth: ChannelAuth,
    private readonly api: YouTubeApiClient,
  ) {}

  async upload(input: UploadInput): Promise<UploadedVideo> {
    const size = fileSize(input.file);
    if (!size) throw new YouTubeError(`файл порожній або відсутній: ${input.file}`);

    const session = await this.openSession(input.meta, size, input.signal, {
      jobId: input.jobId,
      note: input.meta.title,
      channel: input.channel,
    });
    input.onLog?.("сесію вивантаження відкрито");

    let offset = 0;
    let attempts = 0;
    while (offset < size) {
      input.signal?.throwIfAborted();
      const end = Math.min(offset + CHUNK, size);
      const res = await fetch(session, {
        method: "PUT",
        signal: input.signal,
        headers: { "content-range": `bytes ${offset}-${end - 1}/${size}` },
        // `fetch` у Node не приймає лінивий зріз файлу тілом запиту.
        body: await readChunk(input.file, offset, end),
      }).catch((err: unknown) => {
        if (input.signal?.aborted) throw err;
        return null;
      });

      if (res && (res.status === 200 || res.status === 201)) {
        input.onProgress?.(size, size);
        return VideoUploadApi.uploaded(await res.json(), input.meta);
      }

      if (res && res.status === 308) {
        offset = VideoUploadApi.rangeEnd(res) ?? end;
        attempts = 0;
        input.onProgress?.(offset, size);
        continue;
      }

      // 4xx, окрім 408 і 429, — відмова по суті, а не «спробуй ще раз».
      if (res && res.status < 500 && res.status !== 408 && res.status !== 429) {
        throw await YouTubeError.fromResponse(res, `вивантаження відхилено (${res.status})`);
      }

      if (++attempts >= CHUNK_ATTEMPTS) {
        throw new YouTubeError(
          `частина з ${Math.round(offset / 1e6)} МБ не пішла після ${CHUNK_ATTEMPTS} спроб`,
          res?.status ?? 0,
        );
      }

      const pause = 1000 * 2 ** (attempts - 1);
      input.onLog?.(`обрив на ${Math.round(offset / 1e6)} МБ — повтор через ${pause / 1000} с`);
      await VideoUploadApi.wait(pause, input.signal);

      const received = await this.committed(session, size, input.signal);
      if (received === null) {
        // Id відео ми не дізнались: повтор зробив би на каналі дубль.
        input.onProgress?.(size, size);
        throw new YouTubeError("вивантаження завершилось, але відповідь загубилась — перевірте канал перед повтором");
      }
      offset = received;
      input.onProgress?.(offset, size);
    }

    throw new YouTubeError("вивантаження закінчилось без відповіді про створене відео");
  }

  /** Лише власник і лише після відео; обмеження YouTube — два мегабайти. */
  async setThumbnail(videoId: string, file: string, given: Spend & { channel: string }, signal?: AbortSignal): Promise<void> {
    const auth = await this.auth.authFor(given.channel);
    const spend: Spend = { ...given, project: auth.project };
    const type = file.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";

    const res = await fetch(`${UPLOAD}/thumbnails/set?videoId=${videoId}&uploadType=media`, {
      method: "POST",
      signal,
      headers: { authorization: `Bearer ${auth.token}`, "content-type": type },
      body: await readBytes(file),
    });
    if (!res.ok) {
      const error = await YouTubeError.fromResponse(res, `мініатюру не прийнято (${res.status})`);
      this.api.account("thumbnails.set", spend, error);
      throw error;
    }
    this.api.account("thumbnails.set", spend);
  }

  /** Усі 1600 одиниць списуються тут: для Google `videos.insert` стався в цю мить. */
  private async openSession(meta: VideoMeta, size: number, signal: AbortSignal | undefined, given: Spend): Promise<string> {
    const auth = await this.auth.authFor(given.channel);
    const spend: Spend = { ...given, project: auth.project };
    const res = await fetch(`${UPLOAD}/videos?uploadType=resumable&part=snippet,status`, {
      method: "POST",
      signal,
      headers: {
        authorization: `Bearer ${auth.token}`,
        "content-type": "application/json",
        "x-upload-content-length": String(size),
        "x-upload-content-type": "video/mp4",
      },
      body: JSON.stringify(VideoUploadApi.resource(meta)),
    });

    if (!res.ok) {
      const error = await YouTubeError.fromResponse(res, `не вдалось відкрити вивантаження (${res.status})`);
      this.api.account("videos.insert", spend, error);
      throw error;
    }
    this.api.account("videos.insert", spend);

    const location = res.headers.get("location");
    if (!location) throw new YouTubeError("Google не повернув адреси вивантаження");
    return location;
  }

  /** Скільки байтів сервер уже прийняв. `null` — сесія вже завершена. */
  private async committed(session: string, size: number, signal?: AbortSignal): Promise<number | null> {
    const res = await fetch(session, { method: "PUT", signal, headers: { "content-range": `bytes */${size}` } });
    if (res.status === 200 || res.status === 201) return null;
    if (res.status !== 308) throw await YouTubeError.fromResponse(res, `сесія вивантаження відповіла ${res.status}`);
    return VideoUploadApi.rangeEnd(res) ?? 0;
  }

  private static resource(meta: VideoMeta) {
    return {
      snippet: {
        title: meta.title,
        description: meta.description,
        tags: meta.tags,
        categoryId: meta.categoryId,
        ...(meta.language ? { defaultLanguage: meta.language, defaultAudioLanguage: meta.language } : {}),
      },
      status: {
        // Відкладена публікація існує лише для прихованого відео.
        privacyStatus: meta.publishAt ? "private" : meta.privacyStatus,
        ...(meta.publishAt ? { publishAt: meta.publishAt } : {}),
        // Без явної відповіді YouTube ховає відео до уточнення.
        selfDeclaredMadeForKids: meta.madeForKids,
        embeddable: true,
      },
    };
  }

  private static uploaded(raw: unknown, meta: VideoMeta): UploadedVideo {
    const done = raw as { id: string; status?: { privacyStatus?: string; publishAt?: string; uploadStatus?: string } };
    return {
      id: done.id,
      url: YouTubeUrls.video(done.id),
      privacyStatus: done.status?.privacyStatus ?? meta.privacyStatus,
      publishAt: done.status?.publishAt ?? null,
      uploadStatus: done.status?.uploadStatus ?? null,
    };
  }

  private static rangeEnd(res: Response): number | null {
    const range = res.headers.get("range");
    return range ? Number(range.split("-")[1] ?? 0) + 1 : null;
  }

  private static wait(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      signal?.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new Error("скасовано"));
        },
        { once: true },
      );
    });
  }
}
