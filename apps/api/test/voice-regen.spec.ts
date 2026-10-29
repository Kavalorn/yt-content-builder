import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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
const TAKE = (take: number, chosen: boolean) => ({
  take,
  wav: path.join(dir, "takes", `take_${take}.wav`),
  duration: 3 + take / 10,
  similarity: 0.95,
  problems: [],
  chosen,
});
const TAKES_ARTIFACTS = { ...ARTIFACTS, takes: { 2: [TAKE(1, true), TAKE(2, false), TAKE(3, false)] } };
const BLOCKS_SCRIPT = path.join(dir, "blocks-en.md");
const BLOCKS = "Перше речення.\n\n<--->\n\nДруге, з комою.\n";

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

    // Уся озвучка наново: на паузі, після «далі» (музика й сцени вже пройдені) і без озвучки.
    job.run("all-waiting", "all-waiting", voiced, at, at);
    job.run("all-done", "all-done", JSON.stringify({ ...JSON.parse(voiced), scenesAccepted: true }), at, at);
    job.run("all-empty", "all-empty", voiced, at, at);
    step.run("all-waiting", "voice", 1, "auto", "waiting", JSON.stringify(ARTIFACTS));
    step.run("all-waiting", "music", 2, "auto", "pending", "{}");
    step.run("all-done", "voice", 1, "auto", "done", JSON.stringify(ARTIFACTS));
    step.run("all-done", "music", 2, "auto", "done", "{}");
    step.run("all-done", "scenes", 4, "confirm", "done", "{}");
    step.run("all-empty", "voice", 1, "auto", "done", "{}");

    // Правка фрагмента: сценарій із двох блоків — блок k і є чанк k.
    writeFileSync(BLOCKS_SCRIPT, BLOCKS);
    job.run("edit", "edit", JSON.stringify({ videoNo: 7, scriptPath: BLOCKS_SCRIPT, timelineCsv: TIMELINE }), at, at);
    step.run("edit", "script", 0, "confirm", "done", JSON.stringify({ scriptPath: BLOCKS_SCRIPT, chars: 30 }));
    step.run("edit", "voice", 1, "confirm", "waiting", JSON.stringify(ARTIFACTS));

    // Відмічені без правки: текст не мінявся, переозвучити хочеться.
    job.run("mark", "mark", voiced, at, at);
    step.run("mark", "voice", 1, "confirm", "waiting", JSON.stringify(ARTIFACTS));

    // Дублі: замовити кілька й обрати один.
    job.run("multi", "multi", voiced, at, at);
    step.run("multi", "voice", 1, "confirm", "waiting", JSON.stringify(ARTIFACTS));
    job.run("takes", "takes", voiced, at, at);
    step.run("takes", "voice", 1, "confirm", "waiting", JSON.stringify(TAKES_ARTIFACTS));
    job.run("takes-done", "takes-done", voiced, at, at);
    step.run("takes-done", "voice", 1, "auto", "done", JSON.stringify(TAKES_ARTIFACTS));
    step.run("takes-done", "music", 2, "auto", "done", "{}");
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
    // Блок сценарію один, а чанків два — правити фрагменти тут нема як.
    const plain = { script: null, edited: false, original: null, takes: [], take: null };
    expect(chunks).toEqual([
      { id: 1, start: 0, end: 2.5, text: "Перше речення.", wav: VoiceStep.chunkWav(7, 1), similarity: 0.9876, problems: [], ...plain },
      {
        id: 2,
        start: 2.9,
        end: 6,
        text: "Друге, з комою.",
        wav: VoiceStep.chunkWav(7, 2),
        similarity: 0.9512,
        problems: ["pitch(-1.6st)"],
        ...plain,
      },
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
      .run(JSON.stringify({ videoNo: 7, scriptPath: SCRIPT, timelineCsv: TIMELINE, voiceRegen: [2], voiceMarked: [1, 2] }));
    const fresh = { ...CHUNKS[1], similarity: 0.9881, pitch_st: -0.2, problems: [] };
    // Як справжній сервіс: прогрес по кожному чанку — узятий із диска чи згенерований.
    media.callService.mockImplementation(async (_service, _op, _body, opts: { onEvent: (e: unknown) => void }) => {
      opts.onEvent({ event: "progress", done: 1, total: 2, chunk: CHUNKS[0], kept: true });
      opts.onEvent({ event: "progress", done: 2, total: 2, chunk: fresh, kept: false });
      return {
        wav: ARTIFACTS.wav,
        mp3: null,
        toon: path.join(dir, "v.toon"),
        timeline_csv: TIMELINE,
        duration: 6.2,
        sentences: 2,
        words: 12,
        chunks: [CHUNKS[0], fresh],
        chunks_with_problems: [],
      };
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
    // Галочка знята лише з переозвученого: #1 цей прогін не чіпав.
    expect(after.voiceMarked).toEqual([1]);
    // Що перегенеровано — видно в артефактах: лише згенероване, не взяте з диска.
    const voice = api.sqlite.prepare("SELECT artifacts_json FROM job_steps WHERE job_id = 'run' AND key = 'voice'").get() as {
      artifacts_json: string;
    };
    expect(JSON.parse(voice.artifacts_json).regenerated).toEqual([2]);
  });
});

/** Що позначати «перегенерованим»: лише частину озвучки, перероблену прогоном, — чи все на замовлення. */
describe("перегенеровані чанки", () => {
  it("перша озвучка генерує все — позначок немає; частина чи все на замовлення — є", () => {
    expect(VoiceStep.regenerated(new Set([1, 2, 3]), 3, undefined)).toBeUndefined();
    expect(VoiceStep.regenerated(new Set([3, 1]), 3, undefined)).toEqual([1, 3]);
    expect(VoiceStep.regenerated(new Set([1, 2, 3]), 3, [1, 2, 3])).toEqual([1, 2, 3]);
    expect(VoiceStep.regenerated(new Set(), 3, [2])).toBeUndefined();
  });
});

/**
 * «Перегенерувати повністю»: кожен чанк — новим дублем. «Перезапустити» взяло б
 * чанки з диска, тож тут у сервіс їдуть номери всіх чанків — як у дубля одного.
 */
describe("уся озвучка наново", () => {
  const regenAll = (job: string) => api.send("POST", `/api/jobs/${job}/voice/chunks`);
  const stepOf = (detail: JobDetail, key: string) => detail.steps.find((s) => s.key === key)!;

  it("на паузі — усі чанки в замовлення, крок у чергу й знову спиниться; решта не чіпається", async () => {
    const res = await regenAll("all-waiting");
    expect(res.status).toBe(200);
    const detail = res.body as JobDetail;
    expect(stepOf(detail, "voice")).toMatchObject({ status: "pending", mode: "confirm" });
    expect(stepOf(detail, "music").status).toBe("pending");
    expect(state(api.sqlite, "all-waiting").voiceRegen).toEqual([1, 2]);
    expect(media.callService).not.toHaveBeenCalled();
  });

  it("після «далі» — і кроки за озвучкою наново: по старих таймінгах їм уже не можна", async () => {
    const res = await regenAll("all-done");
    expect(res.status).toBe(200);
    const detail = res.body as JobDetail;
    expect(stepOf(detail, "voice")).toMatchObject({ status: "pending", mode: "confirm" });
    expect(stepOf(detail, "music").status).toBe("pending");
    expect(stepOf(detail, "scenes").status).toBe("pending");
    const after = state(api.sqlite, "all-done");
    expect(after.voiceRegen).toEqual([1, 2]);
    expect(after.scenesAccepted).toBeUndefined();
    // Ручний перезапуск: диск не рахується за готовність, інакше музика й сцени пропустились би.
    const redo = Object.fromEntries(
      (api.sqlite.prepare("SELECT key, redo FROM job_steps WHERE job_id = 'all-done'").all() as { key: string; redo: number }[]).map(
        (r) => [r.key, r.redo],
      ),
    );
    expect(redo).toMatchObject({ script: 0, voice: 1, music: 1, scenes: 1 });
  });

  it("уже в черзі, озвучки немає чи задачі немає — відмова, стан не чіпається", async () => {
    // Попередній тест поставив її в чергу — вдруге не можна.
    expect((await regenAll("all-done")).status).toBe(409);
    const empty = await regenAll("all-empty");
    expect(empty.status).toBe(409);
    expect((empty.body as { error: string }).error).toMatch(/озвучки ще немає/);
    expect(state(api.sqlite, "all-empty").voiceRegen).toBeUndefined();
    expect((await regenAll("no-such-job")).status).toBe(404);
  });
});

/**
 * Правка тексту фрагмента: новий текст лягає в сценарій на місце блоку, а
 * звук лишається старим, доки фрагмент не переозвучать. Позначка живе в стані
 * й не пускає «далі».
 */
describe("правка фрагмента", () => {
  const edit = (chunk: number | string, text: unknown) => api.send("PUT", `/api/jobs/edit/voice/chunks/${chunk}`, { text });
  const list = async () => (await api.ask("/api/jobs/edit/voice/chunks")).body as VoiceChunk[];

  it("фрагмент показує свій блок сценарію — саме його й правлять", async () => {
    expect((await list()).map((c) => [c.script, c.edited])).toEqual([
      ["Перше речення.", false],
      ["Друге, з комою.", false],
    ]);
  });

  it("новий текст — у сценарій на місце блоку, фрагмент позначено, «далі» не пускає", async () => {
    const res = await edit(2, "  Друге, але інакше.\r\n");
    expect(res.status).toBe(200);
    expect(readFileSync(BLOCKS_SCRIPT, "utf8")).toBe("Перше речення.\n\n<--->\n\nДруге, але інакше.\n");
    expect(state(api.sqlite, "edit").voiceEdits).toEqual({ 2: "Друге, з комою." });

    const [first, second] = await list();
    expect(first).toMatchObject({ edited: false, original: null });
    // Аудіо ще старе: текст зі склейки той самий, а блок — уже новий.
    expect(second).toMatchObject({ text: "Друге, з комою.", script: "Друге, але інакше.", edited: true, original: "Друге, з комою." });

    const approve = await api.send("POST", "/api/jobs/edit/approve", { step: "voice" });
    expect(approve.status).toBe(409);
    expect((approve.body as { error: string }).error).toMatch(/#2/);
    expect(media.callService).not.toHaveBeenCalled();
  });

  it("друга правка того самого фрагмента пам'ятає озвучений текст, а повернутий текст знімає позначку", async () => {
    expect((await edit(2, "Друге, втретє.")).status).toBe(200);
    expect(state(api.sqlite, "edit").voiceEdits).toEqual({ 2: "Друге, з комою." });

    expect((await edit(2, "Друге, з комою.")).status).toBe(200);
    expect(state(api.sqlite, "edit").voiceEdits).toBeUndefined();
    expect(readFileSync(BLOCKS_SCRIPT, "utf8")).toBe(BLOCKS);
  });

  it("межа блоку в тексті, задовгий фрагмент, порожньо, чужий номер — відмова, сценарій не чіпається", async () => {
    expect((await edit(1, "Раз.\n<--->\nДва.")).status).toBe(400);
    expect((await edit(1, "а".repeat(3151))).status).toBe(400);
    expect((await edit(1, "   ")).status).toBe(400);
    expect((await edit(9, "Текст.")).status).toBe(404);
    expect((await edit("abc", "Текст.")).status).toBe(400);
    expect(readFileSync(BLOCKS_SCRIPT, "utf8")).toBe(BLOCKS);
  });

  it("змінені йдуть у переозвучку разом із відміченими — одним прогоном, крок спиниться на прослуховуванні", async () => {
    expect((await edit(1, "Перше, нове.")).status).toBe(200);
    expect((await api.send("PUT", "/api/jobs/edit/voice/chunks/marked", { chunks: [2] })).status).toBe(200);
    const res = await api.send("POST", "/api/jobs/edit/voice/chunks/marked");
    expect(res.status).toBe(200);
    expect(voiceOf(res.body as JobDetail)).toMatchObject({ status: "pending", mode: "confirm" });
    expect(state(api.sqlite, "edit").voiceRegen).toEqual([1, 2]);
    // Поки в черзі, правити не можна: сервіс уже читатиме цей сценарій.
    expect((await edit(1, "Ще інакше.")).status).toBe(409);
  });
});

/**
 * Галочки на фрагментах — у стані задачі: переживають перезавантаження
 * сторінки, а переозвучка бере їх звідти, разом зі зміненими.
 */
describe("відмічені фрагменти", () => {
  const mark = (chunks: unknown) => api.send("PUT", "/api/jobs/mark/voice/chunks/marked", { chunks });
  const regenMarked = () => api.send("POST", "/api/jobs/mark/voice/chunks/marked");

  it("нічого не відмічено й не змінено — переозвучувати нічого", async () => {
    expect((await regenMarked()).status).toBe(409);
    expect(state(api.sqlite, "mark").voiceRegen).toBeUndefined();
  });

  it("галочки — у стан без повторів, по порядку; порожній список знімає всі", async () => {
    const res = await mark([2, 1, 2]);
    expect(res.status).toBe(200);
    expect((res.body as JobDetail).job.state.voiceMarked).toEqual([1, 2]);
    expect(state(api.sqlite, "mark").voiceMarked).toEqual([1, 2]);

    expect((await mark([])).status).toBe(200);
    expect(state(api.sqlite, "mark").voiceMarked).toBeUndefined();
  });

  it("чужий номер, не число, не список — відмова, галочки не чіпаються", async () => {
    expect((await mark([1])).status).toBe(200);
    expect((await mark([9])).status).toBe(404);
    expect((await mark(["x"])).status).toBe(400);
    expect((await mark(undefined)).status).toBe(400);
    expect(state(api.sqlite, "mark").voiceMarked).toEqual([1]);
  });

  it("переозвучка бере відмічене зі стану: у замовлення, крок спиниться на прослуховуванні", async () => {
    expect((await mark([2, 1])).status).toBe(200);
    const res = await regenMarked();
    expect(res.status).toBe(200);
    expect(voiceOf(res.body as JobDetail)).toMatchObject({ status: "pending", mode: "confirm" });
    expect(state(api.sqlite, "mark").voiceRegen).toEqual([1, 2]);
    // Галочки лишаються до вдалого прогону: обірваний не має їх загубити.
    expect(state(api.sqlite, "mark").voiceMarked).toEqual([1, 2]);
    // У черзі ставити галочки не можна: прогін уже вирішив, що переозвучує.
    expect((await mark([1])).status).toBe(409);
    expect(media.callService).not.toHaveBeenCalled();
  });
});

/**
 * Кілька дублів за раз — і вибір одного з них. Дублі генерує й зберігає сервіс
 * озвучки; тут — що до нього доїде і що лишиться в стані задачі.
 */
describe("дублі чанка", () => {
  it("новий дубль кількома дублями — кількість у замовлення; поза межами — відмова", async () => {
    expect((await api.send("POST", "/api/jobs/multi/voice/chunks/2", { takes: 9 })).status).toBe(400);
    expect((await api.send("POST", "/api/jobs/multi/voice/chunks/2", { takes: "x" })).status).toBe(400);
    expect(state(api.sqlite, "multi").voiceTakes).toBeUndefined();

    const res = await api.send("POST", "/api/jobs/multi/voice/chunks/2", { takes: 3 });
    expect(res.status).toBe(200);
    expect(state(api.sqlite, "multi")).toMatchObject({ voiceRegen: [2], voiceTakes: 3 });
  });

  it("список фрагментів показує дублі й котрий у склейці", async () => {
    const chunks = (await api.ask("/api/jobs/takes/voice/chunks")).body as VoiceChunk[];
    expect(chunks[0]).toMatchObject({ takes: [], take: null });
    expect(chunks[1]!.take).toBe(1);
    expect(chunks[1]!.takes.map((t) => [t.take, t.chosen])).toEqual([
      [1, true],
      [2, false],
      [3, false],
    ]);
  });

  it("обрати дубль на паузі — у замовлення, крок у чергу без генерації", async () => {
    expect((await api.send("POST", "/api/jobs/takes/voice/chunks/2/take", { take: 9 })).status).toBe(404);
    expect((await api.send("POST", "/api/jobs/takes/voice/chunks/1/take", { take: 2 })).status).toBe(404);
    expect((await api.send("POST", "/api/jobs/takes/voice/chunks/2/take", { take: 1 })).status).toBe(409);

    const res = await api.send("POST", "/api/jobs/takes/voice/chunks/2/take", { take: 2 });
    expect(res.status).toBe(200);
    expect(voiceOf(res.body as JobDetail)).toMatchObject({ status: "pending", mode: "confirm" });
    const after = state(api.sqlite, "takes");
    expect(after.voiceChoose).toEqual({ 2: 2 });
    // Обрати — не генерувати: жодного чанка в замовленні.
    expect(after.voiceRegen).toBeUndefined();
  });

  it("обрати дубль на прийнятій озвучці — кроки після неї наново", async () => {
    const res = await api.send("POST", "/api/jobs/takes-done/voice/chunks/2/take", { take: 3 });
    expect(res.status).toBe(200);
    const detail = res.body as JobDetail;
    expect(voiceOf(detail).status).toBe("pending");
    expect(detail.steps.find((s) => s.key === "music")!.status).toBe("pending");
    expect(state(api.sqlite, "takes-done").voiceChoose).toEqual({ 2: 3 });
  });

  it("прогін несе в сервіс кількість дублів і обраний дубль, а після вдалої склейки знімає обидва", async () => {
    api.sqlite
      .prepare("UPDATE jobs SET state_json = ? WHERE id = 'run'")
      .run(JSON.stringify({ videoNo: 7, scriptPath: SCRIPT, timelineCsv: TIMELINE, voiceRegen: [2], voiceTakes: 3, voiceChoose: { 1: 2 } }));
    const takes = { 2: [TAKE(1, true), TAKE(2, false), TAKE(3, false)] };
    media.callService.mockResolvedValue({
      wav: ARTIFACTS.wav,
      mp3: null,
      toon: path.join(dir, "v.toon"),
      timeline_csv: TIMELINE,
      duration: 6.2,
      sentences: 2,
      words: 12,
      chunks: CHUNKS,
      chunks_with_problems: [],
      takes,
    });

    const step = api.get(VoiceStep);
    const ctx = api.get(StepContextFactory).create("run", "voice", "confirm", new AbortController().signal);
    expect(await step.isDone(ctx)).toBe(false);
    await step.run(ctx);

    expect(media.callService).toHaveBeenCalledWith(
      "tts",
      "synthesize",
      expect.objectContaining({ regen: [2], takes: 3, choose: { 1: 2 } }),
      expect.anything(),
    );
    const after = state(api.sqlite, "run");
    expect(after.voiceTakes).toBeUndefined();
    expect(after.voiceChoose).toBeUndefined();
    const voice = api.sqlite.prepare("SELECT artifacts_json FROM job_steps WHERE job_id = 'run' AND key = 'voice'").get() as {
      artifacts_json: string;
    };
    expect(JSON.parse(voice.artifacts_json).takes).toEqual(takes);
  });

  it("лише обраний дубль у замовленні — крок не вважається готовим за файлами", async () => {
    api.sqlite
      .prepare("UPDATE jobs SET state_json = ? WHERE id = 'run'")
      .run(JSON.stringify({ videoNo: 7, scriptPath: SCRIPT, timelineCsv: TIMELINE, voiceWav: SCRIPT, toonPath: SCRIPT, voiceChoose: { 2: 3 } }));
    const ctx = api.get(StepContextFactory).create("run", "voice", "confirm", new AbortController().signal);
    expect(await api.get(VoiceStep).isDone(ctx)).toBe(false);
  });
});
