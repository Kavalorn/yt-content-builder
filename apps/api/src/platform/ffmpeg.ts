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
 * Картинка → рівно `width`×`height`: зменшити, доки кадр не покриє рамку, і
 * зрізати зайве по центру. Для кадру, що модель віддала трохи не того
 * розміру, — пропорції там майже ті самі, тож зрізається кілька пікселів.
 * Формат — за розширенням `dest`.
 */
export async function fitCover(
  src: string,
  dest: string,
  width: number,
  height: number,
  signal?: AbortSignal,
): Promise<void> {
  const jpeg = /\.jpe?g$/i.test(dest);
  await runOrThrow(
    "ffmpeg",
    [
      "-y",
      "-v",
      "error",
      "-i",
      src,
      "-vf",
      `scale=${width}:${height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${width}:${height}`,
      "-frames:v",
      "1",
      ...(jpeg ? ["-q:v", "2"] : []),
      dest,
    ],
    { signal },
  );
}

/**
 * Картинка → JPEG не ширший за `maxSide` по довшій стороні, байтами.
 *
 * Для референсів, що їдуть до моделі в тілі запиту: PNG 2560×1440 важить
 * п'ять мегабайтів і ще третину зверху в base64, а моделі досить і меншого.
 */
export async function shrinkToJpeg(src: string, maxSide: number, signal?: AbortSignal): Promise<Buffer> {
  const out = path.join(os.tmpdir(), `ycb-ref-${randomUUID()}.jpg`);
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
        `scale='min(${maxSide},iw)':'min(${maxSide},ih)':force_original_aspect_ratio=decrease`,
        "-frames:v",
        "1",
        "-q:v",
        "3",
        out,
      ],
      { signal },
    );
    return await readFile(out);
  } finally {
    await rm(out, { force: true });
  }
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

/**
 * Звук → моно float32 заданої частоти: частини озвучки по частинах міряють і
 * склеюють відліками. Через файл — з тієї ж причини, що й `grayPixels`.
 */
export async function decodePcm(src: string, rate: number, signal?: AbortSignal): Promise<Float32Array> {
  const out = path.join(os.tmpdir(), `ycb-pcm-${randomUUID()}.f32`);
  try {
    await runOrThrow("ffmpeg", ["-y", "-v", "error", "-i", src, "-ac", "1", "-ar", String(rate), "-f", "f32le", out], {
      signal,
    });
    const bytes = await readFile(out);
    // Копія, а не вид на буфер: Float32Array хоче зсув, кратний чотирьом.
    return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  } finally {
    await rm(out, { force: true });
  }
}

/**
 * Тривалість звуку в секундах; `null` — ffprobe не впорався. Для MP3 з
 * пісочниці голосу: у WAV число лежить у заголовку, а MP3 без читання кадрів
 * своєї довжини не каже.
 */
export async function probeDuration(file: string): Promise<number | null> {
  try {
    const { stdout } = await runOrThrow(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file],
      { timeoutMs: 15_000 },
    );
    const sec = Number(stdout.trim());
    return Number.isFinite(sec) && sec > 0 ? sec : null;
  } catch {
    return null;
  }
}

/**
 * Загальна гучність файлу за EBU R128, LUFS; `null` — ffmpeg не виміряв (тиша
 * дає `-inf`). Число бере з підсумку фільтра `ebur128`, який той друкує в stderr.
 */
export async function measureLoudness(file: string, signal?: AbortSignal): Promise<number | null> {
  return (await measureLevels(file, signal))?.lufs ?? null;
}

/**
 * Загальна гучність (LUFS) і найвищий семпл (дБFS) за один прохід `ebur128`;
 * `null` — ffmpeg не виміряв.
 */
export async function measureLevels(file: string, signal?: AbortSignal): Promise<{ lufs: number; peak: number } | null> {
  try {
    const { stderr } = await runOrThrow(
      "ffmpeg",
      ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=framelog=quiet:peak=sample", "-f", "null", "-"],
      { signal, timeoutMs: 120_000 },
    );
    const summary = stderr.slice(stderr.lastIndexOf("Summary"));
    const lufs = /Integrated loudness:\s+I:\s+(-?\d+(?:\.\d+)?) LUFS/.exec(summary);
    const peak = /Peak:\s+(-?\d+(?:\.\d+)?|-inf) dBFS/.exec(summary);
    if (!lufs) return null;
    return { lufs: Number(lufs[1]), peak: peak && peak[1] !== "-inf" ? Number(peak[1]) : -120 };
  } catch {
    return null;
  }
}
