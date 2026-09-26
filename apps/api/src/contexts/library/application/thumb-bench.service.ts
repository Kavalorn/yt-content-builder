import { Injectable } from "@nestjs/common";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { config, defaultVideoApp } from "../../../platform/config";
import { ThumbGenerator, ThumbGeometry, type ThumbRunCtx } from "../../media/public-api";
import { Bench, type BenchCore } from "../domain/bench";
import { ChoreQueue } from "./ports/chore-queue.port";

export type ThumbBenchStatus = BenchCore & {
  prompt: string | null;
  width: number;
  height: number;
  /** Ціна вибору розміру — токени одного кадру. */
  tokens: number;
  count: number;
  /** Готові кадри — дописуються по одному, щойно модель їх віддає. */
  candidates: string[];
  /** 0 — працює, 1 і далі — скільки прогонів попереду, `null` — у черзі немає. */
  place: number | null;
};

export type ThumbTestInput = { prompt?: string; count?: number; width?: number; height?: number };

type Request = Pick<ThumbBenchStatus, "prompt" | "width" | "height" | "count" | "candidates">;

const FILE_PREFIX = "bench";
const FILE = /^bench_(\d+)\.png$/i;
const CHORE = "thumb.bench";
const MAX_COUNT = 24;
const MIN_SIDE = 256;
const MAX_SIDE = 2048;

/**
 * Пісочниця мініатюр: та сама генерація, що в кроці 7, але без задачі — щоб
 * намацати промпт серіями. Черга спільна з задачами: поверх працюючої задачі
 * пісочниця завалила б обидва завантаження ваг.
 */
@Injectable()
export class ThumbBenchService {
  /** Бібліотечний інструмент, не відео каналу: кадри лягають в аппу з конфігу. */
  static readonly OUT_DIR = path.join(defaultVideoApp.out, "thumbs", "_bench");

  private readonly bench = new Bench();
  private request: Request = {
    prompt: null,
    width: config.thumb.width,
    height: config.thumb.height,
    count: config.thumb.count,
    candidates: [],
  };

  constructor(
    private readonly thumbs: ThumbGenerator,
    private readonly chores: ChoreQueue,
  ) {}

  /**
   * Поки прогін чекає слоту, стрічка й помилка в верстаку — від минулого
   * прогону, і показувати їх означало б приписати новому чужий зрив.
   */
  status(): ThumbBenchStatus {
    const core = this.bench.core();
    const place = this.chores.slot(CHORE)?.place ?? null;
    const waiting = place !== null && place > 0 && !core.running;
    return {
      ...core,
      ...this.request,
      log: waiting ? [] : core.log,
      error: waiting ? null : core.error,
      tokens: ThumbGeometry.tokens(this.request.width, this.request.height),
      place,
    };
  }

  /** Після перезапуску стан порожній, а кадри минулого прогону лежать на диску — підбираємо їх. */
  async snapshot(): Promise<ThumbBenchStatus> {
    if (!this.bench.running && this.request.candidates.length === 0) {
      this.request.candidates = await ThumbBenchService.latestFrames();
    }
    return this.status();
  }

  start(input: ThumbTestInput): ThumbBenchStatus {
    if (this.bench.running || this.chores.inFlight(CHORE)) throw new Error("прогін уже стоїть у черзі");
    const prompt = (input.prompt ?? "").trim();
    if (!prompt) throw new Error("порожній промпт — моделі нема що малювати");

    const count = Math.min(Math.max(Math.round(input.count ?? config.thumb.count), 1), MAX_COUNT);
    const width = ThumbBenchService.side(input.width ?? config.thumb.width);
    const height = ThumbBenchService.side(input.height ?? config.thumb.height);
    this.request = { prompt, width, height, count, candidates: [] };

    this.chores.enqueue({ id: CHORE, title: "пісочниця мініатюр", run: (signal) => this.execute(signal) });
    return this.status();
  }

  /** Спершу черга: вона обриває прогін у слоті своїм сигналом, і другий «зупиняю» не потрібен. */
  cancel(): void {
    if (this.chores.cancel(CHORE)) return;
    if (this.bench.running) this.bench.cancel();
  }

  private async execute(slot: AbortSignal): Promise<void> {
    const { prompt, count, width, height } = this.request;
    const own = this.bench.begin({ done: 0, total: count + 1, message: "завантажую модель" });
    const stop = () => this.bench.cancel();
    slot.addEventListener("abort", stop);

    const ctx: ThumbRunCtx = {
      log: (message, level) => this.bench.log(message, (level as "info") ?? "info"),
      progress: (p) => this.bench.progress(p),
      signal: own,
    };

    try {
      const { paths } = await this.thumbs.generate(ctx, {
        outDir: ThumbBenchService.OUT_DIR,
        prompt: prompt ?? "",
        seeds: ThumbGeometry.randomSeeds(count),
        name: FILE_PREFIX,
        width,
        height,
        onFrame: (file) => this.request.candidates.push(file),
      });
      this.bench.progress({ done: count + 1, total: count + 1, message: "готово" });
      this.bench.log(`${paths.length} кадрів готово`);
    } catch (error) {
      // Зупинений людиною прогін уже сказав «зупиняю» — червона помилка поверх була б неправдою.
      if (!own.aborted) this.bench.fail(error);
    } finally {
      slot.removeEventListener("abort", stop);
      this.bench.end();
    }
  }

  /** Сторона кратна 16, інакше пайплайн округлить її сам і намалює не той розмір. */
  private static side(px: number): number {
    return ThumbGeometry.snap(Math.min(Math.max(px, MIN_SIDE), MAX_SIDE));
  }

  /** Хвіст за часом файлу: зерна випадкові, «більше зерно» не означає «пізніший кадр». */
  private static async latestFrames(): Promise<string[]> {
    let names: string[];
    try {
      names = (await readdir(ThumbBenchService.OUT_DIR)).filter((n) => FILE.test(n));
    } catch {
      return [];
    }
    const dated = await Promise.all(
      names.map(async (name) => {
        const full = path.join(ThumbBenchService.OUT_DIR, name);
        const when = await stat(full)
          .then((s) => s.mtimeMs)
          .catch(() => 0);
        return { full, when };
      }),
    );
    return dated
      .sort((a, b) => a.when - b.when)
      .slice(-config.thumb.count)
      .map((f) => f.full);
  }
}
