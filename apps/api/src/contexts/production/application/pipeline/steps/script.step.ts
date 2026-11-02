import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { exists, readText, writeFile } from "../../../../../platform/files";
import { SettingsService } from "../../../../settings/public-api";
import { VideoNaming } from "../../../domain/naming";
import { ScriptSources } from "../../../domain/parse/sources";
import { Timeline } from "../../../domain/parse/timings";
import { References, type Reference } from "../../../domain/refs";
import { ScriptBlocks } from "../../../domain/script-blocks";
import { ScriptFiles } from "../../../domain/script-files";
import { JobNamingService } from "../../job-naming.service";
import { ScriptPrompt, type Material, type ResearchFile, type ScriptBrief } from "../../prompts/script";
import { ScriptMeter, type PlanCheck } from "../../script/script-meter";
import { ScriptWriter, type ScriptReading } from "../../script/script-writer";
import { SourceDownloader } from "../../script/source-downloader";
import { PipelineStep, type StepContext } from "../pipeline-step";

/** Блок довший за це чанкер поділить, і акти вже не збігатимуться з блоками. */
const BLOCK_SPLIT_AT = 3150;
const STRAY_RULE = /^[ \t]*-{2,}[ \t]*$/gm;

/**
 * Крок 1: текст для озвучки — один виклик моделі, і ще один тією ж сесією, коли в
 * тексті лишились речення коротші за шість слів. Довжину міряє той самий
 * чанкер, що різатиме текст на озвучку; промах не переписується сам — рішення
 * за людиною. У ручному режимі текст приходить готовим і лише міряється.
 *
 * Тим самим викликом модель пише й опис сцен — що показувати в кожному блоці й
 * на яких фактах. У ручному режимі його немає: тоді опис з самого тексту пише
 * крок «Сценарій сцен» після озвучки.
 */
@Injectable()
export class ScriptStep extends PipelineStep {
  readonly key = "script" as const;

  constructor(
    private readonly naming: JobNamingService,
    private readonly meter: ScriptMeter,
    private readonly writer: ScriptWriter,
    private readonly downloader: SourceDownloader,
    private readonly settings: SettingsService,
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
    const assetsDir = VideoNaming.assetsDir(ctx.app, videoNo);
    const brief: ScriptBrief = {
      title: ctx.job.title,
      description: ctx.job.description,
      targetSec: ctx.job.target_sec,
      videoDir: VideoNaming.dirName(videoNo),
      assetsDir,
      refs,
      sceneNotesPath: path.join(assetsDir, ScriptFiles.SCENE_NOTES),
      // Читається щоразу: перемкнули — і «Переписати» вже йде по-новому.
      findSources: this.settings.flag("scriptFindSources", true),
    };
    const scriptPath = path.join(brief.assetsDir, "script-en.md");
    const project = VideoNaming.dirName(videoNo);
    await mkdir(brief.assetsDir, { recursive: true });
    ctx.log(`відео ${project}, ціль ${ctx.job.target_sec} с`);

    const { reading, material } = manual
      ? { reading: await this.layManual(ctx, scriptPath), material: null }
      : await this.writeWithModel(ctx, brief, refs);
    if (!(await exists(scriptPath))) {
      throw new Error(manual ? `не вийшло покласти ${scriptPath}` : `claude не створив ${scriptPath}`);
    }

    const sources = await ScriptStep.cutSources(ctx, scriptPath);
    // Текст людини не переписується: коротке речення там — її рішення.
    if (!manual) await this.writer.mergeShort(ctx, scriptPath);
    ctx.progress({ done: 1, total: 2, message: "міряю довжину" });
    const check = await this.meter.plan(project, scriptPath, ctx.signal);
    ScriptStep.logDeviation(ctx, check);

    const blocks = await this.meter.blocks(scriptPath);
    ScriptStep.warnAboutBlocks(ctx, blocks);
    const notes = await ScriptStep.sceneNotes(ctx, brief.sceneNotesPath, blocks.length, manual);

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
      // Сторінки, яких людина не давала, — модель знайшла їх сама.
      refsFound: reading.found,
      material: material ?? undefined,
      chars: check.chars,
      blocks: blocks.length,
      chunks: check.chunks,
      estimatedSec: Math.round(check.estimatedSec),
      targetSec: ctx.job.target_sec,
      blockChars: blocks.map(ScriptBlocks.chars),
      research: brief.research ? { name: brief.research.name, chars: brief.research.chars, read: reading.research } : undefined,
      sceneNotesPath: notes ? brief.sceneNotesPath : undefined,
      sceneNotesSections: notes?.sections,
    });
    ctx.progress({ done: 2, total: 2, message: "готово" });
  }

  private async writeWithModel(
    ctx: StepContext,
    brief: ScriptBrief,
    refs: Reference[],
  ): Promise<{ reading: ScriptReading; material: (Material & { find: boolean }) | null }> {
    brief.research = await ScriptStep.layResearch(ctx, brief.assetsDir);
    if (refs.length > 0) {
      ctx.log(`джерел: ${refs.length}`);
      brief.sources = await this.downloader.download(ctx, refs, path.join(brief.assetsDir, "sources"));
    }
    const material = ScriptPrompt.material(brief);
    const find = brief.findSources === true;
    if (material?.thin) {
      const retold = material.retold > 0 ? ` (і ${material.retold} у субтитрах чужого відео — це переказ)` : "";
      const what = `матеріалу ${material.chars} знаків${retold} на сценарій у ${material.needed}`;
      if (find) ctx.log(`${what} — модель добере першоджерела сама`);
      else ctx.log(`${what}, а добір джерел вимкнено — текст доведеться розтягувати`, "warn");
    }
    // Опис минулого прогону — геть: не напише модель новий — сцени не підуть за старим текстом.
    // Разом із позначкою «опис від кроку «Сценарій сцен»»: інакше той переписав би новий опис сценариста.
    await rm(brief.sceneNotesPath, { force: true });
    ctx.patch({ sceneNotesOwn: undefined, sceneNotesManual: undefined });
    return { reading: await this.writer.write(ctx, brief), material: material && { ...material, find } };
  }

  /** Звіт дослідження — на диск, щоразу з бази: модель читає його інструментом, як і джерела. */
  private static async layResearch(ctx: StepContext, dir: string): Promise<ResearchFile | null> {
    const text = ctx.job.research_doc_text?.trim();
    if (!text) return null;
    const name = ctx.job.research_doc_name?.trim() || "дослідження";
    const file = path.join(dir, ScriptFiles.RESEARCH);
    await writeFile(file, ScriptFiles.research(name, text));
    ctx.log(`дослідження «${name}»: ${text.length} знаків → ${file}`);
    return { file, chars: text.length, name };
  }

  /**
   * Опис сцен необов'язковий: немає файлу — його напише крок «Сценарій сцен».
   * Опис від того кроку (минулого прогону) чи вставлений людиною — не сценаристів, і тут не показується.
   */
  private static async sceneNotes(ctx: StepContext, file: string, blocks: number, manual: boolean) {
    if (ctx.state.sceneNotesOwn || ctx.state.sceneNotesManual || !(await exists(file))) {
      if (!manual) ctx.log("модель не написала опис сцен — його напише крок «Сценарій сцен» з самого тексту", "warn");
      return null;
    }
    const sections = ScriptFiles.sections(await readText(file));
    ctx.log(`опис сцен: ${sections} розділ(ів) → ${file}`);
    if (sections !== blocks) {
      ctx.log(`розділів в описі сцен ${sections}, а блоків ${blocks} — сцени зіставлять їх за початком блоку`, "warn");
    }
    return { sections };
  }

  /** Файл на диску головніший за копію з форми: між прогонами його правлять руками. */
  private async layManual(ctx: StepContext, scriptPath: string): Promise<ScriptReading> {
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
    return { opened: [], read: [], failed: new Map(), research: false, found: [] };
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
    const oversized = blocks.filter((x) => ScriptBlocks.chars(x) > BLOCK_SPLIT_AT).length;
    if (oversized > 0) {
      ctx.log(
        `${oversized} блок(ів) довші за ${BLOCK_SPLIT_AT} символів — чанкер поділить їх, ` +
          `і акти вже не збігатимуться з блоками сценарію`,
        "warn",
      );
    }
    const faults = blocks.flatMap(ScriptBlocks.pairFaults);
    if (faults.length > 0) {
      ctx.log(
        `пар {як пишеться|як читається}, що не склались: ${faults.length} — дужки чи риска поїдуть в озвучку й у субтитри як є: ` +
          faults.map((f) => `«${f}»`).join("; "),
        "warn",
      );
    }
  }
}
