import { Injectable } from "@nestjs/common";
import path from "node:path";
import { config } from "../../../platform/config";
import { exists } from "../../../platform/files";
import { PythonServiceClient, type PyEvent } from "../../media/public-api";
import { ChannelCatalog } from "../../publishing/public-api";
import { Bench, type BenchCore } from "../domain/bench";
import { TrackName } from "../domain/track";
import { TrackCatalog } from "../infrastructure/tracks/track-catalog";

export type BenchStatus = BenchCore & {
  name: string | null;
  prompt: string | null;
  targetSec: number | null;
  /** Ім'я зразка, якщо це довша версія. */
  source: string | null;
  /** Що вийшло минулого разу — сторінка показує поруч зі списком. */
  result: { path: string; name: string; durationSec: number } | null;
};

export type GenerateInput = { name?: string; prompt?: string; durationSec: number; bpm?: number; vocal?: boolean };

export type LongerInput = {
  /** Трек-зразок — з каталогу підкладок. */
  source: string;
  durationSec: number;
  /** Порожньо — опис самого зразка, а без нього — стиль каналу. */
  prompt?: string;
};

type Run = Pick<BenchStatus, "name" | "prompt" | "targetSec" | "source"> & { sourcePath: string | null };

const MIN_SEC = 10;
const MAX_SEC = 3600;

/**
 * Генерація підкладки поза задачею — щоб мати з чого вибирати наперед.
 *
 * Довша версія — це нова генерація за рецептом зразка (опис, темп, тональність,
 * зерно), а не добудова звуку: на стику добудови чути шов. Звук виходить іншим
 * дублем того самого задуму.
 */
@Injectable()
export class MusicBenchService {
  private readonly bench = new Bench();
  private run: Run = { name: null, prompt: null, targetSec: null, source: null, sourcePath: null };
  private result: BenchStatus["result"] = null;

  constructor(
    private readonly services: PythonServiceClient,
    private readonly catalog: TrackCatalog,
    private readonly channels: ChannelCatalog,
  ) {}

  status(): BenchStatus {
    const { sourcePath: _sourcePath, ...run } = this.run;
    return { ...this.bench.core(), ...run, result: this.result };
  }

  async generate(input: GenerateInput): Promise<BenchStatus> {
    this.ensureIdle();
    const targetSec = MusicBenchService.targetOf(input.durationSec);

    // Порожній опис — стиль обраного каналу: каталог поповнюють під той канал, на який зараз дивляться.
    const style = this.channels.setup(null).settings;
    const prompt = (input.prompt ?? "").trim() || style.musicCaption;
    const bpm = Number.isFinite(input.bpm) ? Math.round(input.bpm!) : style.musicBpm;

    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
    const name = TrackName.validate(input.name?.trim() || `bed-${stamp}`);
    if (!name) throw new Error(TrackName.RULE);
    if (await exists(this.catalog.fileOf(name))) throw new Error(`трек із таким іменем уже є: ${name}`);

    this.begin({ name, prompt, targetSec, source: null, sourcePath: null });
    this.bench.log(`${name}: ${targetSec} с, ${bpm} bpm`);
    this.bench.log(prompt);

    void this.execute({
      prompt,
      duration: targetSec,
      out_name: name,
      bpm,
      seed_duration: config.music.seedDurationSec,
      vocal: Boolean(input.vocal),
    });
    return this.status();
  }

  async longer(input: LongerInput): Promise<BenchStatus> {
    this.ensureIdle();
    if (!this.catalog.contains(input.source)) throw new Error("цей файл не з каталогу підкладок");
    const source = await this.catalog.at(input.source);
    if (!source) throw new Error("файлу вже немає на диску");

    const targetSec = Math.round(input.durationSec);
    if (!Number.isFinite(targetSec)) throw new Error("довжина має бути числом секунд");
    MusicBenchService.targetOf(targetSec);
    if (source.durationSec !== null && targetSec <= source.durationSec) {
      throw new Error(`трек уже ${Math.round(source.durationSec)} с — ця кнопка робить довшу версію`);
    }

    // Свій опис зразка найкращий — він породив те, що сподобалось; стиль каналу — для треків без сайдкара.
    const style = this.channels.setup(null).settings;
    const prompt = (input.prompt ?? "").trim() || source.caption || style.musicCaption;
    const bpm = source.bpm ?? style.musicBpm;
    // Той самий трек іншої довжини — те саме ім'я з новою міткою хвилин, без «bed-4m-20m».
    const name = await this.catalog.freeName(`${source.name.replace(/-\d+m$/i, "")}-${Math.round(targetSec / 60)}m`);

    this.begin({ name, prompt, targetSec, source: source.name, sourcePath: source.path });
    this.bench.log(
      `${name}: ${targetSec} с за рецептом «${source.name}» — ${bpm} bpm` +
        `${source.keyscale ? `, ${source.keyscale}` : ""}${source.seed !== null ? `, зерно ${source.seed}` : ""}`,
    );
    this.bench.log(prompt);

    void this.execute({
      prompt,
      duration: targetSec,
      out_name: name,
      bpm,
      seed_duration: config.music.seedDurationSec,
      seed: source.seed,
      keyscale: source.keyscale || undefined,
      vocal: source.instrumental === false,
    });
    return this.status();
  }

  cancel(): void {
    this.bench.cancel();
  }

  private ensureIdle(): void {
    if (this.bench.running) throw new Error("генерація вже триває");
  }

  private begin(run: Run): void {
    this.bench.begin({ done: 0, total: 1, message: `генерую ${run.targetSec} с` });
    this.run = run;
    this.result = null;
  }

  private async execute(body: Record<string, unknown>): Promise<void> {
    try {
      const result = await this.services.call<{ path: string; duration: number }>("music", "generate", body, {
        signal: this.bench.signal,
        onEvent: (e) => this.relay(e),
        // ACE-Step сипле десятки рядків loguru на кожен чанк — пускаємо лише те, що вимагає уваги.
        onLine: (line, stream) => {
          if (stream === "stderr" && !/WARNING|ERROR|CRITICAL/.test(line)) return;
          if (line.trim()) this.bench.log(line.trim(), stream === "stderr" ? "warn" : "info");
        },
      });

      if (this.run.sourcePath) {
        await this.catalog
          .noteParent(result.path, this.run.sourcePath)
          .catch((e: unknown) => this.bench.log(`не записав, з чого добудовано: ${e instanceof Error ? e.message : e}`, "warn"));
      }
      this.result = {
        path: result.path,
        name: path.basename(result.path).replace(/\.wav$/i, ""),
        durationSec: Math.round(result.duration * 100) / 100,
      };
      this.bench.progress({ done: 1, total: 1, message: "готово" });
      this.bench.log(`готово: ${result.duration.toFixed(1)} с → ${result.path}`);
    } catch (error) {
      this.bench.fail(error);
    } finally {
      this.bench.end();
    }
  }

  private relay(e: PyEvent): void {
    if (e.event === "log") this.bench.log(String(e.message), (e.level as "info") ?? "info");
    if (e.event === "progress") {
      this.bench.progress({
        done: Number(e.done),
        total: Number(e.total),
        etaSec: e.eta_sec as number | undefined,
        message: e.message as string | undefined,
      });
    }
  }

  private static targetOf(durationSec: number): number {
    const targetSec = Math.round(durationSec);
    if (!Number.isFinite(targetSec) || targetSec < MIN_SEC || targetSec > MAX_SEC) {
      throw new Error("довжина має бути від 10 секунд до години");
    }
    return targetSec;
  }
}
