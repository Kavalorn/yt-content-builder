import path from "node:path";
import { Injectable } from "@nestjs/common";
import { config, ttsProject } from "../../../../../platform/config";
import { exists } from "../../../../../platform/files";
import { PythonServiceClient, type PyEvent } from "../../../../media/public-api";
import { VideoNaming } from "../../../domain/naming";
import { PipelineStep, type StepContext } from "../pipeline-step";

type VoiceChunk = {
  id: number;
  chars: number;
  duration: number;
  similarity: number;
  pitch_st: number;
  ratio: number;
  problems: string[];
};

type VoiceResult = {
  wav: string;
  mp3: string | null;
  toon: string | null;
  timeline_csv: string | null;
  duration: number;
  sentences: number;
  words: number;
  chunks: VoiceChunk[];
  chunks_with_problems: number[];
};

/**
 * Крок 2: озвучка — найдовший крок (RTF ~4: 20 хвилин відео — 80 хвилин GPU).
 * План, ретраї, склейка й відновлення — у сервісі `tts`; тут запуск і журнал.
 */
@Injectable()
export class VoiceStep extends PipelineStep {
  readonly key = "voice" as const;

  constructor(private readonly services: PythonServiceClient) {
    super();
  }

  override async isDone(ctx: StepContext): Promise<boolean> {
    const { voiceWav, toonPath } = ctx.state;
    if (!voiceWav || !toonPath) return false;
    return (await exists(voiceWav)) && (await exists(toonPath));
  }

  async run(ctx: StepContext): Promise<void> {
    const { videoNo, scriptPath } = ctx.state;
    if (videoNo === undefined || !scriptPath) throw new Error("немає сценарію — крок 1 не завершився");

    const project = VideoNaming.dirName(videoNo);
    ctx.log(`озвучую ${project} голосом «${ctx.job.voice}»`);

    const result = await this.services.call<VoiceResult>(
      "tts",
      "synthesize",
      { project, script: scriptPath, voice: ctx.job.voice, retries: config.tts.retries },
      {
        signal: ctx.signal,
        // Таймауту свідомо немає: озвучка легко йде дві години.
        onEvent: (e) => VoiceStep.onEvent(ctx, e),
        // Пакет друкує прогрес через print() — найдетальніший лог, що є.
        onLine: (line, stream) => {
          if (stream === "stderr") return;
          const t = line.trim();
          if (t) ctx.log(t, "debug");
        },
      },
    );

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
      `готово: ${result.duration.toFixed(1)} с, ${result.sentences} речень, ${result.words} слів` +
        (bad ? `, з зауваженнями QC: ${result.chunks_with_problems.join(", ")}` : ""),
      bad ? "warn" : "info",
    );
  }

  private static onEvent(ctx: StepContext, e: PyEvent): void {
    if (e.event === "log") ctx.log(String(e.message), (e.level as "info") ?? "info");
    if (e.event === "artifact") ctx.log(`${e.key}: ${e.path}`, "debug");
    if (e.event !== "progress") return;

    const chunk = e.chunk as VoiceChunk | undefined;
    ctx.progress({
      done: Number(e.done),
      total: Number(e.total),
      etaSec: e.eta_sec as number | undefined,
      message: chunk
        ? `чанк #${chunk.id}: ${chunk.duration.toFixed(1)} с, similarity ${chunk.similarity.toFixed(3)}` +
          (chunk.problems.length ? `, ${chunk.problems.join(", ")}` : "")
        : (e.message as string | undefined),
    });
    if (chunk?.problems.length) ctx.log(`чанк #${chunk.id}: ${chunk.problems.join(", ")}`, "warn");
  }
}
