import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { JobDetail, VoiceChunk } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { PythonServiceClient } from "../src/contexts/media/public-api";
import { StepContextFactory } from "../src/contexts/production/application/pipeline/step-context.factory";
import { VoiceStep } from "../src/contexts/production/application/pipeline/steps/voice.step";
import { startApi, type Api } from "./harness";

/**
 * Новий дубль окремого чанка озвучки — поки крок чекає «далі».
 *
 * Сервіс озвучки підмінений: відеокарта тут не потрібна, перевіряється лише
 * те, що до нього доїде і що лишиться в стані задачі після прогону.
 */

const media = vi.hoisted(() => ({ callService: vi.fn() }));
const fakeServices = { provide: PythonServiceClient, useValue: { call: media.callService } };

let api: Api;
const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-voice-regen-"));
const SCRIPT = path.join(dir, "script-en.md");
const TIMELINE = path.join(dir, "timeline.csv");
const at = FROZEN.getTime();

const CHUNKS = [
  { id: 1, chars: 30, duration: 2.5, similarity: 0.9876, pitch_st: 0, ratio: 1, problems: [] },
  { id: 2, chars: 40, duration: 3.1, similarity: 0.9512, pitch_st: -1.6, ratio: 1.1, problems: ["pitch(-1.6st)"] },
];
const ARTIFACTS = { wav: path.join(dir, "final.wav"), durationSec: 6, sentences: 2, words: 12, chunks: CHUNKS, problems: [2] };

const state = (sqlite: Api["sqlite"], job: string) =>
  JSON.parse((sqlite.prepare("SELECT state_json FROM jobs WHERE id = ?").get(job) as { state_json: string }).state_json);
const voiceOf = (detail: JobDetail) => detail.steps.find((s) => s.key === "voice")!;

beforeAll(async () => {
  writeFileSync(SCRIPT, "Перше речення. Друге, з комою.\n");
  // Шапку Python пише з BOM, а текст чанка буває з комами — так і тут.
  writeFileSync(
    TIMELINE,
    "﻿id,start,end,start_hhmmss,end_hhmmss,similarity,text\n" +
      '1,0.000,2.500,00:00:00,00:00:02,0.9876,"Перше речення."\n' +
      '2,2.900,6.000,00:00:02,00:00:06,0.9512,"Друге, з комою."\n',
  );

  api = await startApi((sqlite) => {
    const job = sqlite.prepare(
      `INSERT INTO jobs (id, title, target_sec, voice, state_json, created_at, updated_at) VALUES (?, ?, 360, 'daniil', ?, ?, ?)`,
    );
    const voiced = JSON.stringify({ videoNo: 7, scriptPath: SCRIPT, timelineCsv: TIMELINE });
    for (const id of ["waiting", "done", "retry", "run"]) job.run(id, id, voiced, at, at);

    const step = sqlite.prepare(
      `INSERT INTO job_steps (job_id, key, idx, mode, status, artifacts_json) VALUES (?, ?, ?, ?, ?, ?)`,
    );
    for (const id of ["waiting", "retry", "run"]) step.run(id, "voice", 1, "confirm", "waiting", JSON.stringify(ARTIFACTS));
    step.run("done", "voice", 1, "auto", "done", JSON.stringify(ARTIFACTS));
    for (const id of ["waiting", "done", "retry", "run"]) step.run(id, "music", 2, "auto", "pending", "{}");
  }, [fakeServices]);
}, 60_000);

beforeEach(() => {
  media.callService.mockReset();
});

afterAll(async () => {
  await api?.close();
});

describe("чанки озвучки", () => {
  it("межі й текст — зі склейки, оцінки — з кроку, файл — у проєкті озвучки", async () => {
    const res = await api.ask("/api/jobs/waiting/voice/chunks");
    expect(res.status).toBe(200);
    const chunks = res.body as VoiceChunk[];
    expect(chunks).toEqual([
      { id: 1, start: 0, end: 2.5, text: "Перше речення.", wav: VoiceStep.chunkWav(7, 1), similarity: 0.9876, problems: [] },
      { id: 2, start: 2.9, end: 6, text: "Друге, з комою.", wav: VoiceStep.chunkWav(7, 2), similarity: 0.9512, problems: ["pitch(-1.6st)"] },
    ]);
    expect(chunks[1]!.wav).toMatch(/yt-video-7[\\/]chunks[\\/]chunk_0002\.wav$/);
    expect((await api.ask("/api/jobs/no-such-job/voice/chunks")).status).toBe(404);
  });
});

describe("новий дубль чанка", () => {
  const regen = (job: string, chunk: string | number) => api.send("POST", `/api/jobs/${job}/voice/chunks/${chunk}`);

  it("замовлення — у стан, крок — у чергу й знову спиниться на прослуховуванні", async () => {
    api.sqlite.prepare("UPDATE job_steps SET mode = 'auto' WHERE job_id = 'waiting' AND key = 'voice'").run();
    const res = await regen("waiting", 2);
    expect(res.status).toBe(200);

    const voice = voiceOf(res.body as JobDetail);
    expect(voice.status).toBe("pending");
    expect(voice.mode).toBe("confirm");
    expect(state(api.sqlite, "waiting").voiceRegen).toEqual([2]);
    // Наступні кроки не скидаються: вони й так ще не починались.
    expect((res.body as JobDetail).steps.find((s) => s.key === "music")!.status).toBe("pending");
    expect(media.callService).not.toHaveBeenCalled();
  });

  it("крок не на паузі, чанка немає, номер не число, задачі немає — відмова, стан не чіпається", async () => {
    const done = await regen("done", 1);
    expect(done.status).toBe(409);
    expect((done.body as { error: string }).error).toMatch(/чекає на «далі»/);

    expect((await regen("retry", 9)).status).toBe(404);
    expect((await regen("retry", "abc")).status).toBe(400);
    expect((await regen("no-such-job", 1)).status).toBe(404);
    expect(state(api.sqlite, "done").voiceRegen).toBeUndefined();
    expect(state(api.sqlite, "retry").voiceRegen).toBeUndefined();
  });

  it("переозвучка цілком знімає замовлений дубль", async () => {
    expect((await regen("retry", 1)).status).toBe(200);
    expect(state(api.sqlite, "retry").voiceRegen).toEqual([1]);

    const res = await api.send("POST", "/api/jobs/retry/retry", { step: "voice" });
    expect(res.status).toBe(200);
    expect(state(api.sqlite, "retry").voiceRegen).toBeUndefined();
  });

  it("прогін кроку несе номери в сервіс і знімає замовлення після вдалої склейки", async () => {
    api.sqlite
      .prepare("UPDATE jobs SET state_json = ? WHERE id = 'run'")
      .run(JSON.stringify({ videoNo: 7, scriptPath: SCRIPT, timelineCsv: TIMELINE, voiceRegen: [2] }));
    media.callService.mockResolvedValue({
      wav: ARTIFACTS.wav,
      mp3: null,
      toon: path.join(dir, "v.toon"),
      timeline_csv: TIMELINE,
      duration: 6.2,
      sentences: 2,
      words: 12,
      chunks: [CHUNKS[0], { ...CHUNKS[1], similarity: 0.9881, pitch_st: -0.2, problems: [] }],
      chunks_with_problems: [],
    });

    const step = api.get(VoiceStep);
    const ctx = api.get(StepContextFactory).create("run", "voice", "confirm", new AbortController().signal);
    expect(await step.isDone(ctx)).toBe(false);
    await step.run(ctx);

    expect(media.callService).toHaveBeenCalledWith(
      "tts",
      "synthesize",
      expect.objectContaining({ project: "yt-video-7", script: SCRIPT, regen: [2] }),
      expect.anything(),
    );
    const after = state(api.sqlite, "run");
    expect(after.voiceRegen).toBeUndefined();
    expect(after.voiceSec).toBe(6.2);
  });
});
