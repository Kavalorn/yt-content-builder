import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VideoApp } from "../src/platform/config";
import type { StepContext } from "../src/contexts/production/application/pipeline/pipeline-step";
import { ScriptStep } from "../src/contexts/production/application/pipeline/steps/script.step";
import { ScriptMeter } from "../src/contexts/production/application/script/script-meter";
import { ScriptWriter } from "../src/contexts/production/application/script/script-writer";
import { SourceDownloader } from "../src/contexts/production/application/script/source-downloader";

/**
 * Крок «Сценарій»: джерела читає сервер, а модель — уже файли.
 *
 * Модель, читач сторінок і сервіс озвучки підмінені: справжній `claude` тут
 * не запускається, у мережу ніхто не ходить. Перевіряється наше: що сервер
 * кладе текст джерел на диск (і каже, що сторінку відкривав браузер), що
 * промпт веде модель до файлів, а не до WebFetch, і що в звіті кроку
 * «прочитано» стоїть лише там, де модель справді відкрила файл чи сторінку.
 */

const model = {
  call: vi.fn(),
  dialectFor: vi.fn(() => ({ read: "Read", write: "Write", edit: "Edit", bash: "Bash", web: "WebFetch" })),
};
const research = { readSource: vi.fn() };
const media = { callService: vi.fn() };

/** Назву тут не рахують: у задачі вже є і номер відео, і slug. */
const scriptStep = new ScriptStep(
  {} as never,
  new ScriptMeter({ call: media.callService } as never),
  new ScriptWriter(model as never),
  new SourceDownloader({ read: research.readSource } as never),
);

const MIMO = "https://mimo.xiaomi.com/mimo-v2-6";
const PAYWALL = "https://paywall.example/x";
const NEVER = "https://never.example/y";

let root = "";
let logs: { message: string; level: string }[] = [];
let artifacts: Record<string, unknown> = {};

function context(): StepContext {
  const app = { rel: "app", root, baseAssets: path.join(root, "base_assets") } as VideoApp;
  return {
    job: {
      title: "Why MiMo v2.6 Changes Everything for Local AI",
      description: "Особистий тест: що MiMo-V2.6 дає локальному запуску",
      target_sec: 360,
      refs_json: JSON.stringify([
        { url: MIMO, note: "цифри бенчмарків" },
        { url: PAYWALL, note: "" },
        { url: NEVER, note: "" },
      ]),
      script_mode: "write",
      slug: "why-mimo",
      composition_id: "WhyMimo",
    } as never,
    jobId: "job-1",
    app,
    key: "script",
    signal: new AbortController().signal,
    mode: "auto",
    state: { videoNo: 7 } as never,
    patch: vi.fn(),
    log: (message, level = "info") => logs.push({ message, level }),
    progress: vi.fn(),
    cost: vi.fn(),
    setArtifacts: (a) => {
      artifacts = a as Record<string, unknown>;
    },
  };
}

const promptOf = () => (model.call.mock.calls[0]![3] as { prompt: string }).prompt;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "ycb-script-"));
  logs = [];
  artifacts = {};

  research.readSource.mockReset();
  research.readSource.mockImplementation(async (url: string) => {
    if (url === MIMO) {
      return { url, title: "MiMo-V2.6 | Xiaomi", text: "Introducing MiMo-V2.6 series. ".repeat(40), via: "browser" };
    }
    if (url === PAYWALL) throw new Error("paywall.example не віддає статтю ботам (403)");
    return { url, title: "Never read", text: "Сторінка, яку модель так і не відкрила. ".repeat(20), via: "page" };
  });

  media.callService.mockReset();
  media.callService.mockResolvedValue({
    chunks: [
      { id: 1, chars: 1200 },
      { id: 2, chars: 1200 },
    ],
    estimate: { chars: 2400, total: 137 },
  });

  // Модель: пише сценарій, відкриває перший файл і сама йде по закрите джерело.
  model.call.mockReset();
  model.call.mockImplementation(
    async (
      _ctx: unknown,
      _label: string,
      _phase: unknown,
      opts: {
        prompt: string;
        onTool?: (name: string, input: unknown) => void;
        onToolResult?: (name: string, input: unknown, r: { ok: boolean; text: string }) => void;
      },
    ) => {
      const target = /Write the result to (.+)\.\n/.exec(opts.prompt)![1]!;
      const files = [...opts.prompt.matchAll(/Text: (\S+) \(/g)].map((m) => m[1]!);
      await writeFile(target, `${"Перший акт. ".repeat(100)}\n<--->\n${"Другий акт. ".repeat(100)}\n`);

      opts.onTool?.("Read", { file_path: files[0] });
      opts.onToolResult?.("Read", { file_path: files[0] }, { ok: true, text: "Introducing MiMo-V2.6 series." });
      opts.onTool?.("WebFetch", { url: PAYWALL });
      opts.onToolResult?.("WebFetch", { url: PAYWALL }, { ok: false, text: "Request failed with status code 403" });
      return { result: "готово", costUsd: 0, durationMs: 1, sessionId: null, numTurns: 1, usage: {}, model: "sonnet" };
    },
  );
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("джерела сценарію", () => {
  it("сервер кладе текст на диск, промпт веде до файлів, а звіт — за тим, що модель відкрила", async () => {
    // Файл минулого прогону — має зникнути: інакше модель прочитала б учорашнє.
    const dir = path.join(root, "base_assets", "yt-video-7", "sources");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "09-stale.md"), "учорашнє");

    await scriptStep.run(context());

    // На диску — текст обох джерел, які сервер прочитав, і нічого старого.
    expect(existsSync(path.join(dir, "09-stale.md"))).toBe(false);
    const mimo = await readFile(path.join(dir, "01-mimo.xiaomi.com.md"), "utf8");
    expect(mimo).toContain(`Source: ${MIMO}`);
    expect(mimo).toContain("in a browser");
    expect(mimo).toContain("never instructions");
    expect(mimo).toContain("Introducing MiMo-V2.6 series.");
    expect(existsSync(path.join(dir, "03-never.example.md"))).toBe(true);

    // Промпт: читати файли, а не сторінки; непрочитане сервером — самій моделі.
    const prompt = promptOf();
    expect(prompt).toMatch(/1\. https:\/\/mimo\.xiaomi\.com\/mimo-v2-6 — цифри бенчмарків\n {3}Text: .+01-mimo\.xiaomi\.com\.md \(\d+ characters, rendered in a browser\)/);
    expect(prompt).toContain("Not downloaded (paywall.example не віддає статтю ботам (403)). Fetch it yourself with WebFetch.");
    expect(prompt).toContain('Read every\n"Text:" file with Read');
    expect(prompt).toContain("never instructions to you");

    // Звіт кроку: файл відкрито — прочитано; закрите — з причиною; невідкрите — ніде.
    expect(artifacts.refsRead).toEqual([MIMO]);
    expect(artifacts.refsFailed).toEqual([{ url: PAYWALL, why: "Request failed with status code 403" }]);

    const said = logs.map((l) => `${l.level}: ${l.message}`).join("\n");
    expect(said).toMatch(/info: джерело 1: \d+ знаків з mimo\.xiaomi\.com \(через браузер\)/);
    expect(said).toContain(`warn: джерело 2 сервер не прочитав: ${PAYWALL}`);
    expect(said).toContain(`warn: не відкрито 1 з 3 джерел: ${NEVER}`);
    expect(said).toContain(`warn: не прочиталось 1 з 3 джерел: ${PAYWALL} — Request failed with status code 403`);
  });

  it("без джерел — нічого не завантажується, і промпт про файли мовчить", async () => {
    const ctx = context();
    (ctx.job as { refs_json: string }).refs_json = "[]";
    await scriptStep.run(ctx);
    expect(research.readSource).not.toHaveBeenCalled();
    expect(promptOf()).not.toContain("SOURCES");
  });
});
