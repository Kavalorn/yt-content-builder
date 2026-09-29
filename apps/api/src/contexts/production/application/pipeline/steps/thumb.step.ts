import { readdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { toJpeg } from "../../../../../platform/ffmpeg";
import { exists } from "../../../../../platform/files";
import { ThumbFiles, type ThumbPaths } from "../../thumb/thumb-files";
import { ThumbRecipe } from "../../thumb/thumb-recipe";
import { NeedsInput, PipelineStep, type StepContext } from "../pipeline-step";

/** Імена, під якими картинку кладуть у теку руками, повз панель. */
const HAND_PLACED = /^(upload|manual)\.(png|jpe?g|webp)$/i;

/**
 * Крок 7: мініатюра. Кадри малює модель OpenRouter за шаблоном задачі — або
 * за шаблоном за замовчуванням, коли свого задача не має (`ThumbRecipe`).
 * `manual` — лише файл людини, без жодної моделі.
 */
@Injectable()
export class ThumbStep extends PipelineStep {
  readonly key = "thumb" as const;

  constructor(
    private readonly files: ThumbFiles,
    private readonly recipe: ThumbRecipe,
  ) {
    super();
  }

  override async isDone(ctx: StepContext): Promise<boolean> {
    const p = ctx.state.thumbPath;
    return Boolean(p && (await exists(p)));
  }

  async run(ctx: StepContext): Promise<void> {
    const slug = ctx.job.slug;
    if (!slug) throw new Error("немає slug — крок 1 не завершився");
    const paths = ThumbFiles.paths(ctx.app, slug);

    if (ctx.job.thumb_mode === "manual") return this.manual(ctx, paths);
    return this.recipe.run(ctx, paths, this.recipe.resolve(ctx));
  }

  /**
   * Ручна мініатюра — лише файл: диск головніший за стан. Немає файлу — пауза,
   * а не помилка: зламатись нічого не встигло, просто ще нема з чого.
   */
  private async manual(ctx: StepContext, paths: ThumbPaths): Promise<void> {
    ctx.progress({ done: 0, total: 1, message: "шукаю картинку" });
    let png = await ThumbStep.firstOnDisk([ctx.state.thumbPath, paths.png]);
    let jpg = png ? await ThumbStep.firstOnDisk([ctx.state.thumbJpg, paths.jpg]) : null;

    // Кинуте в теку руками ще не кадр мініатюри: розмір і пропорції довільні.
    if (!png) {
      const source = await ThumbStep.handPlaced(paths.outDir);
      if (source) {
        ctx.log(`беру покладене руками: ${path.basename(source)}`);
        ({ png, jpg } = await this.files.installCustom(paths.outDir, source, ctx.signal));
      }
    }

    const artifacts = (file: string | null, jpeg: string | null) => ({
      manual: true,
      custom: true,
      candidates: [],
      pick: 0,
      test: ctx.state.thumbTest ?? [],
      path: file,
      jpg: jpeg,
      dir: paths.outDir,
    });
    if (!png) {
      ctx.setArtifacts(artifacts(null, null));
      throw new NeedsInput(`ручний режим — вставте свою картинку в панелі кроку або покладіть її у ${paths.outDir}`);
    }
    if (!jpg) {
      await toJpeg(png, paths.jpg, 3, ctx.signal);
      jpg = paths.jpg;
    }

    ctx.patch({ thumbCandidates: [], thumbPick: 0, thumbPath: png, thumbJpg: jpg, thumbCustom: true });
    ctx.setArtifacts(artifacts(png, jpg));
    ctx.progress({ done: 1, total: 1, message: "готово" });
    ctx.log(`своя мініатюра: ${png}`);
  }

  private static async firstOnDisk(candidates: (string | undefined)[]): Promise<string | null> {
    for (const p of candidates) if (p && (await exists(p))) return p;
    return null;
  }

  private static async handPlaced(outDir: string): Promise<string | null> {
    try {
      const found = (await readdir(outDir)).find((n) => HAND_PLACED.test(n));
      return found ? path.join(outDir, found) : null;
    } catch {
      return null;
    }
  }
}
