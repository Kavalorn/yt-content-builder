import { readdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { config, type VideoApp } from "../../../../platform/config";
import { exists, readText } from "../../../../platform/files";
import { VideoNaming } from "../../domain/naming";
import { RemotionRegistry } from "../../domain/remotion-registry";
import { Timeline, type Act } from "../../domain/parse/timings";
import { ToonFormat } from "../../domain/parse/toon";
import { ScriptFiles } from "../../domain/script-files";
import { SharedApiReader } from "../../infrastructure/remotion/shared-api.reader";
import { VideoAppDirectory } from "../../infrastructure/video-apps/video-app.directory";
import type { StepContext } from "../pipeline/pipeline-step";
import type { SceneBrief, SceneFacts } from "../prompts/scenes";
import { SceneLibrary } from "./scene-library";

const OUTRO_SEC = 7;

/**
 * Тека композиції відео: бриф для моделі, факти з диска, що вже написано,
 * чого бракує і які кадри перезнімати після правки.
 */
@Injectable()
export class SceneWorkspace {
  constructor(
    private readonly apps: VideoAppDirectory,
    private readonly library: SceneLibrary,
  ) {}

  brief(ctx: StepContext): SceneBrief {
    const videoNo = ctx.state.videoNo!;
    const slug = ctx.job.slug!;
    const dir = VideoNaming.assetsDir(ctx.app, videoNo);
    return {
      title: ctx.job.title,
      description: ctx.job.description,
      slug,
      compositionId: ctx.job.composition_id!,
      videoDir: VideoNaming.dirName(videoNo),
      assetsDir: dir,
      scriptPath: ctx.state.scriptPath!,
      toonPath: path.join(dir, path.basename(ctx.state.toonPath ?? "")),
      timelineCsvPath: path.join(dir, "timeline.csv"),
      srcDir: path.join(ctx.app.src, slug),
      voiceStatic: `audio/${slug}-voice.wav`,
      bedStatic: `audio/${slug}-bed.mp3`,
      bedVolume: config.music.bedVolume,
      voiceSec: ctx.state.voiceSec!,
      outroSec: OUTRO_SEC,
    };
  }

  async acts(brief: SceneBrief): Promise<Act[]> {
    if (!(await exists(brief.timelineCsvPath))) return [];
    return Timeline.parseCsv(await readText(brief.timelineCsvPath));
  }

  /**
   * Те, що раніше модель добувала з диска сама. Розбори м'які: не вийшло —
   * порожньо, і промпт переходить на «знайди сам».
   */
  async facts(brief: SceneBrief, ctx: StepContext): Promise<SceneFacts> {
    const out: SceneFacts = {
      sentences: [],
      sharedApi: "",
      leftovers: await SceneWorkspace.leftovers(brief.srcDir),
      kit: this.apps.kit(ctx.app),
      library: [],
    };
    if (await exists(brief.toonPath)) out.sentences = ToonFormat.parse(await readText(brief.toonPath)).sentences;
    if (out.sentences.length === 0) ctx.log(`не читаються таймінги ${brief.toonPath} — модель шукатиме їх сама`, "warn");
    out.library = await this.library.stage(ctx, brief, out.sentences);
    out.notes = await SceneWorkspace.notes(brief, ctx);

    out.sharedApi = await SharedApiReader.read(path.join(ctx.app.src, "shared"));
    if (!out.sharedApi) ctx.log("не зібрався довідник src/shared — модель читатиме файли сама", "warn");
    return out;
  }

  /** Опис сцен від сценариста. Немає файлу — порожньо: сцени будуються з самої начитки. */
  private static async notes(brief: SceneBrief, ctx: StepContext): Promise<string> {
    const file = path.join(brief.assetsDir, ScriptFiles.SCENE_NOTES);
    if (!(await exists(file))) return "";
    const notes = (await readText(file)).trim();
    if (!notes) return "";
    ctx.log(`опис сцен від сценариста: ${ScriptFiles.sections(notes)} розділ(ів)`);
    if (notes.length <= ScriptFiles.NOTES_MAX) return notes;
    ctx.log(`опис сцен задовгий (${notes.length} знаків) — моделі піде перші ${ScriptFiles.NOTES_MAX}`, "warn");
    return `${notes.slice(0, ScriptFiles.NOTES_MAX)}\n[…]`;
  }

  /** Імена файлів сцен у порядку актів — щоб модель не витрачала ходи на пошук. */
  async sceneFiles(brief: SceneBrief): Promise<string[]> {
    try {
      const names = await readdir(path.join(brief.srcDir, "scenes"));
      const act = (n: string) => Number(/^Act(\d+)/i.exec(n)?.[1] ?? 999);
      return names.filter((n) => n.endsWith(".tsx")).sort((x, y) => act(x) - act(y) || x.localeCompare(y));
    } catch {
      return [];
    }
  }

  /**
   * Чого на диску ще немає: `Main.tsx` і хоч один `Act<N>*.tsx` на кожен акт.
   * Кінцівку не вимагаємо — її файл називають по-різному.
   */
  async unfinished(brief: SceneBrief, acts: Act[]): Promise<string[]> {
    const gaps: string[] = [];
    if (!(await exists(path.join(brief.srcDir, "Main.tsx")))) gaps.push("Main.tsx");
    const written = new Set<number>();
    for (const name of await this.sceneFiles(brief)) {
      const act = /^Act(\d+)/i.exec(name)?.[1];
      if (act) written.add(Number(act));
    }
    for (const act of acts) if (!written.has(act.id)) gaps.push(`сцена акта ${act.id}`);
    // Реєстрація — останній пункт завдання: обрив перед нею лишає все інше на місці.
    if (!(await this.registered(brief))) gaps.push("реєстрація в Root.tsx");
    return gaps;
  }

  /** Чи реєструє `Root.tsx` каналу цю композицію. Без реєстрації кадр її не знайде. */
  async registered(brief: SceneBrief): Promise<boolean> {
    const root = path.join(path.dirname(brief.srcDir), "Root.tsx");
    if (!(await exists(root))) return false;
    return RemotionRegistry.registers(await readText(root), brief.compositionId);
  }

  /**
   * Які кадри перезнімати після правки — за тим, які файли модель чіпала.
   * Усе, що не належить одному актові, міняє картинку будь-де: `null` — знімаємо все.
   */
  static reshoot(brief: SceneBrief, touched: Set<string>): Set<string> | null {
    if (touched.size === 0) return null;
    const scenes = path.resolve(brief.srcDir, "scenes");
    const names = new Set<string>();
    for (const file of touched) {
      const base = path.basename(file);
      // Записник відео на картинку не впливає.
      if (base === "VIDEO.md") continue;
      if (path.dirname(file) !== scenes) return null;
      if (/^outro/i.test(base)) {
        names.add("outro");
        continue;
      }
      const act = /^Act(\d+)/i.exec(base)?.[1];
      if (!act) return null;
      names.add(SceneWorkspace.shotName(Number(act)));
    }
    return names;
  }

  static stillPath(app: VideoApp, slug: string, name: string): string {
    return path.join(app.out, "stills", slug, `${name}.png`);
  }

  /** Ім'я кадру акта — воно ж ключ у планах перезйомки. */
  static shotName(act: number): string {
    return `act-${String(act).padStart(2, "0")}`;
  }

  /** Лише імена: відкрити потрібне модель уміє сама. */
  private static async leftovers(root: string): Promise<string[]> {
    const seen: string[] = [];
    const walk = async (dir: string, prefix: string): Promise<void> => {
      let entries;
      try {
        entries = await readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const shown = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) await walk(path.join(dir, entry.name), shown);
        else seen.push(shown);
      }
    };
    await walk(root, "");
    return seen.sort();
  }
}
