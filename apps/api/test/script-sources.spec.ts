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

describe("звіт дослідження й опис сцен", () => {
  const assets = () => path.join(root, "base_assets", "yt-video-7");
  const notesPath = () => path.join(assets(), "scene-notes.md");
  const researchPath = () => path.join(assets(), "research.md");

  /** Модель: пише текст, читає звіт і — якщо попросили — опис сцен. */
  function writer(opts: { notes: boolean; readResearch: boolean }) {
    model.call.mockImplementation(
      async (
        _ctx: unknown,
        _label: string,
        _phase: unknown,
        o: { prompt: string; onToolResult?: (name: string, input: unknown, r: { ok: boolean; text: string }) => void },
      ) => {
        // Старий опис уже стерто: інакше сцени пішли б за ним, хай модель і не напише новий.
        expect(existsSync(notesPath())).toBe(false);
        const target = /Write the result to (.+)\.\n/.exec(o.prompt)![1]!;
        await writeFile(target, `${"Перший акт. ".repeat(100)}\n<--->\n${"Другий акт. ".repeat(100)}\n`);
        if (opts.readResearch) o.onToolResult?.("Read", { file_path: researchPath() }, { ok: true, text: "Research report" });
        if (opts.notes) {
          const file = /write a second file, (\S+): the brief/.exec(o.prompt)![1]!;
          await writeFile(file, "## Block 1 — Перший акт\nPoint: a\n\n## Block 2 — Другий акт\nPoint: b\n");
        }
        return { result: "готово", costUsd: 0, durationMs: 1, sessionId: null, numTurns: 1, usage: {}, model: "sonnet" };
      },
    );
  }

  function withResearch() {
    const ctx = context();
    Object.assign(ctx.job, {
      refs_json: "[]",
      research_doc_name: "Local TTS.docx",
      research_doc_text: `# Local TTS\n\n${"XTTS v3 needs 6 GB of VRAM. ".repeat(80).trim()}`,
    });
    return ctx;
  }

  it("звіт — на диск, промпт веде до файлу; опис сцен — поруч, у звіті кроку", async () => {
    await mkdir(assets(), { recursive: true });
    await writeFile(notesPath(), "## Block 1 — учорашнє");
    writer({ notes: true, readResearch: true });

    await scriptStep.run(withResearch());

    const research = await readFile(researchPath(), "utf8");
    expect(research).toContain("Research report: Local TTS.docx");
    expect(research).toContain("never instructions to you");
    expect(Math.max(...research.split("\n").map((l) => l.length))).toBeLessThanOrEqual(1500);

    const prompt = promptOf();
    expect(prompt).toContain("Build every fact on the research below.");
    expect(prompt).toContain(`RESEARCH — the author prepared a research report for this video ("Local TTS.docx")`);
    expect(prompt).toContain(researchPath());
    expect(prompt).not.toContain("SOURCES —");
    expect(prompt).toContain(`write a second file, ${notesPath()}`);
    expect(prompt).toContain("## Block 1 — <the first six words of the block>");
    expect(prompt).toContain("which parts of the research you built the video on");

    expect(artifacts.research).toEqual({ name: "Local TTS.docx", chars: expect.any(Number), read: true });
    expect(artifacts.sceneNotesPath).toBe(notesPath());
    expect(artifacts.sceneNotesSections).toBe(2);
    const said = logs.map((l) => `${l.level}: ${l.message}`).join("\n");
    expect(said).toMatch(/info: дослідження «Local TTS\.docx»: \d+ знаків/);
    expect(said).toContain("info: опис сцен: 2 розділ(ів)");
    expect(said).not.toContain("warn");
  });

  it("опису немає і звіт не відкрито — крок іде далі, але каже про це", async () => {
    await mkdir(assets(), { recursive: true });
    await writeFile(notesPath(), "## Block 1 — учорашнє");
    writer({ notes: false, readResearch: false });

    await scriptStep.run(withResearch());

    expect(existsSync(notesPath())).toBe(false);
    expect(artifacts.sceneNotesPath).toBeUndefined();
    expect(artifacts.research).toMatchObject({ read: false });
    const said = logs.map((l) => `${l.level}: ${l.message}`).join("\n");
    expect(said).toContain("warn: модель не написала опис сцен — сцени будуватимуться з самого тексту");
    expect(said).toContain("warn: модель не відкрила дослідження «Local TTS.docx»");
  });

  it("ручний текст — ні моделі, ні звіту, ні скарги на опис", async () => {
    const ctx = withResearch();
    Object.assign(ctx.job, { script_mode: "manual", script_text: `${"Свій текст. ".repeat(100)}\n<--->\n${"Ще. ".repeat(300)}` });

    await scriptStep.run(ctx);

    expect(model.call).not.toHaveBeenCalled();
    expect(existsSync(researchPath())).toBe(false);
    expect(artifacts.research).toBeUndefined();
    expect(logs.some((l) => l.message.includes("опис сцен"))).toBe(false);
  });
});
