import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { SpeechPairs } from "@ycb/contracts";
import { exists, readText } from "../../../../platform/files";
import { AssetLibraryService } from "../../../library/public-api";
import type { Cue } from "../../domain/parse/toon";
import type { StepContext } from "../pipeline/pipeline-step";
import type { SceneAssetSet, SceneBrief } from "../prompts/scenes";

/**
 * Файли бібліотеки для сцен: які набори кажуть підкласти й чию назву
 * вимовлено в начитці — ті й лягають у `public/resources/<відео>/<набір>/`.
 *
 * Копія, а не посилання на бібліотеку: відео має рендеритись так само і через
 * рік, коли логотип у бібліотеці замінять чи приберуть. З тієї ж причини вже
 * покладений файл не перезаписується — композиція могла його вже показати.
 */
@Injectable()
export class SceneLibrary {
  constructor(private readonly library: AssetLibraryService) {}

  async stage(ctx: StepContext, brief: SceneBrief, sentences: Cue[]): Promise<SceneAssetSet[]> {
    try {
      return await this.copy(ctx, brief, sentences);
    } catch (error) {
      // Бібліотека — підмога, а не умова: без неї сцени малюються, як малювались.
      ctx.log(`бібліотека не підклалась: ${error instanceof Error ? error.message : String(error)}`, "warn");
      return [];
    }
  }

  private async copy(ctx: StepContext, brief: SceneBrief, sentences: Cue[]): Promise<SceneAssetSet[]> {
    // Згадки шукаються за назвами, як їх пишуть: «GPT», а не «G P T».
    const script = SpeechPairs.written(await readText(brief.scriptPath).catch(() => ""));
    const picked = await this.library.pick("scenes", {
      title: brief.title,
      description: brief.description,
      sentences,
      script,
    });

    const out: SceneAssetSet[] = [];
    for (const set of picked) {
      const dir = path.join(ctx.app.root, "public", "resources", brief.videoDir, set.id);
      await mkdir(dir, { recursive: true });
      const files: SceneAssetSet["files"] = [];
      for (const pick of set.files) {
        const dest = path.join(dir, pick.file.name);
        if (!(await exists(dest))) await copyFile(pick.file.path, dest);
        files.push({
          label: pick.label,
          staticPath: `resources/${brief.videoDir}/${set.id}/${pick.file.name}`,
          tone: pick.file.tone,
          times: pick.times,
        });
      }
      const said = set.files.map((f) => (f.times.length ? `${f.label} (${f.times.length})` : f.label)).join(", ");
      ctx.log(`бібліотека «${set.name}» → ${said}`);
      out.push({ name: set.name, trigger: set.trigger, prompt: set.prompt, files });
    }
    return out;
  }
}
