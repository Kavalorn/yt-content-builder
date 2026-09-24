import { randomUUID } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { runOrThrow } from "./process";

/** ffmpeg є в PATH (перевірено: 8.1.2). Обгортка потрібна лише кільком місцям. */

export async function toMp3(
  src: string,
  dest: string,
  bitrate = "192k",
  signal?: AbortSignal,
): Promise<void> {
  await runOrThrow(
    "ffmpeg",
    ["-y", "-i", src, "-c:a", "libmp3lame", "-b:a", bitrate, dest],
    { signal },
  );
}

/**
 * PNG → JPEG для мініатюри: YouTube не приймає файл важчий за два мегабайти,
 * а кадр 1280×720 із фотографічним фоном у PNG туди не влазить.
 */
export async function toJpeg(
  src: string,
  dest: string,
  quality = 3,
  signal?: AbortSignal,
): Promise<void> {
  await runOrThrow("ffmpeg", ["-y", "-i", src, "-q:v", String(quality), dest], { signal });
}

/**
 * Чужа картинка → кадр мініатюри 1280×720.
 *
 * Своє зображення приходить будь-якого розміру й пропорції, а YouTube хоче
 * рівно 16:9. Вписуємо зі збереженням пропорцій і доповнюємо полями кольору
 * фону каналу — краще смуга в тон, ніж розтягнуті обличчя.
 */
export async function toThumbPng(
  src: string,
  dest: string,
  signal?: AbortSignal,
): Promise<void> {
  await runOrThrow(
    "ffmpeg",
    [
      "-y",
      "-i",
      src,
      "-vf",
      "scale=1280:720:force_original_aspect_ratio=decrease," +
        "pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0x0E1115",
      "-frames:v",
      "1",
      dest,
    ],
    { signal },
  );
}

/**
 * Картинка → сірі пікселі заданого розміру, по байту на піксель.
 *
 * Потрібно для відбитка мініатюри: зменшена сіра копія тримається за
 * композицію кадру, а не за те, яким JPEG його стиснули. Зменшення — усередненням
 * (`area`): найближчий сусід на такому масштабі брав би випадкові пікселі.
 *
 * Через файл, а не через потік: обгортка процесу читає вивід рядками тексту,
 * а тут байти.
 */
export async function grayPixels(
  src: string,
  width: number,
  height: number,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  const out = path.join(os.tmpdir(), `ycb-gray-${randomUUID()}.raw`);
  try {
    await runOrThrow(
      "ffmpeg",
      [
        "-y",
        "-v",
        "error",
        "-i",
        src,
        "-vf",
        `scale=${width}:${height}:flags=area,format=gray`,
        "-frames:v",
        "1",
        "-f",
        "rawvideo",
        out,
      ],
      { signal },
    );
    return new Uint8Array(await readFile(out));
  } finally {
    await rm(out, { force: true });
  }
}
