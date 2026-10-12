import { randomUUID } from "node:crypto";
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { toJpeg, toThumbPng } from "../../../../platform/ffmpeg";
import { exists } from "../../../../platform/files";
import type { JobState } from "../../domain/job";

export type ThumbPaths = { outDir: string; png: string; jpg: string };
export type MainThumb = { png: string; jpg: string };

type ThumbState = Pick<JobState, "thumbCandidates" | "thumbPick" | "thumbTest" | "thumbPath" | "thumbCustom">;

/**
 * Файли мініатюри в `out/thumbs/<slug>/`. JPEG поруч із PNG — бо YouTube не
 * приймає важче за два мегабайти, а PNG 1280×720 із фотофоном туди не влазить.
 */
@Injectable()
export class ThumbFiles {
  static paths(app: { out: string }, slug: string): ThumbPaths {
    const outDir = path.join(app.out, "thumbs", slug);
    return { outDir, png: path.join(outDir, "thumb.png"), jpg: path.join(outDir, "thumb.jpg") };
  }

  /** Свої картинки для кадру — окремою текою: лише її крок дозволяє моделі поруч з еталонами. */
  static imagesDir(outDir: string): string {
    return path.join(outDir, "refs");
  }

  /** Обраний кадр серії стає мініатюрою. */
  async promote(outDir: string, candidate: string, signal?: AbortSignal): Promise<MainThumb> {
    const png = path.join(outDir, "thumb.png");
    const jpg = path.join(outDir, "thumb.jpg");
    await mkdir(outDir, { recursive: true });
    await copyFile(candidate, png);
    await toJpeg(png, jpg, 3, signal);
    return { png, jpg };
  }

  /** Своя картинка замість згенерованої — вписана в 1280×720. */
  async installCustom(outDir: string, source: string, signal?: AbortSignal): Promise<MainThumb> {
    await mkdir(outDir, { recursive: true });
    const png = path.join(outDir, "thumb.png");
    const jpg = path.join(outDir, "thumb.jpg");
    await toThumbPng(source, png, signal);
    await toJpeg(png, jpg, 3, signal);
    return { png, jpg };
  }

  /**
   * Своя картинка як варіант B чи C — підганяється так само: YouTube стискає
   * всі варіанти до 480p, щойно хоч один менший за 1280×720.
   */
  async installVariant(source: string, signal?: AbortSignal): Promise<string> {
    const { dir, name } = path.parse(source);
    const png = path.join(dir, `${name.replace(/-src$/, "")}.png`);
    await toThumbPng(source, png, signal);
    return png;
  }

  /**
   * Варіант тесту стає головною (A), колишня головна — на його місце. Своя
   * колишня головна спершу копіюється у файл варіанта: `thumb.png` зараз перепишуть.
   */
  async swapWithMain(outDir: string, state: ThumbState, target: string, signal?: AbortSignal): Promise<JobState> {
    const test = state.thumbTest ?? [];
    const at = test.indexOf(target);
    if (at < 0) throw new Error("цього варіанта в тесті немає");

    const series = state.thumbCandidates ?? [];
    let former: string | null = state.thumbCustom ? null : (series[state.thumbPick ?? 0] ?? null);
    if (!former && state.thumbPath && (await exists(state.thumbPath))) {
      former = path.join(outDir, `variant-${randomUUID().slice(0, 8)}.png`);
      await copyFile(state.thumbPath, former);
    }

    const frame = series.indexOf(target);
    const main =
      frame >= 0
        ? { ...(await this.promote(outDir, target, signal)), pick: frame, custom: false }
        : { ...(await this.installCustom(outDir, target, signal)), pick: state.thumbPick ?? 0, custom: true };

    return {
      thumbPick: main.pick,
      thumbPath: main.png,
      thumbJpg: main.jpg,
      thumbCustom: main.custom,
      thumbTest: former ? test.map((file, i) => (i === at ? former! : file)) : test.filter((_, i) => i !== at),
    };
  }
}
