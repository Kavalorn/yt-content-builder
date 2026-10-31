import { Injectable } from "@nestjs/common";
import { config } from "../../../../../platform/config";
import { exists } from "../../../../../platform/files";
import { TrackCatalog, TrackSelection } from "../../../../library/public-api";
import { PythonServiceClient, type PyEvent } from "../../../../media/public-api";
import { ChannelCatalog } from "../../../../publishing/public-api";
import { VideoNaming } from "../../../domain/naming";
import { JobRepository } from "../../../infrastructure/persistence/job.repository";
import { NeedsInput, PipelineStep, type StepContext } from "../pipeline-step";

type Generated = { path: string; duration: number; extended: boolean; chunks?: number };

/**
 * Крок 3: музична підкладка — після озвучки, бо ціль — фактична довжина
 * голосу. `pick` — готовий трек (з наперед відібраного пулу або вибором
 * людини), `random` — випадковий із тих, що перекривають, `generate` — свій,
 * `none` — без музики: крок лише прибирає з стану трек, обраний раніше.
 */
@Injectable()
export class MusicStep extends PipelineStep {
  readonly key = "music" as const;

  constructor(
    private readonly tracks: TrackCatalog,
    private readonly services: PythonServiceClient,
    private readonly channels: ChannelCatalog,
    private readonly jobs: JobRepository,
  ) {
    super();
  }

  override async isDone(ctx: StepContext): Promise<boolean> {
    const p = ctx.state.musicWav;
    return Boolean(p && (await exists(p)));
  }

  async run(ctx: StepContext): Promise<void> {
    const neededSec = ctx.state.voiceSec;
    if (!neededSec) throw new Error("невідома тривалість озвучки — крок 2 не завершився");

    if (ctx.job.music_mode === "none") return this.none(ctx, neededSec);
    if (ctx.job.music_mode === "pick") return this.pick(ctx, neededSec);
    if (ctx.job.music_mode === "random") return this.random(ctx, neededSec);
    return this.generate(ctx, neededSec);
  }

  /** Музику могли відмінити вже після вибору треку — тоді він не має доїхати до сцен. */
  private none(ctx: StepContext, neededSec: number): void {
    ctx.patch({ musicWav: undefined, musicMp3: undefined });
    ctx.setArtifacts({ mode: "none", neededSec });
    ctx.log("задача без музики — підкладки не буде");
  }

  private async pick(ctx: StepContext, neededSec: number): Promise<void> {
    const chosen = ctx.job.music_track;
    if (chosen) {
      if (!(await exists(chosen))) throw new Error(`обраного треку немає на диску: ${chosen}`);
      ctx.patch({ musicWav: chosen });
      ctx.setArtifacts({ mode: "pick", neededSec, chosen });
      ctx.log(`беру готовий трек ${chosen}`);
      return;
    }

    const pool = MusicStep.pool(ctx.job.music_pool_json);
    const tracks = await this.tracks.list();
    const preselected = TrackSelection.pickFromPool(tracks, pool, neededSec);
    if (preselected) {
      this.useTrack(ctx, preselected.path);
      ctx.setArtifacts({ mode: "pick", neededSec, chosen: preselected.path, track: preselected, fromPool: true });
      ctx.log(`з відібраних наперед беру ${preselected.name} (${preselected.durationSec} с)`);
      return;
    }

    if (pool.length > 0) {
      ctx.log(`жоден із ${pool.length} відібраних треків не перекриває ${Math.round(neededSec)} с — питаю`, "warn");
    }
    ctx.setArtifacts({ mode: "pick", neededSec, tracks: TrackSelection.markFitting(tracks, neededSec), pool });
    throw new NeedsInput("оберіть трек у списку");
  }

  private async random(ctx: StepContext, neededSec: number): Promise<void> {
    const chosen = TrackSelection.pickRandomFitting(await this.tracks.list(), neededSec);
    if (!chosen) {
      throw new Error(
        `у каталозі немає треку довшого за ${Math.round(neededSec)} с — оберіть трек вручну або згенеруйте новий`,
      );
    }
    this.useTrack(ctx, chosen.path);
    ctx.setArtifacts({ mode: "random", neededSec, chosen: chosen.path, track: chosen });
    ctx.log(`випадковий трек: ${chosen.name} (${chosen.durationSec} с)`);
  }

  /** Опис — стиль каналу відео: фон одного каналу під голосом іншого — та схожість, якої уникають. */
  private async generate(ctx: StepContext, neededSec: number): Promise<void> {
    const targetSec = ctx.job.music_duration_sec ?? neededSec;
    const { settings } = this.channels.setup(ctx.job.channel_id);
    const caption = settings.musicCaption;
    const bpm = settings.musicBpm;
    ctx.log(`caption: ${caption}`);
    ctx.progress({ done: 0, total: 1, message: `генерую ${Math.round(targetSec)} с` });

    const result = await this.services.call<Generated>(
      "music",
      "generate",
      {
        prompt: caption,
        duration: Math.round(targetSec),
        out_name: `${VideoNaming.dirName(ctx.state.videoNo!)}-bed`,
        bpm,
        seed_duration: config.music.seedDurationSec,
      },
      {
        signal: ctx.signal,
        onEvent: (e) => MusicStep.onEvent(ctx, e),
        // ACE-Step логує в stderr десятки рядків на чанк — у журнал лише те, що вимагає уваги.
        onLine: (line, stream) => {
          if (stream === "stderr" && !/WARNING|ERROR|CRITICAL/.test(line)) return;
          const t = line.trim();
          if (t) ctx.log(t, stream === "stderr" ? "warn" : "debug");
        },
      },
    );

    this.jobs.patch(ctx.jobId, { music_track: result.path, music_duration_sec: result.duration });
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
  }

  private useTrack(ctx: StepContext, path: string): void {
    this.jobs.patch(ctx.jobId, { music_track: path });
    ctx.patch({ musicWav: path });
  }

  private static onEvent(ctx: StepContext, e: PyEvent): void {
    if (e.event === "log") ctx.log(String(e.message), (e.level as "info") ?? "info");
    if (e.event === "progress") {
      ctx.progress({
        done: Number(e.done),
        total: Number(e.total),
        etaSec: e.eta_sec as number | undefined,
        message: e.message as string | undefined,
      });
    }
  }

  /** Биті дані пулу не мають валити крок. */
  private static pool(raw: string): string[] {
    try {
      const parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === "string") : [];
    } catch {
      return [];
    }
  }
}
