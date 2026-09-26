import { randomUUID } from "node:crypto";
import { copyFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Injectable, Logger } from "@nestjs/common";
import { grayPixels, toJpeg } from "../../../../platform/ffmpeg";
import { writeFile } from "../../../../platform/files";
import { AbTestRules, type Seen } from "../../domain/ab-test";
import type { AbTestRow } from "../../infrastructure/persistence/ab-test.repository";
import { YouTubeVideosApi } from "../../infrastructure/youtube/youtube-videos.api";
import { YouTubeError } from "../../infrastructure/youtube/youtube.error";

/**
 * Мініатюри тесту: копії варіантів для Studio, їхні відбитки й те, що зараз
 * на відео. YouTube віддає мініатюру своїм JPEG — рівняти можна лише відбитки.
 */
@Injectable()
export class AbTestLooks {
  private readonly logger = new Logger("AbTest");

  constructor(private readonly videos: YouTubeVideosApi) {}

  /** Не знявся — `null`: варіант просто не впізнаватиметься. */
  async printOf(file: string, signal?: AbortSignal): Promise<string | null> {
    try {
      return AbTestRules.printOf(await grayPixels(file, AbTestRules.PRINT_WIDTH, AbTestRules.PRINT_HEIGHT, signal));
    } catch (error) {
      this.logger.warn(`відбиток ${file} не знявся: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    }
  }

  /**
   * Копія, а не посилання: крок мініатюри можна пройти ще раз. JPEG, бо PNG
   * 1280×720 не влазить у два мегабайти YouTube; відео в імені — бо повтор
   * публікації збирає другий набір у ту саму теку.
   */
  async snapshot(source: string, videoId: string, letter: string, signal?: AbortSignal): Promise<string> {
    const dest = path.join(path.dirname(source), `ab-${videoId}-${letter.toLowerCase()}.jpg`);
    if (/\.jpe?g$/i.test(source)) await copyFile(source, dest);
    else await toJpeg(source, dest, 3, signal);
    return dest;
  }

  /** Котра назва й котра мініатюра з набору зараз на відео. */
  async observe(row: AbTestRow, signal?: AbortSignal): Promise<Seen> {
    const look = (await this.videos.looks([row.videoId], row.channelId, signal)).get(row.videoId);
    if (!look) throw new YouTubeError("відео на каналі немає — його прибрали?", 404);

    const title = AbTestRules.whichTitle(look.title, row.titles);
    if (row.thumbs.length < 2) return { thumb: null, title };

    const file = path.join(os.tmpdir(), `ycb-look-${randomUUID()}.jpg`);
    try {
      await writeFile(file, await this.videos.lookBytes(look.thumbUrl, signal));
      const live = AbTestRules.printOf(await grayPixels(file, AbTestRules.PRINT_WIDTH, AbTestRules.PRINT_HEIGHT, signal));
      return { thumb: AbTestRules.whichThumb(live, row.thumbs.map((t) => t.print)), title };
    } finally {
      await rm(file, { force: true });
    }
  }
}
