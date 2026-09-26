import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { Injectable } from "@nestjs/common";
import { toMp3 } from "../../../../../platform/ffmpeg";
import { exists } from "../../../../../platform/files";
import { VideoNaming } from "../../../domain/naming";
import { PipelineStep, type StepContext } from "../pipeline-step";

/**
 * Крок 4: розкласти готове туди, де його чекає Remotion. Голос — у
 * `public/audio/` (`staticFile()` бачить лише `public/`), підкладка — туди ж
 * у mp3 (float-оригінал важить сотні мегабайтів), тайминги — у `base_assets/`.
 */
@Injectable()
export class AssetsStep extends PipelineStep {
  readonly key = "assets" as const;

  override async isDone(ctx: StepContext): Promise<boolean> {
    const { voiceWav, musicMp3 } = ctx.state;
    if (!voiceWav || !musicMp3) return false;
    return (await exists(voiceWav)) && (await exists(musicMp3));
  }

  async run(ctx: StepContext): Promise<void> {
    const { videoNo, toonPath, timelineCsv, musicWav, voiceWav } = ctx.state;
    const slug = ctx.job.slug;
    if (videoNo === undefined || !slug) throw new Error("немає slug — крок 1 не завершився");
    if (!musicWav) throw new Error("немає підкладки — крок 3 не завершився");
    if (!voiceWav) throw new Error("немає озвучки — крок 2 не завершився");

    const dir = VideoNaming.assetsDir(ctx.app, videoNo);
    await mkdir(dir, { recursive: true });
    await mkdir(ctx.app.publicAudio, { recursive: true });

    ctx.progress({ done: 0, total: 3, message: "копіюю голос" });
    const voiceDest = path.join(ctx.app.publicAudio, `${slug}-voice.wav`);
    await copyFile(voiceWav, voiceDest);
    ctx.log(`голос → ${voiceDest}`);

    ctx.progress({ done: 1, total: 3, message: "копіюю тайминги" });
    const copied: string[] = [];
    for (const src of [toonPath, timelineCsv]) {
      if (!src) continue;
      const dest = path.join(dir, path.basename(src));
      await copyFile(src, dest);
      copied.push(dest);
    }
    ctx.log(`тайминги → ${copied.join(", ") || "нічого"}`);

    ctx.progress({ done: 2, total: 3, message: "перекодовую підкладку в mp3" });
    const bedDest = path.join(ctx.app.publicAudio, `${slug}-bed.mp3`);
    await toMp3(musicWav, bedDest, "192k", ctx.signal);
    ctx.log(`підкладка → ${bedDest}`);

    ctx.patch({ musicMp3: bedDest });
    ctx.setArtifacts({
      voice: voiceDest,
      bed: bedDest,
      timings: copied,
      // Відносно public/ — у такому вигляді вони підуть у Main.tsx.
      voiceStatic: `audio/${slug}-voice.wav`,
      bedStatic: `audio/${slug}-bed.mp3`,
    });
    ctx.progress({ done: 3, total: 3, message: "готово" });
  }
}
