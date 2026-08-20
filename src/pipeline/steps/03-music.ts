import { config, musicProject } from "../../config";
import { patchJob } from "../../db";
import { listTracks, markFitting, pickRandomFitting } from "../../catalog/music";
import { runPython } from "../../runners/python";
import { videoDirName } from "../naming";
import { NeedsInput, type Step } from "../types";

/**
 * Крок 3: музична підкладка.
 *
 * Три режими. `pick` — узяти готовий трек: крок зупиняється й віддає в UI каталог
 * із позначкою, які треки перекривають озвучку. `random` — випадковий із тих, що
 * перекривають. `generate` — свій трек рівно під довжину начитки.
 *
 * Цей крок навмисно стоїть після озвучки, а не перед: цільова довжина підкладки —
 * це фактична тривалість голосу, а вона відома лише коли аудіо вже склеєне.
 */

/** Опис підкладки береться з конфігу: третій виклик ЛЛМ заради цього не потрібен. */
const bedDescription = () => ({ caption: config.music.caption, bpm: config.music.bpm });

export const musicStep: Step = {
  key: "music",

  async isDone(ctx) {
    const p = ctx.state.musicWav;
    return Boolean(p && (await Bun.file(p).exists()));
  },

  async run(ctx) {
    const neededSec = ctx.state.voiceSec;
    if (!neededSec) throw new Error("невідома тривалість озвучки — крок 2 не завершився");

    if (ctx.job.music_mode === "pick") {
      if (!ctx.job.music_track) {
        const tracks = markFitting(await listTracks(), neededSec);
        ctx.setArtifacts({ mode: "pick", neededSec, tracks });
        throw new NeedsInput("оберіть трек у списку");
      }
      const chosen = ctx.job.music_track;
      if (!(await Bun.file(chosen).exists())) {
        throw new Error(`обраного треку немає на диску: ${chosen}`);
      }
      ctx.patch({ musicWav: chosen });
      ctx.setArtifacts({ mode: "pick", neededSec, chosen });
      ctx.log(`беру готовий трек ${chosen}`);
      return;
    }

    if (ctx.job.music_mode === "random") {
      const tracks = await listTracks();
      const chosen = pickRandomFitting(tracks, neededSec);
      if (!chosen) {
        throw new Error(
          `у каталозі немає треку довшого за ${Math.round(neededSec)} с — ` +
            "оберіть трек вручну або згенеруйте новий",
        );
      }
      patchJob(ctx.jobId, { music_track: chosen.path });
      ctx.patch({ musicWav: chosen.path });
      ctx.setArtifacts({ mode: "random", neededSec, chosen: chosen.path, track: chosen });
      ctx.log(`випадковий трек: ${chosen.name} (${chosen.durationSec} с)`);
      return;
    }

    // ── генерація ───────────────────────────────────────────────────────────
    // Типово рівно під озвучку — так просив користувач; поле в UI редаговане.
    const targetSec = ctx.job.music_duration_sec ?? neededSec;
    const { caption, bpm } = bedDescription();
    ctx.log(`caption: ${caption}`);

    const outName = `${videoDirName(ctx.state.videoNo!)}-bed`;
    ctx.progress({ done: 0, total: 1, message: `генерую ${Math.round(targetSec)} с` });

    const result = await runPython<{
      path: string;
      duration: number;
      extended: boolean;
      chunks?: number;
    }>({
      python: config.python.music,
      script: musicProject.runner,
      args: [
        "--prompt",
        caption,
        "--duration",
        String(Math.round(targetSec)),
        "--out-name",
        outName,
        "--bpm",
        String(bpm),
        "--seed-duration",
        String(config.music.seedDurationSec),
      ],
      cwd: musicProject.root,
      signal: ctx.signal,
      onEvent: (e) => {
        if (e.event === "log") ctx.log(String(e.message), (e.level as "info") ?? "info");
        if (e.event === "progress") {
          ctx.progress({
            done: Number(e.done),
            total: Number(e.total),
            etaSec: e.eta_sec as number | undefined,
            message: e.message as string | undefined,
          });
        }
      },
      onLine: (line, stream) => {
        // ACE-Step логує через loguru у stderr, і на INFO/DEBUG це десятки рядків
        // на кожен чанк. У журнал пускаємо лише те, що справді вимагає уваги.
        if (stream === "stderr" && !/WARNING|ERROR|CRITICAL/.test(line)) return;
        const t = line.trim();
        if (t) ctx.log(t, stream === "stderr" ? "warn" : "debug");
      },
    });

    patchJob(ctx.jobId, { music_track: result.path, music_duration_sec: result.duration });
    ctx.patch({ musicWav: result.path });
    ctx.setArtifacts({
      mode: "generate",
      neededSec,
      chosen: result.path,
      caption,
      bpm,
      durationSec: Math.round(result.duration * 100) / 100,
      extended: result.extended,
      chunks: result.chunks ?? null,
    });
    ctx.log(`підкладка готова: ${result.duration.toFixed(1)} с → ${result.path}`);
  },
};
