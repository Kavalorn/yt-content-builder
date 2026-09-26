import { createHash } from "node:crypto";
import { mkdir, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { exists } from "../../../../platform/files";
import { runOrThrow } from "../../../../platform/process";

const CACHE_DIR = path.join(tmpdir(), "yt-content-builder", "previews");
/** Довільна ширина — це нескінченний кеш. */
const WIDTHS = [420, 840];

/**
 * Зменшені JPEG-копії кадрів для плиток інтерфейсу (~40 КБ замість 2 МБ PNG).
 * Кеш у тимчасовій теці ОС; ім'я несе час зміни оригіналу, тож перезнятий
 * кадр не прийде зі старого файлу.
 */
@Injectable()
export class PreviewCache {
  /** Один ffmpeg на файл, а не на запит: шістнадцять плиток приходять водночас. */
  private readonly inFlight = new Map<string, Promise<string>>();

  static width(raw: string | null): number | null {
    const w = Number(raw);
    return WIDTHS.includes(w) ? w : null;
  }

  /** `null` — не вийшло: чесніше віддати оригінал, ніж порожню плитку. */
  async preview(src: string, width: number): Promise<string | null> {
    try {
      const { mtimeMs } = await stat(src);
      const key = createHash("sha1")
        .update(`${path.resolve(src).toLowerCase()}|${Math.round(mtimeMs)}|${width}`)
        .digest("hex");
      const dest = path.join(CACHE_DIR, `${key}.jpg`);
      if (await exists(dest)) return dest;

      const running =
        this.inFlight.get(dest) ?? PreviewCache.shrink(src, dest, width).finally(() => this.inFlight.delete(dest));
      this.inFlight.set(dest, running);
      return await running;
    } catch {
      return null;
    }
  }

  private static async shrink(src: string, dest: string, width: number): Promise<string> {
    await mkdir(CACHE_DIR, { recursive: true });
    // `-2` — висота за пропорцією, кратна двом.
    await runOrThrow("ffmpeg", ["-y", "-i", src, "-vf", `scale=${width}:-2`, "-q:v", "4", dest]);
    return dest;
  }
}
