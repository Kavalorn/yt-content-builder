import { Injectable } from "@nestjs/common";
import { mkdir } from "node:fs/promises";
import { config } from "../../../platform/config";
import { ProcError } from "../../../platform/process";
import { ThumbGeometry } from "../domain/thumb-geometry";
import { PythonServiceClient } from "../infrastructure/python/python-service.client";
import type { PyEvent } from "../infrastructure/python/python-service.types";

export type Progress = { done: number; total: number; etaSec?: number; message?: string };

/** Що генерації потрібно від того, хто її кличе. */
export type ThumbRunCtx = {
  log: (message: string, level?: "info" | "warn" | "error" | "debug") => void;
  progress: (p: Progress) => void;
  signal?: AbortSignal;
};

export type ThumbRequest = {
  outDir: string;
  prompt: string;
  /** По одному зерну на кадр. */
  seeds: number[];
  /** Префікс імен файлів; типово — кандидати задачі. */
  name?: string;
  /** Порожньо — розмір мініатюри YouTube із конфігу. */
  width?: number;
  height?: number;
  onFrame?: (path: string, seed: number) => void;
};

type ThumbResult = { paths: string[]; seeds: number[] };

/** Ваги вантажаться довго, перший кадр — ще довше; година з запасом. */
const TIMEOUT_MS = 3_600_000;

/**
 * Серія кадрів Krea за одним промптом. Сервіс тримає модель між серіями —
 * процес на кадр перетворив би шість кадрів на годину. Кадр віддається в
 * `onFrame`, щойно готовий, а не наприкінці серії.
 */
@Injectable()
export class ThumbGenerator {
  constructor(private readonly services: PythonServiceClient) {}

  async generate(ctx: ThumbRunCtx, request: ThumbRequest): Promise<ThumbResult> {
    const width = ThumbGeometry.snap(request.width ?? config.thumb.width);
    const height = ThumbGeometry.snap(request.height ?? config.thumb.height);
    await mkdir(request.outDir, { recursive: true });

    ctx.log(`промпт: ${request.prompt}`);
    ctx.log(`${width}×${height}, ${ThumbGeometry.tokens(width, height)} токенів на кадр`, "debug");
    // Завантаження ваг — теж крок: той самий підсумок, яким рахує сервіс, інакше смужка стрибала б назад.
    ctx.progress({ done: 0, total: request.seeds.length + 1, message: "завантажую модель" });

    let serviceSpoke = false;
    try {
      const result = await this.services.call<ThumbResult>(
        "thumbs",
        "generate",
        {
          prompt: request.prompt,
          out_dir: request.outDir,
          seeds: request.seeds,
          name: request.name ?? "cand",
          width,
          height,
          steps: config.thumb.steps,
        },
        {
          signal: ctx.signal,
          timeoutMs: TIMEOUT_MS,
          onEvent: (e) => {
            if (e.event === "error" || e.event === "artifact") serviceSpoke = true;
            ThumbGenerator.relayEvent(ctx, request, e);
          },
          onLine: (line, stream) => ThumbGenerator.relayLine(ctx, line, stream),
        },
      );
      return { paths: result.paths, seeds: result.seeds };
    } catch (error) {
      throw ThumbGenerator.explain(error, serviceSpoke, ctx.signal);
    }
  }

  private static relayEvent(ctx: ThumbRunCtx, request: ThumbRequest, e: PyEvent): void {
    if (e.event === "log") ctx.log(String(e.message), (e.level as "info") ?? "info");
    if (e.event === "artifact" && e.key === "candidate") {
      const frame = e as { path: string; seed?: number };
      request.onFrame?.(String(frame.path), Number(frame.seed ?? 0));
    }
    if (e.event === "progress") {
      ctx.progress({
        done: Number(e.done),
        total: Number(e.total),
        etaSec: (e.eta_sec as number | undefined) ?? undefined,
        message: e.message as string | undefined,
      });
    }
  }

  /**
   * diffusers пише смужку прогресу й попередження про квантизацію в stderr —
   * у стрічку йде лише справжнє попередження. Шлях збереженого кадру сервіс
   * уже назвав рядком «кадр 2/6 …», сирий повтор не потрібен.
   */
  private static relayLine(ctx: ThumbRunCtx, line: string, stream: "stdout" | "stderr"): void {
    if (stream === "stderr" && !/Warning|WARNING|Error|ERROR/.test(line)) return;
    const text = line.trim();
    if (!text || (stream === "stdout" && /\.png$/i.test(text))) return;
    ctx.log(text, stream === "stderr" ? "warn" : "debug");
  }

  /**
   * Сервіс, що помер мовчки (код -1) до першого слова, майже завжди впав на
   * завантаженні ваг через оперативну пам'ять. Відміна людиною, живий сервіс
   * чи сказана ним помилка мають власне пояснення, і підміняти його не можна.
   */
  private static explain(error: unknown, serviceSpoke: boolean, signal?: AbortSignal): unknown {
    if (signal?.aborted || serviceSpoke || !(error instanceof ProcError) || error.code !== -1) return error;
    return new Error(
      `модель обірвалась мовчки на завантаженні ваг (код ${error.code}). ` +
        "Найімовірніша причина — оперативна пам'ять: трансформер вантажиться трьома " +
        "шардами по ~9 ГіБ підряд, і вільними має лишатись хоча б 20 ГБ.",
    );
  }
}
