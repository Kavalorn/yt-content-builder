import path from "node:path";
import { config, ttsProject } from "../../config";
import { runPython } from "../../runners/python";
import { videoDirName } from "../naming";
import type { Step } from "../types";

/**
 * Крок 2: озвучка.
 *
 * Найдовший крок пайплайну — заміряно RTF 4.0, тобто 20 хвилин відео це близько
 * 80 хвилин GPU. Уся логіка (план, ретраї, склейка, тайминги) живе в
 * `qwen3-tts/tts_run.py`; тут лише запуск, переклад подій у журнал і збереження
 * шляхів. Відновлення теж на боці обгортки: готові чанки вона читає з диска.
 */

type VoiceResult = {
  wav: string;
  mp3: string | null;
  toon: string | null;
  timeline_csv: string | null;
  duration: number;
  sentences: number;
  words: number;
  chunks: {
    id: number;
    chars: number;
    duration: number;
    similarity: number;
    pitch_st: number;
    ratio: number;
    problems: string[];
  }[];
  chunks_with_problems: number[];
};

export const voiceStep: Step = {
  key: "voice",

  async isDone(ctx) {
    const { voiceWav, toonPath } = ctx.state;
    if (!voiceWav || !toonPath) return false;
    return (await Bun.file(voiceWav).exists()) && (await Bun.file(toonPath).exists());
  },

  async run(ctx) {
    const videoNo = ctx.state.videoNo;
    const scriptPath = ctx.state.scriptPath;
    if (videoNo === undefined || !scriptPath) {
      throw new Error("немає сценарію — крок 1 не завершився");
    }

    const project = videoDirName(videoNo);
    ctx.log(`озвучую ${project} голосом «${ctx.job.voice}»`);

    const result = await runPython<VoiceResult>({
      python: config.python.tts,
      script: ttsProject.runner,
      args: [
        "--project",
        project,
        "--script",
        scriptPath,
        "--voice",
        ctx.job.voice,
        "--retries",
        String(config.tts.retries),
      ],
      cwd: ttsProject.root,
      signal: ctx.signal,
      // Верхньої межі часу тут свідомо немає: озвучка легко йде дві години, і
      // будь-який таймаут виявився б просто способом втратити зроблене.
      onEvent: (e) => {
        if (e.event === "log") {
          ctx.log(String(e.message), (e.level as "info") ?? "info");
        }
        if (e.event === "progress") {
          const chunk = e.chunk as VoiceResult["chunks"][number] | undefined;
          ctx.progress({
            done: Number(e.done),
            total: Number(e.total),
            etaSec: e.eta_sec as number | undefined,
            message: chunk
              ? `чанк #${chunk.id}: ${chunk.duration.toFixed(1)} с, ` +
                `similarity ${chunk.similarity.toFixed(3)}` +
                (chunk.problems.length ? `, ${chunk.problems.join(", ")}` : "")
              : (e.message as string | undefined),
          });
          if (chunk?.problems.length) {
            ctx.log(`чанк #${chunk.id}: ${chunk.problems.join(", ")}`, "warn");
          }
        }
        if (e.event === "artifact") ctx.log(`${e.key}: ${e.path}`, "debug");
      },
      onLine: (line, stream) => {
        // Пакет друкує прогрес звичайним print(); це і є найдетальніший лог,
        // який узагалі є, тож він іде в журнал як є.
        if (stream === "stderr") return;
        const t = line.trim();
        if (t) ctx.log(t, "debug");
      },
    });

    ctx.patch({
      voiceSec: result.duration,
      voiceWav: result.wav,
      toonPath: result.toon ?? undefined,
      timelineCsv: result.timeline_csv ?? undefined,
    });

    ctx.setArtifacts({
      wav: result.wav,
      mp3: result.mp3,
      toon: result.toon,
      timelineCsv: result.timeline_csv,
      durationSec: Math.round(result.duration * 100) / 100,
      sentences: result.sentences,
      words: result.words,
      chunks: result.chunks,
      problems: result.chunks_with_problems,
      dir: path.join(ttsProject.outputProjects, project, "final"),
    });

    const bad = result.chunks_with_problems.length;
    ctx.log(
      `готово: ${result.duration.toFixed(1)} с, ${result.sentences} речень, ` +
        `${result.words} слів` +
        (bad ? `, з зауваженнями QC: ${result.chunks_with_problems.join(", ")}` : ""),
      bad ? "warn" : "info",
    );
  },
};
