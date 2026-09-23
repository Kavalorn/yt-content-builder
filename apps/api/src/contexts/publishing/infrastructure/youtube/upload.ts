import { fileSize, readBytes, readChunk } from "../../../../platform/files";
import { API, CHUNK, CHUNK_ATTEMPTS, UPLOAD, YouTubeError } from "./youtube-api";
import { authFor } from "./auth";
import { account, fail, failure } from "./client";
import type { Spend } from "./client";

/**
 * Вивантаження відео та мініатюри.
 *
 * Resumable upload частинами по вісім мегабайтів: відео важить шістдесят, і
 * обірвана на сорок восьмому сесія має продовжитись, а не початись наново.
 * Це єдина незворотна дія в усьому застосунку — після неї відео вже бачили.
 */

// ── вивантаження ────────────────────────────────────────────────────────────

export type VideoMeta = {
  title: string;
  description: string;
  tags: string[];
  categoryId: string;
  privacyStatus: "private" | "unlisted" | "public";
  /** ISO-час відкладеної публікації. Разом із ним приватність мусить бути `private`. */
  publishAt?: string | null;
  madeForKids: boolean;
  language?: string | null;
};

export type UploadedVideo = {
  id: string;
  url: string;
  privacyStatus: string;
  publishAt: string | null;
  uploadStatus: string | null;
};

export const videoUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const videoStudioUrl = (id: string) => `https://studio.youtube.com/video/${id}/edit`;

function snippetOf(meta: VideoMeta) {
  return {
    snippet: {
      title: meta.title,
      description: meta.description,
      tags: meta.tags,
      categoryId: meta.categoryId,
      ...(meta.language
        ? { defaultLanguage: meta.language, defaultAudioLanguage: meta.language }
        : {}),
    },
    status: {
      // Відкладена публікація існує лише для прихованого відео: YouTube
      // відхиляє publishAt на всьому, що вже видно.
      privacyStatus: meta.publishAt ? "private" : meta.privacyStatus,
      ...(meta.publishAt ? { publishAt: meta.publishAt } : {}),
      // Поле обов'язкове для вивантаження через API: без явної відповіді
      // YouTube позначає відео як таке, що потребує уточнення, і ховає його.
      selfDeclaredMadeForKids: meta.madeForKids,
      embeddable: true,
    },
  };
}

/**
 * Відкриває сесію докачки й повертає адресу, у яку ллються частини.
 *
 * Тут же списуються всі 1600 одиниць — і саме тут, а не після останньої
 * частини: для Google `videos.insert` стався в цю мить, і обірване на
 * половині вивантаження квоти вже не поверне.
 */
async function openSession(
  meta: VideoMeta,
  size: number,
  signal?: AbortSignal,
  given: Spend = {},
): Promise<string> {
  const auth = await authFor(given.channel);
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
    body: JSON.stringify(snippetOf(meta)),
  });

  if (!res.ok) {
    const error = await failure(res, `не вдалось відкрити вивантаження (${res.status})`);
    account("videos.insert", spend, error);
    throw error;
  }

  account("videos.insert", spend);

  const location = res.headers.get("location");
  if (!location) throw new YouTubeError("Google не повернув адреси вивантаження");
  return location;
}

/** Скільки байтів сервер уже прийняв. `null` — сесія вже завершена. */
async function committed(
  session: string,
  size: number,
  signal?: AbortSignal,
): Promise<number | null> {
  const res = await fetch(session, {
    method: "PUT",
    signal,
    headers: { "content-range": `bytes */${size}` },
  });

  if (res.status === 200 || res.status === 201) return null;
  if (res.status !== 308) await fail(res, `сесія вивантаження відповіла ${res.status}`);

  const range = res.headers.get("range");
  if (!range) return 0;
  return Number(range.split("-")[1] ?? 0) + 1;
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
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

/**
 * Вивантаження файла частинами.
 *
 * Частинами — не заради прогресу, хоч він і потрібен: на шістдесяти мегабайтах
 * один обірваний запит без докачки означав би почати спочатку. Тут же обрив
 * коштує рівно однієї частини, а скільки байтів дійшло насправді, питаємо в
 * сервера, а не рахуємо самі.
 */
export async function uploadVideo(input: {
  file: string;
  meta: VideoMeta;
  /**
   * На який канал. Обов'язково: вантажити «кудись» тут нема куди — відео
   * лягає рівно на той канал, чиїм ключем відкрито сесію.
   */
  channel: string;
  /** Чия це витрата квоти — щоб у книзі витрат стояла задача, а не просто ціна. */
  jobId?: string | null;
  onProgress?: (sent: number, total: number) => void;
  onLog?: (message: string) => void;
  signal?: AbortSignal;
}): Promise<UploadedVideo> {
  const size = fileSize(input.file);
  if (!size) throw new YouTubeError(`файл порожній або відсутній: ${input.file}`);

  const session = await openSession(input.meta, size, input.signal, {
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
      // Шматок читається в пам'ять цілком: `fetch` у Node не приймає лінивий
      // зріз файлу тілом запиту, а CHUNK — вісім мегабайтів.
      body: await readChunk(input.file, offset, end),
    }).catch((err: unknown) => {
      if (input.signal?.aborted) throw err;
      return null;
    });

    if (res && (res.status === 200 || res.status === 201)) {
      const done = (await res.json()) as {
        id: string;
        status?: { privacyStatus?: string; publishAt?: string; uploadStatus?: string };
      };
      input.onProgress?.(size, size);
      return {
        id: done.id,
        url: videoUrl(done.id),
        privacyStatus: done.status?.privacyStatus ?? input.meta.privacyStatus,
        publishAt: done.status?.publishAt ?? null,
        uploadStatus: done.status?.uploadStatus ?? null,
      };
    }

    if (res && res.status === 308) {
      const range = res.headers.get("range");
      offset = range ? Number(range.split("-")[1] ?? 0) + 1 : end;
      attempts = 0;
      input.onProgress?.(offset, size);
      continue;
    }

    // 4xx, окрім 408 і 429, — це не «спробуй ще раз», а відмова по суті:
    // заборонений скоуп, вичерпана квота, відхилені метадані.
    if (res && res.status < 500 && res.status !== 408 && res.status !== 429) {
      await fail(res, `вивантаження відхилено (${res.status})`);
    }

    if (++attempts >= CHUNK_ATTEMPTS) {
      throw new YouTubeError(
        `частина з ${Math.round(offset / 1e6)} МБ не пішла після ${CHUNK_ATTEMPTS} спроб`,
        res?.status ?? 0,
      );
    }

    const pause = 1000 * 2 ** (attempts - 1);
    input.onLog?.(`обрив на ${Math.round(offset / 1e6)} МБ — повтор через ${pause / 1000} с`);
    await wait(pause, input.signal);

    const received = await committed(session, size, input.signal);
    if (received === null) {
      // Сервер уже все прийняв, а відповідь до нас не доїхала. Мовчки вважати
      // це успіхом не можна: id відео ми не дізнались, і повторне вивантаження
      // зробило б на каналі дубль.
      input.onProgress?.(size, size);
      throw new YouTubeError(
        "вивантаження завершилось, але відповідь загубилась — перевірте канал перед повтором",
      );
    }
    offset = received;
    input.onProgress?.(offset, size);
  }

  throw new YouTubeError("вивантаження закінчилось без відповіді про створене відео");
}

/**
 * Мініатюра йде окремим запитом і вже після відео: до появи id прив'язувати її
 * нема до чого. Обмеження YouTube — два мегабайти, тому вантажимо jpeg.
 *
 * Канал — той самий, що й у відео: мініатюру ставить лише власник.
 */
export async function setThumbnail(
  videoId: string,
  file: string,
  given: Spend & { channel: string },
  signal?: AbortSignal,
): Promise<void> {
  const auth = await authFor(given.channel);
  const spend: Spend = { ...given, project: auth.project };
  const type = file.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";

  const res = await fetch(`${UPLOAD}/thumbnails/set?videoId=${videoId}&uploadType=media`, {
    method: "POST",
    signal,
    headers: { authorization: `Bearer ${auth.token}`, "content-type": type },
    body: await readBytes(file),
  });

  if (!res.ok) {
    const error = await failure(res, `мініатюру не прийнято (${res.status})`);
    account("thumbnails.set", spend, error);
    throw error;
  }

  account("thumbnails.set", spend);
}
