import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { videoApp } from "../../../../../platform/config";
import { toMp3 } from "../../../../../platform/ffmpeg";
import { assetsDir } from "../../../domain/naming";
import type { Step } from "../types";
import { bfile } from "../../../../../platform/bunfile";

/**
 * Крок 4: розкласти готове по місцях, яких чекає Remotion.
 *
 * Єдиний крок без ІІ — чиста робота з файлами, менше хвилини. Дві речі варто
 * пояснити.
 *
 * Голос копіюється в `public/audio/`, бо `staticFile()` бачить лише `public/`.
 * Підкладка туди ж, але перекодована в mp3: вихід ACE-Step — це 48 кГц stereo
 * float32, тобто 400+ МБ на двадцятихвилинний трек. У проєкті вже усталено, що в
 * `public/` лежить саме mp3 (bt.mp3, bt-long.mp3), а float-оригінали — ні.
 *
 * Тайминги (`.toon`) і межі актів (`timeline.csv`) копіюються в `base_assets/`,
 * як велить правило 8 CLAUDE.md: саме там наступний крок їх шукатиме.
 */

export const assetsStep: Step = {
  key: "assets",

  async isDone(ctx) {
    const { voiceWav, musicMp3 } = ctx.state;
    if (!voiceWav || !musicMp3) return false;
    return (await bfile(voiceWav).exists()) && (await bfile(musicMp3).exists());
  },

  async run(ctx) {
    const { videoNo, toonPath, timelineCsv, musicWav } = ctx.state;
    const slug = ctx.job.slug;
    if (videoNo === undefined || !slug) throw new Error("немає slug — крок 1 не завершився");
    if (!musicWav) throw new Error("немає підкладки — крок 3 не завершився");

    const srcVoice = ctx.state.voiceWav;
    if (!srcVoice) throw new Error("немає озвучки — крок 2 не завершився");

    const dir = assetsDir(videoNo);
    await mkdir(dir, { recursive: true });
    await mkdir(videoApp.publicAudio, { recursive: true });

    ctx.progress({ done: 0, total: 3, message: "копіюю голос" });
    const voiceDest = path.join(videoApp.publicAudio, `${slug}-voice.wav`);
    await copyFile(srcVoice, voiceDest);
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
    const bedDest = path.join(videoApp.publicAudio, `${slug}-bed.mp3`);
    await toMp3(musicWav, bedDest, "192k", ctx.signal);
    ctx.log(`підкладка → ${bedDest}`);

    ctx.patch({ musicMp3: bedDest });

    ctx.setArtifacts({
      voice: voiceDest,
      bed: bedDest,
      timings: copied,
      // Шляхи відносно public/ — саме в такому вигляді вони підуть у Main.tsx.
      voiceStatic: `audio/${slug}-voice.wav`,
      bedStatic: `audio/${slug}-bed.mp3`,
    });

    ctx.progress({ done: 3, total: 3, message: "готово" });
  },
};
