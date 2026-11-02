import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { SpeechPairs } from "@ycb/contracts";
import { toMp3 } from "../../../../../platform/ffmpeg";
import { exists, readText } from "../../../../../platform/files";
import { BrandLogoService, type BrandLogo } from "../../../../library/public-api";
import { VideoNaming } from "../../../domain/naming";
import { PipelineStep, type StepContext } from "../pipeline-step";

/**
 * Крок 4: розкласти готове туди, де його чекає Remotion. Голос — у
 * `public/audio/` (`staticFile()` бачить лише `public/`), підкладка, якщо вона
 * є, — туди ж у mp3 (float-оригінал важить сотні мегабайтів), тайминги — у `base_assets/`.
 *
 * І знаки брендів, яких у бібліотеці ще немає: сцени йдуть наступними й
 * беруть знаки з бібліотеки за згадкою — тож доданий тут знак вони підхоплять самі.
 */
@Injectable()
export class AssetsStep extends PipelineStep {
  readonly key = "assets" as const;

  constructor(private readonly logos: BrandLogoService) {
    super();
  }

  override async isDone(ctx: StepContext): Promise<boolean> {
    const { voiceWav, musicMp3 } = ctx.state;
    if (!voiceWav || !(await exists(voiceWav))) return false;
    // Без музики mp3 підкладки немає — відмітка кроку тоді голос, уже покладений у public/.
    if (ctx.job.music_mode === "none") {
      return Boolean(ctx.job.slug) && (await exists(path.join(ctx.app.publicAudio, `${ctx.job.slug}-voice.wav`)));
    }
    return musicMp3 ? exists(musicMp3) : false;
  }

  async run(ctx: StepContext): Promise<void> {
    const { videoNo, toonPath, timelineCsv, musicWav, voiceWav } = ctx.state;
    const slug = ctx.job.slug;
    const silent = ctx.job.music_mode === "none";
    if (videoNo === undefined || !slug) throw new Error("немає slug — крок 1 не завершився");
    if (!musicWav && !silent) throw new Error("немає підкладки — крок 3 не завершився");
    if (!voiceWav) throw new Error("немає озвучки — крок 2 не завершився");

    const dir = VideoNaming.assetsDir(ctx.app, videoNo);
    await mkdir(dir, { recursive: true });
    await mkdir(ctx.app.publicAudio, { recursive: true });

    ctx.progress({ done: 0, total: 4, message: "копіюю голос" });
    const voiceDest = path.join(ctx.app.publicAudio, `${slug}-voice.wav`);
    await copyFile(voiceWav, voiceDest);
    ctx.log(`голос → ${voiceDest}`);

    ctx.progress({ done: 1, total: 4, message: "копіюю тайминги" });
    const copied: string[] = [];
    for (const src of [toonPath, timelineCsv]) {
      if (!src) continue;
      const dest = path.join(dir, path.basename(src));
      await copyFile(src, dest);
      copied.push(dest);
    }
    ctx.log(`тайминги → ${copied.join(", ") || "нічого"}`);

    let bed: { bed: string; bedStatic: string } | null = null;
    if (musicWav && !silent) {
      ctx.progress({ done: 2, total: 4, message: "перекодовую підкладку в mp3" });
      const bedDest = path.join(ctx.app.publicAudio, `${slug}-bed.mp3`);
      await toMp3(musicWav, bedDest, "192k", ctx.signal);
      ctx.log(`підкладка → ${bedDest}`);
      ctx.patch({ musicMp3: bedDest });
      bed = { bed: bedDest, bedStatic: `audio/${slug}-bed.mp3` };
    } else {
      ctx.log("задача без музики — підкладки немає");
    }

    ctx.progress({ done: 3, total: 4, message: "шукаю логотипи брендів" });
    const logos = await this.findLogos(ctx);

    ctx.setArtifacts({
      voice: voiceDest,
      timings: copied,
      // Відносно public/ — у такому вигляді вони підуть у Main.tsx.
      voiceStatic: `audio/${slug}-voice.wav`,
      ...bed,
      ...logos,
    });
    ctx.progress({ done: 4, total: 4, message: "готово" });
  }

  /** Знаки — підмога, а не умова: без них сцени малюються, як малювались. */
  private async findLogos(ctx: StepContext): Promise<{ logos?: BrandLogo[]; logosError?: string }> {
    // Бренди називаються так, як їх пишуть: ліва половина пар `{GPT-5|G P T five}`.
    const script = SpeechPairs.written(ctx.state.scriptPath ? await readText(ctx.state.scriptPath).catch(() => "") : "");
    if (!script.trim()) {
      ctx.log("сценарію немає — логотипи не шукались", "warn");
      return { logosError: "сценарію немає" };
    }
    try {
      const logos = await this.logos.forVideo(ctx, { title: ctx.job.title, script, cwd: ctx.app.root }, (line) =>
        ctx.log(`логотипи: ${line}`),
      );
      const count = (status: BrandLogo["status"]) => logos.filter((l) => l.status === status).length;
      ctx.log(
        `логотипи: додано ${count("added")}, уже були ${count("exists") + count("linked")}, не знайшлось ${count("failed")}`,
        count("failed") ? "warn" : "info",
      );
      return { logos };
    } catch (error) {
      if (ctx.signal.aborted) throw error;
      const why = error instanceof Error ? error.message : String(error);
      ctx.log(`логотипи не шукались: ${why}`, "warn");
      return { logosError: why };
    }
  }
}
