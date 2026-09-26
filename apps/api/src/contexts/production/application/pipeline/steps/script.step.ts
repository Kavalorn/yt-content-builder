import { mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { exists, readText, writeFile } from "../../../../../platform/files";
import { VideoNaming } from "../../../domain/naming";
import { ScriptSources } from "../../../domain/parse/sources";
import { Timeline } from "../../../domain/parse/timings";
import { References, type Reference, type RefReading } from "../../../domain/refs";
import { JobNamingService } from "../../job-naming.service";
import type { ScriptBrief } from "../../prompts/script";
import { ScriptMeter, type PlanCheck } from "../../script/script-meter";
import { ScriptWriter } from "../../script/script-writer";
import { SourceDownloader } from "../../script/source-downloader";
import { PipelineStep, type StepContext } from "../pipeline-step";

/** Блок довший за це чанкер поділить, і акти вже не збігатимуться з блоками. */
const BLOCK_SPLIT_AT = 3150;
const STRAY_RULE = /^[ \t]*-{2,}[ \t]*$/gm;

/**
 * Крок 1: текст для озвучки — один виклик моделі. Довжину міряє той самий
 * чанкер, що різатиме текст на озвучку; промах не переписується сам — рішення
 * за людиною. У ручному режимі текст приходить готовим і лише міряється.
 */
@Injectable()
export class ScriptStep extends PipelineStep {
  readonly key = "script" as const;

  constructor(
    private readonly naming: JobNamingService,
    private readonly meter: ScriptMeter,
    private readonly writer: ScriptWriter,
    private readonly downloader: SourceDownloader,
  ) {
    super();
  }

  override async isDone(ctx: StepContext): Promise<boolean> {
    const p = ctx.state.scriptPath;
    return Boolean(p && (await exists(p)));
  }

  async run(ctx: StepContext): Promise<void> {
    const manual = ctx.job.script_mode === "manual";
    const videoNo = ctx.state.videoNo ?? (await this.naming.nextVideoNo());
    ctx.patch({ videoNo });

    // Ім'я рахується з назви; його могли завести й раніше — коли мініатюру принесли до прогону.
    if (!ctx.job.slug) {
      const slug = this.naming.ensureSlug(ctx.job, VideoNaming.dirName(videoNo));
      ctx.log(`slug: ${slug}, композиція: ${ctx.job.composition_id}`);
    }

    const refs = References.fromJson(ctx.job.refs_json);
    const brief: ScriptBrief = {
      title: ctx.job.title,
      description: ctx.job.description,
      targetSec: ctx.job.target_sec,
      videoDir: VideoNaming.dirName(videoNo),
      assetsDir: VideoNaming.assetsDir(ctx.app, videoNo),
      refs,
    };
    const scriptPath = path.join(brief.assetsDir, "script-en.md");
    const project = VideoNaming.dirName(videoNo);
    await mkdir(brief.assetsDir, { recursive: true });
    ctx.log(`відео ${project}, ціль ${ctx.job.target_sec} с`);

    const reading = manual ? await this.layManual(ctx, scriptPath) : await this.writeWithModel(ctx, brief, refs);
    if (!(await exists(scriptPath))) {
      throw new Error(manual ? `не вийшло покласти ${scriptPath}` : `claude не створив ${scriptPath}`);
    }

    const sources = await ScriptStep.cutSources(ctx, scriptPath);
    ctx.progress({ done: 1, total: 2, message: "міряю довжину" });
    const check = await this.meter.plan(project, scriptPath, ctx.signal);
    ScriptStep.logDeviation(ctx, check);

    const blocks = await this.meter.blocks(scriptPath);
    ScriptStep.warnAboutBlocks(ctx, blocks);

    ctx.patch({ scriptPath, scriptChars: check.chars, scriptBlocks: blocks.length, estimatedSec: check.estimatedSec });
    const outcome = References.outcome(refs, reading);
    ctx.setArtifacts({
      scriptPath,
      manual,
      // Не те саме, що `refs`: ці бот дописав у кінець тексту, і в описі стануть саме вони.
      sources,
      refs: manual ? [] : refs,
      refsRead: manual ? [] : outcome.read,
      // Відкрите, але не прочитане: 404, пейвол, оболонка JavaScript — з причиною.
      refsFailed: manual ? [] : outcome.failed,
      chars: check.chars,
      blocks: blocks.length,
      chunks: check.chunks,
      estimatedSec: Math.round(check.estimatedSec),
      targetSec: ctx.job.target_sec,
      blockChars: blocks.map((x) => x.length),
    });
    ctx.progress({ done: 2, total: 2, message: "готово" });
  }

  private async writeWithModel(ctx: StepContext, brief: ScriptBrief, refs: Reference[]): Promise<RefReading> {
    if (refs.length > 0) {
      ctx.log(`джерел: ${refs.length}`);
      brief.sources = await this.downloader.download(ctx, refs, path.join(brief.assetsDir, "sources"));
    }
    return this.writer.write(ctx, brief);
  }

  /** Файл на диску головніший за копію з форми: між прогонами його правлять руками. */
  private async layManual(ctx: StepContext, scriptPath: string): Promise<RefReading> {
    ctx.progress({ done: 0, total: 2, message: "кладу текст" });
    const text = ctx.job.script_text.trim();
    const onDisk = (await exists(scriptPath)) ? (await readText(scriptPath)).trim() : "";
    if (onDisk) {
      if (text && onDisk !== text) ctx.log("на диску інший текст — беру його, а не вставлений у формі", "warn");
      else ctx.log("текст уже на диску");
    } else {
      if (!text) throw new Error(`ручний режим, але тексту немає — вставте його у формі або покладіть ${scriptPath}`);
      await writeFile(scriptPath, `${text}\n`);
      ctx.log(`текст із форми: ${text.length} символів → ${scriptPath}`);
    }
    return { opened: [], read: [], failed: new Map() };
  }

  /**
   * Хвіст `SOURCES_JSON` — геть із файлу ДО заміру: інакше адреси стали б і
   * зайвими секундами в оцінці, і прочитаним уголос текстом. Джерела
   * переїжджають у стан — звідти в опис під таймкодами.
   */
  private static async cutSources(ctx: StepContext, scriptPath: string) {
    const tail = ScriptSources.split(await readText(scriptPath));
    if (!tail.found) return tail.sources;

    await writeFile(scriptPath, `${tail.script}\n`);
    ctx.patch({ scriptSources: tail.sources.length ? tail.sources : undefined });
    if (tail.sources.length) ctx.log(`джерел зі сценарію: ${tail.sources.length} — підуть в опис, не в озвучку`);
    else ctx.log(`хвіст ${ScriptSources.MARK} зрізано, але джерела з нього не прочитались: ${tail.broken}`, "warn");
    return tail.sources;
  }

  private static logDeviation(ctx: StepContext, check: PlanCheck): void {
    const deviation = Math.abs(check.estimatedSec - ctx.job.target_sec) / ctx.job.target_sec;
    ctx.log(
      `сценарій: ${check.chars} символів, ${check.chunks} чанків, ` +
        `~${Math.round(check.estimatedSec)} с (ціль ${ctx.job.target_sec} с, ` +
        `розбіжність ${(deviation * 100).toFixed(1)}%)`,
    );
  }

  /** Лінія з рисок більше не ділить сценарій і тихо поїде в озвучку — про це треба сказати вголос. */
  private static warnAboutBlocks(ctx: StepContext, blocks: string[]): void {
    const strays = blocks.reduce((count, block) => count + (block.match(STRAY_RULE)?.length ?? 0), 0);
    if (strays > 0) {
      ctx.log(
        `${strays} рядк(ів) із самих рисок лишились у тексті — вони більше не ділять сценарій, ` +
          `а поїдуть в озвучку як є. Межа блоку — рядок ${Timeline.BLOCK_MARK}`,
        "warn",
      );
    }
    const oversized = blocks.filter((x) => x.length > BLOCK_SPLIT_AT).length;
    if (oversized > 0) {
      ctx.log(
        `${oversized} блок(ів) довші за ${BLOCK_SPLIT_AT} символів — чанкер поділить їх, ` +
          `і акти вже не збігатимуться з блоками сценарію`,
        "warn",
      );
    }
  }
}
