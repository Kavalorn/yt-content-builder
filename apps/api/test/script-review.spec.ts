import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { JobDetail } from "@ycb/contracts";
import { FROZEN } from "./frozen";
import { ClaudeCodeCli } from "../src/contexts/assistant/infrastructure/claude-code/claude-code.cli";
import { PythonServiceClient } from "../src/contexts/media/public-api";
import { startApi, type Api } from "./harness";

/**
 * Оцінка сценарію в картці кроку — і правка за вибраними зауваженнями.
 *
 * Модель і чанкер озвучки підмінені: справжній `claude` тут не запускається
 * (див. `setup.ts`). Перевіряється наше: оцінка лягає в артефакти й не чіпає
 * тексту, правка йде лише за вибраним і лише поки крок чекає, старий текст
 * лишається поруч, а зламана відповідь моделі сценарію не псує.
 */

const claude = { run: vi.fn() };
const fakeClaude = { provide: ClaudeCodeCli, useValue: { run: claude.run, isBusy: () => false } };
const media = vi.hoisted(() => ({ callService: vi.fn() }));
const fakeServices = { provide: PythonServiceClient, useValue: { call: media.callService } };

let api: Api;
const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-script-review-"));
const SCRIPT = path.join(dir, "script-en.md");
const BACKUP = path.join(dir, "script-en.before-fix.md");
const at = FROZEN.getTime();
const OLD = "Old opening that starts with background.\n\n<--->\n\nSecond act with too many numbers.";

const ARTIFACTS = { scriptPath: SCRIPT, chars: 80, blocks: 2, chunks: 2, estimatedSec: 5, targetSec: 360 };

const REVIEW_REPLY = `Прочитав.
{"score": 6.5, "verdict": "Вступ запізнюється.", "strengths": ["ясна тема"], "issues": [
  {"title": "Вступ із передісторії", "detail": "Почніть із результату.", "quote": "Old opening", "block": 1},
  {"title": "Забагато чисел", "detail": "Лишіть одне число.", "quote": "", "block": 2},
  {"title": "Кінцівка без висновку", "detail": "Додайте висновок.", "quote": "", "block": null}
]}`;

const answer = (result: string) => ({
  result,
  costUsd: 0,
  durationMs: 1500,
  sessionId: null,
  numTurns: 1,
  usage: { input: 900, output: 60, cacheWrite: 0, cacheRead: 0 },
  model: "claude-opus-4-1",
});

const review = (job: string) => api.send("POST", `/api/jobs/${job}/script/review`);
const fix = (job: string, issues: unknown) => api.send("POST", `/api/jobs/${job}/script/fix`, { issues });
const promptOf = (call: number) => (claude.run.mock.calls[call]![0] as { prompt: string }).prompt;

function artifactsOf(detail: JobDetail): Record<string, unknown> {
  const step = detail.steps.find((s) => s.key === "script")!;
  return JSON.parse(step.artifacts_json) as Record<string, unknown>;
}

beforeAll(async () => {
  api = await startApi(
    (sqlite) => {
      const job = sqlite.prepare(
        `INSERT INTO jobs (id, title, target_sec, voice, state_json, created_at, updated_at) VALUES (?, ?, 360, 'daniil', ?, ?, ?)`,
      );
      const state = JSON.stringify({ videoNo: 9, scriptPath: SCRIPT });
      job.run("waiting", "Нова модель", state, at, at);
      job.run("unreviewed", "Ще без оцінки", state, at, at);
      job.run("done", "Уже озвучено", state, at, at);

      const step = sqlite.prepare(
        `INSERT INTO job_steps (job_id, key, idx, mode, status, artifacts_json) VALUES (?, 'script', 0, 'confirm', ?, ?)`,
      );
      step.run("waiting", "waiting", JSON.stringify(ARTIFACTS));
      step.run("unreviewed", "waiting", JSON.stringify(ARTIFACTS));
      step.run("done", "done", JSON.stringify(ARTIFACTS));
    },
    [fakeClaude, fakeServices],
  );
}, 60_000);

beforeEach(() => {
  writeFileSync(SCRIPT, `${OLD}\n`);
  rmSync(BACKUP, { force: true });
  claude.run.mockReset();
  claude.run.mockResolvedValue(answer(REVIEW_REPLY));
  media.callService.mockReset();
  media.callService.mockResolvedValue({ chunks: [{ id: 1, chars: 40 }, { id: 2, chars: 40 }], estimate: { chars: 80, total: 4.6 } });
});

afterAll(async () => {
  await api?.close();
});

describe("оцінка сценарію", () => {
  it("лягає в артефакти кроку й не чіпає тексту", async () => {
    const res = await review("waiting");
    expect(res.status).toBe(200);

    const a = artifactsOf(res.body as JobDetail);
    expect(a.review).toMatchObject({
      score: 6.5,
      verdict: "Вступ запізнюється.",
      strengths: ["ясна тема"],
      model: "claude-opus-4-1",
      issues: [
        { title: "Вступ із передісторії", block: 1, quote: "Old opening" },
        { title: "Забагато чисел", block: 2 },
        { title: "Кінцівка без висновку", block: null },
      ],
    });
    // Решта артефактів — як була.
    expect(a).toMatchObject(ARTIFACTS);
    expect(readFileSync(SCRIPT, "utf8")).toBe(`${OLD}\n`);

    // Модель бачить текст по блоках і не має чим його змінити.
    const opts = claude.run.mock.calls[0]![0] as { prompt: string; tools?: string[] };
    expect(opts.tools).toEqual([]);
    expect(opts.prompt).toContain("[Block 1]\nOld opening that starts with background.");
    expect(opts.prompt).toContain("[Block 2]\nSecond act");
    expect(opts.prompt).toContain("NOT a fact-check");
  });

  it("пройдений крок оцінити можна", async () => {
    const res = await review("done");
    expect(res.status).toBe(200);
    expect(artifactsOf(res.body as JobDetail).review).toMatchObject({ score: 6.5 });
  });

  it("відповідь без оцінки — помилка, артефакти не чіпаються", async () => {
    claude.run.mockResolvedValue(answer("Не вийшло."));
    const res = await review("no-such-job");
    expect(res.status).toBe(404);
    expect(claude.run).not.toHaveBeenCalled();

    const before = (await api.ask("/api/jobs/done")).body as JobDetail;
    const bad = await review("done");
    expect(bad.status).toBe(400);
    expect((bad.body as { error: string }).error).toMatch(/не повернула оцінки/);
    expect(artifactsOf((await api.ask("/api/jobs/done")).body as JobDetail)).toEqual(artifactsOf(before));
  });
});

describe("правка за оцінкою", () => {
  it("лише за вибраним: новий текст у файл, старий — поруч, вибране позначено", async () => {
    await review("waiting");
    claude.run.mockResolvedValue(
      answer("<<<SCRIPT\n[Block 1]\nThe result comes first.\n\n<--->\n\n[Block 2]\nSecond act with one number.\nSCRIPT>>>"),
    );

    const res = await fix("waiting", [2, 0, 0]);
    expect(res.status).toBe(200);
    expect(readFileSync(SCRIPT, "utf8")).toBe("The result comes first.\n\n<--->\n\nSecond act with one number.\n");
    expect(readFileSync(BACKUP, "utf8")).toBe(`${OLD}\n`);

    const a = artifactsOf(res.body as JobDetail);
    expect(a.beforeFixPath).toBe(BACKUP);
    expect(a.review).toMatchObject({ score: 6.5, fixed: [0, 2], fixedAt: expect.any(Number) });
    // Замір — тим самим чанкером, що й після моделі.
    expect(a).toMatchObject({ chars: 80, chunks: 2, blocks: 2 });

    // У промпті — лише вибрані зауваження, і просять ті самі два блоки.
    const prompt = promptOf(1);
    expect(prompt).toContain("Вступ із передісторії");
    expect(prompt).toContain("Кінцівка без висновку");
    expect(prompt).not.toContain("Забагато чисел");
    expect(prompt).toContain("Keep exactly 2 blocks");
  });

  it("без оцінки чи без вибраного — відмова, модель не кличеться", async () => {
    const fresh = await fix("unreviewed", [0]);
    expect(fresh.status).toBe(409);
    expect((fresh.body as { error: string }).error).toMatch(/спершу оцініть/);

    await review("waiting");
    claude.run.mockClear();
    expect((await fix("waiting", [])).status).toBe(400);
    expect((await fix("waiting", [7])).status).toBe(400);
    expect(claude.run).not.toHaveBeenCalled();
  });

  it("крок уже пройдено — 409, текст не чіпається", async () => {
    await review("done");
    claude.run.mockClear();
    const res = await fix("done", [0]);
    expect(res.status).toBe(409);
    expect(claude.run).not.toHaveBeenCalled();
    expect(readFileSync(SCRIPT, "utf8")).toBe(`${OLD}\n`);
  });

  it("обірвана відповідь без закривальної мітки сценарію не псує", async () => {
    await review("waiting");
    claude.run.mockResolvedValue(answer("<<<SCRIPT\nThe result comes first, and then the limit"));
    const res = await fix("waiting", [0]);
    expect(res.status).toBe(400);
    expect((res.body as { error: string }).error).toMatch(/лишився як був/);
    expect(readFileSync(SCRIPT, "utf8")).toBe(`${OLD}\n`);
    expect(existsSync(BACKUP)).toBe(false);
  });
});
