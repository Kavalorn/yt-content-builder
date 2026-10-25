import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { probeDuration } from "../../../platform/ffmpeg";
import { which } from "../../../platform/runtime";
import { SpeechAudio } from "../domain/speech-audio";
import { SpeechSignal } from "../domain/speech-signal";
import {
  SpeakError,
  type OpenRouterSpeechClient,
  type SpeakRequest,
} from "../infrastructure/openrouter/openrouter-speech.client";
import { VoicePartsRunner, type PartsJob } from "./voice-parts.runner";

/** Постачальник віддає 24 кГц — склейка сама підтягує до 44.1. */
const RATE = 24_000;

/** Голосоподібний звук: тон із гармоніками, по 0.1 с на знак тексту — темп рівно той, що чекають. */
function speech(sec: number, pauseAt?: number): Buffer {
  const x = Float32Array.from({ length: Math.round(sec * RATE) }, (_, i) => {
    const t = i / RATE;
    if (pauseAt !== undefined && t > pauseAt && t < pauseAt + 4) return 0;
    let v = 0;
    for (let h = 1; h <= 5; h++) v += Math.sin(2 * Math.PI * 150 * h * t) / h;
    return 0.1 * v;
  });
  return SpeechAudio.wav(SpeechSignal.pcm16(x), RATE, 1);
}

// Справжній ffmpeg і хвилини синтетичного звуку: під повним прогоном тестів п'яти секунд замало.
describe.skipIf(!which("ffmpeg"))("VoicePartsRunner", { timeout: 30_000 }, () => {
  let dir: string;
  /** Тексти, що зависнуть у першому дублі. */
  let hangs: Set<string>;
  const speak = vi.fn(async (_key: string, req: SpeakRequest) => {
    const hang = hangs.delete(req.input);
    return {
      bytes: speech(req.input.length * 0.1 + (hang ? 4 : 0), hang ? 1 : undefined),
      contentType: "audio/wav",
      generationId: `gen-${speak.mock.calls.length}`,
      provider: "Fake Audio",
      fellBack: false,
    };
  });
  const runner = new VoicePartsRunner({ speak } as unknown as OpenRouterSpeechClient);
  const log: string[] = [];
  const hooks = () => ({
    signal: new AbortController().signal,
    log: (message: string) => log.push(message),
    progress: () => {},
    spent: () => {},
  });

  const blocks = ["A".repeat(30) + ".", "B".repeat(50) + ".", "C".repeat(40) + "."];
  const job = (over: Partial<PartsJob> = {}): PartsJob => ({
    key: "k",
    model: "fake/voice",
    text: blocks.join("\n<--->\n"),
    blocks,
    voice: null,
    speed: null,
    clone: null,
    reference: null,
    options: {},
    perChar: 0.00001,
    secPerChar: 0.1,
    retries: 2,
    redo: new Set(),
    dir,
    stamp: String(Date.now()),
    ...over,
  });

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "ycb-parts-"));
    hangs = new Set();
    speak.mockClear();
    log.length = 0;
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it("кожна частина — окремий запит; запис — склейка з паузами між ними", async () => {
    const { take, sidecar, generations } = await runner.run(job(), hooks());

    expect(speak).toHaveBeenCalledTimes(3);
    expect(generations).toEqual(["gen-1", "gen-2", "gen-3"]);
    expect(take.parts?.map((p) => p.index)).toEqual([1, 2, 3]);
    expect(take.parts?.every((p) => p.problems.length === 0)).toBe(true);
    // Частини йдуть одна за одною, між ними — 0.75 с тиші.
    const [a, b, c] = take.parts!;
    expect(b!.start - a!.end).toBeCloseTo(0.75, 2);
    expect(c!.start - b!.end).toBeCloseTo(0.75, 2);
    expect(a!.end - a!.start).toBeCloseTo(3.1, 0);

    expect(take.path.endsWith(".mp3")).toBe(true);
    expect((await stat(take.path)).size).toBeGreaterThan(0);
    expect(await probeDuration(take.path)).toBeCloseTo(take.durationSec!, 0);
    expect(take.estimate).toBeCloseTo(0.00001 * 123, 8);
    expect(take.cost).toBeNull();
    expect(JSON.parse(await readFile(sidecar, "utf8"))).toMatchObject({ path: take.path, text: job().text });
  });

  it("повторний прогін бере готові частини з диска; названа йде наново", async () => {
    await runner.run(job(), hooks());
    speak.mockClear();

    const again = await runner.run(job({ redo: new Set([2]) }), hooks());
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speak.mock.calls[0]![1].input).toBe(blocks[1]);
    expect(log).toContain("з диска 2 з 3 частин");
    expect(again.take.parts).toHaveLength(3);

    // Нічого не названо — усе з диска, і запис нічого не коштував.
    speak.mockClear();
    const free = await runner.run(job(), hooks());
    expect(speak).not.toHaveBeenCalled();
    expect(free.take.cost).toBe(0);
  });

  it("частина, що зависла, записується ще раз", async () => {
    hangs.add(blocks[1]!);
    const { take } = await runner.run(job(), hooks());

    expect(speak).toHaveBeenCalledTimes(4);
    const part = take.parts![1]!;
    expect(part.attempts).toBe(2);
    expect(part.problems).toEqual([]);
    expect(log.some((line) => /частина 2: silence\([\d.]+s\) → спроба 2 з 3/.test(line))).toBe(true);
  });

  it("інший голос — інші частини: з диска не береться", async () => {
    await runner.run(job(), hooks());
    speak.mockClear();
    await runner.run(job({ speed: 1.2 }), hooks());
    expect(speak).toHaveBeenCalledTimes(3);
  });

  describe("постачальник відмовляє", () => {
    const sentence = "This sentence is exactly fifty characters long ok.";
    const long = (k: number) => Array.from({ length: 9 }, (_, i) => sentence.replace("ok", `k${k}${i}`)).join(" ");
    const longBlocks = [long(1), long(2)];

    it("частина, яку модель не встигає, пишеться коротшими запитами; наступна — одразу ними", async () => {
      // Як Fish Audio Free: довгий запит обривається тайм-аутом, короткий проходить.
      const slow = new VoicePartsRunner({
        speak: vi.fn(async (key: string, req: SpeakRequest) => {
          if (req.input.length > 300) throw new SpeakError("OpenRouter відповів 504: Provider returned 504", 504);
          return speak(key, req);
        }),
      } as unknown as OpenRouterSpeechClient);

      const { take } = await slow.run(job({ blocks: longBlocks, text: longBlocks.join("\n<--->\n") }), hooks());

      // Відмова одна — на першій частині; друга ділиться наперед.
      expect(speak).toHaveBeenCalledTimes(4);
      expect(log.filter((line) => line.includes("модель не встигає"))).toHaveLength(1);
      expect(take.parts?.map((p) => p.pieces)).toEqual([2, 2]);
      // Два шматки по 0.1 с на знак і пауза речення між ними.
      const first = take.parts![0]!;
      expect(first.end - first.start).toBeCloseTo((longBlocks[0]!.length - 1) * 0.1 + 0.35, 0);
      expect(first.problems).toEqual([]);
    });

    it("збій, що минає сам, повторюється з паузою; частина не ділиться", async () => {
      runner.retryWaits = [1, 1];
      let failures = 1;
      speak.mockImplementationOnce(async () => {
        failures--;
        throw new SpeakError("OpenRouter відповів 502: Provider returned 502", 502);
      });
      const { take } = await runner.run(job(), hooks());
      expect(failures).toBe(0);
      expect(speak).toHaveBeenCalledTimes(4);
      expect(take.parts).toHaveLength(3);
      expect(log.some((line) => line.startsWith("частина 1: OpenRouter відповів 502"))).toBe(true);
    });

    it("відмову, що не минає, видно одразу — з номером частини", async () => {
      speak.mockImplementationOnce(async () => {
        throw new SpeakError("OpenRouter відповів 402: Insufficient credits", 402);
      });
      await expect(runner.run(job(), hooks())).rejects.toThrow("частина 1 з 3: OpenRouter відповів 402");
      expect(speak).toHaveBeenCalledTimes(1);
    });
  });
});
