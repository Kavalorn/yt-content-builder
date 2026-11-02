import path from "node:path";
import { Injectable } from "@nestjs/common";
import { SpeechPairs } from "@ycb/contracts";
import { exists, readText, writeFile } from "../../../../../platform/files";
import { ModelCallService } from "../../../../assistant/public-api";
import { VideoNaming } from "../../../domain/naming";
import { ScriptBlocks } from "../../../domain/script-blocks";
import { ScriptFiles } from "../../../domain/script-files";
import { StoryboardPrompt } from "../../prompts/storyboard";
import { NeedsInput, PipelineStep, type StepContext } from "../pipeline-step";

/**
 * Крок «Сценарій сцен»: опис сцен для тексту, що прийшов без нього, —
 * вставленого руками. Сценарист пише опис тим самим викликом, що й текст, і
 * тоді крок його лишає: там факти з джерел, яких тут немає.
 *
 * `isDone` не перекривається: файл на диску ще не каже, чий він. Свій опис
 * крок пише наново на кожному прогоні — «перезапустити» тут і означає «напиши
 * інший»; виклик один і без інструментів, а сцени після нього однаково
 * будуються наново.
 *
 * Опис може дати й людина — вставити в картці кроку (`SceneNotesService`). Такий
 * крок лишає, а в ручному режимі задачі (`storyboardManual`) модель не кличе
 * зовсім: чекає тексту.
 */
@Injectable()
export class StoryboardStep extends PipelineStep {
  readonly key = "storyboard" as const;

  constructor(private readonly calls: ModelCallService) {
    super();
  }

  async run(ctx: StepContext): Promise<void> {
    const { videoNo, scriptPath } = ctx.state;
    if (videoNo === undefined || !scriptPath) throw new Error("немає сценарію — крок 1 не завершився");
    const file = path.join(VideoNaming.assetsDir(ctx.app, videoNo), ScriptFiles.SCENE_NOTES);
    const onDisk = await exists(file);

    if (ctx.state.sceneNotesManual && onDisk) {
      const sections = ScriptFiles.sections(await readText(file));
      ctx.log(`опис сцен вставлено вручну (${sections} розділ(ів)) — лишаю його`);
      ctx.setArtifacts({ sceneNotesPath: file, sections, by: "manual" });
      return;
    }

    // Опис, що вже лежить (сценариста чи минулий модельний), — заготовка для поля, а не відповідь.
    if (ctx.state.storyboardManual) {
      const blocks = ScriptBlocks.of(await readText(scriptPath)).length;
      ctx.setArtifacts({ sceneNotesPath: onDisk ? file : undefined, blocks, manual: true });
      throw new NeedsInput("вставте опис сцен");
    }

    if (!ctx.state.sceneNotesOwn && onDisk) {
      const sections = ScriptFiles.sections(await readText(file));
      ctx.log(`опис сцен уже написав сценарист (${sections} розділ(ів)) — лишаю його`);
      ctx.setArtifacts({ sceneNotesPath: file, sections, by: "script" });
      return;
    }

    const blocks = ScriptBlocks.of(await readText(scriptPath));
    if (blocks.length === 0) throw new Error(`сценарій порожній: ${scriptPath}`);

    ctx.progress({ done: 0, total: 1, message: "пишу опис сцен" });
    const res = await this.calls.call(ctx, "storyboard", null, {
      // Опис сцен — про екран: цифри й назви в ньому мають бути такими, як їх пишуть.
      prompt: StoryboardPrompt.build({ title: ctx.job.title, description: ctx.job.description, blocks: blocks.map(SpeechPairs.written) }),
      profile: "script",
      needs: "text",
      tools: "none",
      // З теки каналу: її CLAUDE.md каже, про що канал.
      cwd: ctx.app.root,
    });
    const notes = ScriptFiles.notesFrom(res.result);
    if (!notes) throw new Error(`модель не повернула опис сцен: «${res.result.trim().slice(0, 200)}»`);

    await writeFile(file, `${notes}\n`);
    ctx.patch({ sceneNotesOwn: true });
    const sections = ScriptFiles.sections(notes);
    ctx.log(`опис сцен: ${sections} розділ(ів) → ${file}`);
    if (sections !== blocks.length) {
      ctx.log(`розділів в описі сцен ${sections}, а блоків ${blocks.length} — сцени зіставлять їх за початком блоку`, "warn");
    }
    ctx.setArtifacts({ sceneNotesPath: file, sections, blocks: blocks.length, by: "model" });
    ctx.progress({ done: 1, total: 1, message: "готово" });
  }
}
