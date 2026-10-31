import { Injectable } from "@nestjs/common";
import { LocalVoice, type VoiceSample, type VoiceTake } from "@ycb/contracts";
import { randomInt } from "node:crypto";
import { stat, writeFile } from "node:fs/promises";
import { config } from "../../../platform/config";
import { PythonServiceClient, PythonServiceEndpoint, type PyEvent } from "../../media/public-api";
import type { BenchProgress } from "../domain/bench";

type SpeakResult = {
  path: string;
  duration: number;
  seed: number;
  chunks: { id: number; problems: string[] }[];
};

export type LocalTake = {
  text: string;
  voice: VoiceSample;
  /** Куди лягає звук; сайдкар — поруч, `.json`. */
  out: string;
  /** Котрий це дубль прогону, з нуля, і скільки їх усього. */
  index: number;
  count: number;
};

export type LocalTakeHooks = {
  signal: AbortSignal;
  log: (message: string, level?: "info" | "warn" | "error") => void;
  progress: (progress: BenchProgress) => void;
};

const STAGE: Record<string, string> = { plan: "ділю на чанки", pauses: "шукаю проскочені крапки", assemble: "склеюю" };

/**
 * Дубль локальної Qwen3-TTS для пісочниці «Голос» — операція `speak` сервісу
 * озвучки: ті самі чанки з QC, ретраї й паузи після крапок, що й у відео.
 *
 * Зерно кожного дубля нове: з однаковим той самий текст тим самим голосом
 * вийшов би байт у байт тим самим, і другий дубль був би марною хвилиною GPU.
 */
@Injectable()
export class LocalVoiceRunner {
  constructor(private readonly services: PythonServiceClient) {}

  /** Чим зайнятий сервіс озвучки; `null` — вільний або ще не піднятий. */
  async busy(): Promise<string | null> {
    const health = await PythonServiceEndpoint.health("tts", 1000);
    return health?.busy ? (health.op ?? "?") : null;
  }

  async take(input: LocalTake, hooks: LocalTakeHooks): Promise<VoiceTake> {
    const result = await this.services.call<SpeakResult>(
      "tts",
      "speak",
      {
        text: input.text,
        voice: input.voice.name,
        seed: randomInt(1, 2 ** 31 - 1),
        retries: config.tts.retries,
        out: input.out,
      },
      // Таймауту немає, як і в озвучці відео: довгий текст іде десятки хвилин.
      { signal: hooks.signal, onEvent: (e) => LocalVoiceRunner.onEvent(e, input, hooks) },
    );

    const problems = result.chunks.filter((c) => c.problems.length).map((c) => `#${c.id}: ${c.problems.join(", ")}`);
    const take: VoiceTake = {
      path: result.path,
      model: LocalVoice.model,
      text: input.text,
      voice: null,
      clone: input.voice.name,
      durationSec: result.duration,
      bytes: (await stat(result.path)).size,
      cost: null,
      estimate: null,
      createdAt: Date.now(),
      seed: result.seed,
      ...(problems.length ? { problems } : {}),
    };
    await writeFile(result.path.replace(/\.wav$/i, ".json"), `${JSON.stringify(take, null, 2)}\n`, "utf8");
    return take;
  }

  private static onEvent(e: PyEvent, input: LocalTake, hooks: LocalTakeHooks): void {
    if (e.event === "log") {
      hooks.log(String(e.message), e.level === "warn" || e.level === "error" ? e.level : "info");
      return;
    }
    if (e.event !== "progress") return;

    const chunk = e.chunk as { id: number; problems: string[] } | undefined;
    if (chunk?.problems.length) hooks.log(`чанк #${chunk.id}: ${chunk.problems.join(", ")}`, "warn");
    const stage = String(e.stage);
    const what = stage === "tts" ? `чанк ${Number(e.done)} з ${Number(e.total)}` : (e.message ?? STAGE[stage] ?? stage);
    hooks.progress({
      done: input.index,
      total: input.count,
      etaSec: typeof e.eta_sec === "number" ? e.eta_sec : undefined,
      message: input.count > 1 ? `дубль ${input.index + 1}: ${String(what)}` : String(what),
    });
  }
}
