import path from "node:path";
import { Injectable } from "@nestjs/common";
import { config, ttsProject } from "../../../../../platform/config";
import { exists } from "../../../../../platform/files";
import type { VoiceChunkTake } from "@ycb/contracts";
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
  /** Чанки, у яких кілька дублів: номер → дублі; старий сервіс їх не віддає. */
  takes?: Record<string, VoiceChunkTake[]>;
};

/**
 * Крок 2: озвучка — найдовший крок (RTF ~4: 20 хвилин відео — 80 хвилин GPU).
 * План, ретраї, склейка й відновлення — у сервісі `tts`; тут запуск і журнал.
 *
 * Замовлений дубль окремих чанків (`voiceRegen`) іде тим самим викликом: сервіс
 * перегенерує названі, решту бере з диска й склеює все наново. `voiceTakes` —
 * скільки дублів кожного; `voiceChoose` — котрий із уже готових дублів поставити
 * в склейку: тоді сервіс нічого не генерує, лише перескладає.
 */
@Injectable()
export class VoiceStep extends PipelineStep {
  readonly key = "voice" as const;

  constructor(private readonly services: PythonServiceClient) {
    super();
  }

  /** Файл чанка в проєкті озвучки — та сама розкладка, що в `qwen3tts.Config.chunk_paths`. */
  static chunkWav(videoNo: number, id: number): string {
    return path.join(ttsProject.outputProjects, VideoNaming.dirName(videoNo), "chunks", `chunk_${String(id).padStart(4, "0")}.wav`);
  }

  /**
   * Що показати як «перегенеровано»: чанки, згенеровані цим прогоном, — коли
   * прогін переробляв частину озвучки (дубль, правка, відновлення) або все на
   * замовлення. Перша озвучка генерує все, і позначка на кожному чанку була б шумом.
   */
  static regenerated(made: Set<number>, total: number, regen: number[] | undefined): number[] | undefined {
    if (made.size === 0 || (!regen && made.size >= total)) return undefined;
    return [...made].sort((a, b) => a - b);
  }

  /** Відмічені, яких цей прогін не переозвучував; порожньо — `undefined`. */
  static stillMarked(marked: number[] | undefined, regen: number[] | undefined): number[] | undefined {
    const left = (marked ?? []).filter((id) => !regen?.includes(id));
    return left.length ? left : undefined;
  }

  override async isDone(ctx: StepContext): Promise<boolean> {
    const { voiceWav, toonPath, voiceRegen, voiceChoose } = ctx.state;
    if (!voiceWav || !toonPath || voiceRegen?.length || Object.keys(voiceChoose ?? {}).length) return false;
    return (await exists(voiceWav)) && (await exists(toonPath));
  }

  async run(ctx: StepContext): Promise<void> {
    const { videoNo, scriptPath, voiceRegen, voiceTakes, voiceChoose } = ctx.state;
    if (videoNo === undefined || !scriptPath) throw new Error("немає сценарію — крок 1 не завершився");

    const project = VideoNaming.dirName(videoNo);
    const regen = voiceRegen?.length ? voiceRegen : undefined;
    const takes = regen && voiceTakes && voiceTakes > 1 ? voiceTakes : undefined;
    const choose = Object.keys(voiceChoose ?? {}).length ? voiceChoose : undefined;
    ctx.log(
      regen
        ? `перегенерую ${regen.map((id) => `чанк #${id}`).join(", ")}${takes ? ` по ${takes} дублі` : ""} у ${project} голосом «${ctx.job.voice}»`
        : choose
          ? `ставлю в склейку ${Object.entries(choose).map(([id, k]) => `дубль ${k} чанка #${id}`).join(", ")} — без генерації`
          : `озвучую ${project} голосом «${ctx.job.voice}»`,
    );

    /** Чанки, які цей прогін справді згенерував, а не взяв із диска. */
    const made = new Set<number>();
    const result = await this.services.call<VoiceResult>(
      "tts",
      "synthesize",
      { project, script: scriptPath, voice: ctx.job.voice, retries: config.tts.retries, regen, takes, choose },
      {
        signal: ctx.signal,
        // Таймауту свідомо немає: озвучка легко йде дві години.
        onEvent: (e) => {
          VoiceStep.onEvent(ctx, e);
          if (e.event !== "progress") return;
          const chunk = e.chunk as VoiceChunk | undefined;
          if (chunk && !e.kept) made.add(chunk.id);
        },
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
      voiceRegen: undefined,
      // Сервіс перегенерує кожен чанк, текст якого розійшовся з начитаним, — після
      // вдалого прогону змінених фрагментів не лишається, хоч би що замовляли.
      voiceEdits: undefined,
      // Галочка знімається лише з того, що справді переозвучено цим прогоном.
      voiceMarked: VoiceStep.stillMarked(ctx.state.voiceMarked, regen),
      voiceTakes: undefined,
      voiceChoose: undefined,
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
      regenerated: VoiceStep.regenerated(made, result.chunks.length, regen),
      // Дублі живуть на диску сервісу між прогонами — тут лише їхній перелік.
      takes: result.takes && Object.keys(result.takes).length ? result.takes : undefined,
    });

    for (const chunk of result.chunks.filter((c) => regen?.includes(c.id))) {
      ctx.log(`новий дубль ${VoiceStep.describe(chunk)}`, chunk.problems.length ? "warn" : "info");
    }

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
      message: chunk ? VoiceStep.describe(chunk) : (e.message as string | undefined),
    });
    // Чанк із диска вже звітував про себе тим прогоном, яким його зробили.
    if (chunk?.problems.length && !e.kept) ctx.log(`чанк #${chunk.id}: ${chunk.problems.join(", ")}`, "warn");
  }

  private static describe(chunk: VoiceChunk): string {
    return (
      `чанк #${chunk.id}: ${chunk.duration.toFixed(1)} с, similarity ${chunk.similarity.toFixed(3)}` +
      (chunk.problems.length ? `, ${chunk.problems.join(", ")}` : "")
    );
  }
}
