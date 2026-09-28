import { readdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { config } from "../../../../../platform/config";
import { toJpeg } from "../../../../../platform/ffmpeg";
import { exists } from "../../../../../platform/files";
import { ThumbGenerator, ThumbGeometry } from "../../../../media/public-api";
import { ThumbAutopilot } from "../../thumb/thumb-autopilot";
import { ThumbFiles, type ThumbPaths } from "../../thumb/thumb-files";
import { ThumbRecipe } from "../../thumb/thumb-recipe";
import { NeedsInput, PipelineStep, type StepContext } from "../pipeline-step";

/** Імена, під якими картинку кладуть у теку руками, повз панель. */
const HAND_PLACED = /^(upload|manual)\.(png|jpe?g|webp)$/i;
const MAX_BATCH = 24;

/**
 * Крок 7: мініатюра. З шаблоном задачі кадри малює модель OpenRouter за його
 * рецептом (`ThumbRecipe`). Без шаблону — як раніше: серію малює Krea 2 Turbo
 * за промптом людини, літери вона вміє, але не щоразу, тож людина обирає з
 * серії; без промпта крок чекає. `manual` — лише файл, `авто` без шаблону —
 * промпт і приймання бере на себе Клод.
 */
@Injectable()
export class ThumbStep extends PipelineStep {
  readonly key = "thumb" as const;

  constructor(
    private readonly files: ThumbFiles,
    private readonly generator: ThumbGenerator,
    private readonly autopilot: ThumbAutopilot,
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
    // Шаблон задачі — кадри малює модель OpenRouter за його рецептом.
    const template = this.recipe.resolve(ctx);
    if (template) return this.recipe.run(ctx, paths, template);
    if (ctx.mode === "auto") return this.autopilot.run(ctx, paths);
    return this.series(ctx, paths);
  }

  /** Серія доростає: кадри минулих прогонів лишаються на вибір, зерна випадкові. */
  private async series(ctx: StepContext, paths: ThumbPaths): Promise<void> {
    const prompt = (ctx.state.thumbPrompt ?? "").trim();
    const known = ctx.state.thumbCandidates ?? [];
    if (!prompt) {
      ctx.setArtifacts({
        prompt: "",
        candidates: known,
        pick: ctx.state.thumbPick ?? 0,
        test: ctx.state.thumbTest ?? [],
        path: ctx.state.thumbPath ?? null,
        jpg: ctx.state.thumbJpg ?? null,
        dir: paths.outDir,
      });
      throw new NeedsInput("впишіть промпт мініатюри в панелі кроку — англійською");
    }

    const count = Math.min(Math.max(ctx.state.thumbCount ?? config.thumb.count, 1), MAX_BATCH);
    const { paths: fresh } = await this.generator.generate(ctx, {
      outDir: paths.outDir,
      prompt,
      seeds: ThumbGeometry.randomSeeds(count),
    });

    const candidates = [...known, ...fresh];
    const pick = Math.min(Math.max(ctx.state.thumbPick ?? 0, 0), candidates.length - 1);
    const { png, jpg } = await this.files.promote(paths.outDir, candidates[pick]!, ctx.signal);
    // Кадри тесту переживають догенерацію; обраний — це A.
    const test = (ctx.state.thumbTest ?? []).filter((file) => file !== candidates[pick]);

    ctx.patch({
      thumbCandidates: candidates,
      thumbPick: pick,
      thumbTest: test,
      thumbPath: png,
      thumbJpg: jpg,
      thumbCustom: false,
      // Одноразово: наступний запуск бере число з конфігу знову.
      thumbCount: undefined,
    });
    ctx.setArtifacts({ prompt, candidates, pick, test, path: png, jpg, dir: paths.outDir });
    ctx.log(`${fresh.length} кадрів дороблено, всього ${candidates.length}; обрано ${pick + 1}`);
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
