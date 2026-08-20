import { runOrThrow } from "./proc";

/** ffmpeg є в PATH (перевірено: 8.1.2). Обгортка потрібна лише двом місцям. */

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

